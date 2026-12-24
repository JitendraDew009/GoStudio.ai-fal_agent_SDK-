import assert from "node:assert/strict";
import test from "node:test";
import { buildFalChatRequest } from "../src/lib/falChatRequest";

test("Agent chat asks for approval before any generation", () => {
  const request = buildFalChatRequest("conversation", [
    { type: "input_text", text: "Describe this product." },
    { type: "input_image", image_url: "https://example.com/product.png" },
  ]);

  assert.equal(
    request.fal?.generation_settings_overrides?.reviewBeforeGenerating,
    true,
  );
  assert.equal(request.conversation, "conversation");
  assert.equal(Array.isArray(request.input), true);
});
