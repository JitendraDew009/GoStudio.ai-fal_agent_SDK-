import assert from "node:assert/strict";
import test from "node:test";

import {
  DEFAULT_IMAGE_EDIT_MODEL,
  isAllowedModel,
  isImageEditModel,
  validateImageEditModel,
} from "../src/lib/falModelPolicy";

test("allows only employer-approved generation endpoints", () => {
  assert.equal(isAllowedModel("google/nano-banana-2.1/edit"), true);
  assert.equal(isAllowedModel("fal-ai/flux/dev"), true);
  assert.equal(isAllowedModel("unauthorized/model"), false);
});

test("rejects non-edit and unsupported model endpoints", () => {
  assert.equal(isImageEditModel(DEFAULT_IMAGE_EDIT_MODEL), true);
  assert.equal(validateImageEditModel(DEFAULT_IMAGE_EDIT_MODEL), DEFAULT_IMAGE_EDIT_MODEL);
  assert.throws(() => validateImageEditModel("fal-ai/flux/dev"), /not permitted/);
});
