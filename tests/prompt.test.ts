import assert from "node:assert/strict";
import test from "node:test";

import { buildGenerationPrompt, extractRefinements } from "../src/lib/promptBuilder";

test("builds platform-specific prompts and preserves refinement order", () => {
  const prompt = buildGenerationPrompt(
    {
      prompt: "Create a premium perfume advertisement.",
      platform: "Instagram",
      style: "Premium",
      preserveProduct: true,
    },
    ["Make the background warmer.", "Add cinematic golden lighting."]
  );

  assert.match(prompt, /Instagram feed/);
  assert.match(prompt, /1\. Make the background warmer/);
  assert.match(prompt, /2\. Add cinematic golden lighting/);
  assert.match(prompt, /most recent one/);
  assert.match(prompt, /Do not replace the product/);
});

test("extracts refinements while excluding the original user intent", () => {
  const refinements = extractRefinements([
    { id: "1", role: "user", content: "Create a perfume advertisement.", createdAt: "" },
    { id: "2", role: "assistant", content: "Which platform?", createdAt: "" },
    { id: "3", role: "user", content: "Instagram.", createdAt: "" },
    { id: "4", role: "user", content: "Keep the bottle unchanged.", createdAt: "" },
  ]);

  assert.deepEqual(refinements, ["Instagram.", "Keep the bottle unchanged."]);
});
