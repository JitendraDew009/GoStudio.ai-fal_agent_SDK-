import test from "node:test";
import { activeMessages, restoreVersion } from "../src/lib/versionContext";
import { extractRefinements } from "../src/lib/promptBuilder";
import assert from "node:assert/strict";
import { buildImageEditRequest } from "../src/lib/falImageRequest";
import { buildGenerationPrompt } from "../src/lib/promptBuilder";

const brief = {
  platform: "Website",
  ratio: "21:9",
  prompt: "A bottle on black marble",
  style: "Minimal",
  preserveProduct: true,
} as const;
const input = { ...brief, imageUrl: null, approved: true };

test("reopening V1 excludes V2 edits and logos, but keeps new follow-ups", () => {
  const messages = ["A bottle", "Make it red", "Add shadows"].map(
    (content, i) => ({
      id: String(i),
      content,
      role: "user" as const,
      createdAt: "",
      references: i === 1 ? [new File(["test"], "logo.png")] : [],
    }),
  );
  const versions = [1, 2].map((n) => ({
    type: "image" as const,
    id: "v" + n,
    createdAt: "",
    context: {
      brief: { ...brief, processed: n },
      messageIds: messages.slice(0, n).map((m) => m.id),
    },
  }));
  const turns = (id: string) =>
    extractRefinements(activeMessages(messages, versions, id));
  assert.deepEqual(turns("v1"), ["Add shadows"]);
  assert.deepEqual(turns("v2"), ["Make it red", "Add shadows"]);
  assert.deepEqual(
    restoreVersion(messages.slice(0, 2), versions, versions[0]).references,
    [],
  );
  assert.equal(
    restoreVersion(messages.slice(0, 2), versions, versions[1]).references
      ?.length,
    1,
  );
  assert.deepEqual(turns("legacy"), turns("v2"));
});

test("text starts use the text endpoint without a source or edit instructions", () => {
  const prompt = buildGenerationPrompt(brief, [], "create");
  const request = buildImageEditRequest({ ...input, prompt });
  assert.equal(request.endpoint, "google/nano-banana-2.1");
  assert.equal(request.input.aspect_ratio, "21:9");
  assert.equal(request.input.num_images, 1);
  assert.equal("image_urls" in request.input, false);
  assert.doesNotMatch(prompt, /supplied image|preserve the original/i);
});

test("missing approval, short prompts and stray references fail closed", () => {
  assert.throws(() => buildImageEditRequest({ ...input, approved: false }));
  assert.throws(() => buildImageEditRequest({ ...input, prompt: "a" }));
  assert.throws(() =>
    buildImageEditRequest({
      ...input,
      referenceUrls: ["https://example.com/r.jpg"],
    }),
  );
});
