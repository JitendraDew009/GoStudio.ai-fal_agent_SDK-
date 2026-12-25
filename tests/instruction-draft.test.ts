import assert from "node:assert/strict";
import test from "node:test";
import { isApprovalCurrent } from "../src/lib/generationApproval";
import {
  buildDraftGenerationPrompt,
  removeInstructionRefinement,
} from "../src/lib/promptBuilder";
import {
  getHiddenLibraryTileIds,
  hideLibraryTile,
} from "../src/lib/libraryVisibility";
import { restoreVersion } from "../src/lib/versionContext";
import type { CreativeBrief } from "../src/types/creative";
import type { GeneratedMedia } from "../src/types/generation";

const brief: CreativeBrief = {
  prompt: "Original source prompt",
  platform: "Instagram",
  style: "Minimal",
  preserveProduct: true,
};

test("instruction overrides build the edited prompt and support removing refinements", () => {
  const refinements = ["Keep the logo visible.", "Use a warm background."];
  const remaining = removeInstructionRefinement(refinements, 0);
  const prompt = buildDraftGenerationPrompt(brief, refinements, {
    originalPrompt: "Use the new product description.",
    refinements: remaining,
  });

  assert.match(prompt, /Original user request: Use the new product description\./);
  assert.match(prompt, /1\. Use a warm background\./);
  assert.doesNotMatch(prompt, /Keep the logo visible/);
  assert.doesNotMatch(prompt, /Original source prompt/);
  assert.throws(() =>
    buildDraftGenerationPrompt(brief, refinements, {
      originalPrompt: " ",
      refinements,
    }),
  );
});

test("an instruction change makes an earlier generation approval stale", () => {
  const file = new File(["image"], "product.png", { type: "image/png" });
  const approved = {
    prompt: "Previously approved prompt",
    file,
    references: [],
    ratio: "1:1" as const,
    platform: "Instagram" as const,
  };

  const approvedGeneration = { snapshot: approved, revision: 1 };
  assert.equal(isApprovalCurrent(approvedGeneration, approved, 1), true);
  assert.equal(
    isApprovalCurrent(approvedGeneration, {
      ...approved,
      prompt: "Edited prompt",
    }, 2),
    false,
  );
  assert.equal(
    isApprovalCurrent(approvedGeneration, approved, 2),
    false,
  );
});

test("library tile removal remains hidden after reload", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };

  hideLibraryTile("project-1-version-2", storage);

  assert.deepEqual(
    [...getHiddenLibraryTileIds(storage)],
    ["project-1-version-2"],
  );
});

test("switching generated versions restores their own instruction overrides", () => {
  const oldOverride = {
    originalPrompt: "Prompt used for version one",
    refinements: ["First-version direction"],
  };
  const currentOverride = {
    originalPrompt: "Prompt used for version two",
    refinements: ["Second-version direction"],
  };
  const versions: GeneratedMedia[] = [
    {
      id: "version-one",
      type: "image",
      context: {
        messageIds: [],
        brief,
        instructionOverrides: oldOverride,
      },
      createdAt: "2026-01-01T00:00:00.000Z",
    },
    {
      id: "version-two",
      type: "image",
      context: {
        messageIds: [],
        brief,
        instructionOverrides: currentOverride,
      },
      createdAt: "2026-01-02T00:00:00.000Z",
    },
  ];

  const restored = restoreVersion([], versions, versions[0]);

  assert.deepEqual(restored.instructionOverrides, oldOverride);
  assert.equal(versions.length, 2);
  assert.deepEqual(versions[1].context?.instructionOverrides, currentOverride);
});
