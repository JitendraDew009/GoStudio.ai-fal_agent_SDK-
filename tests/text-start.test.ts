import test from "node:test";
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
