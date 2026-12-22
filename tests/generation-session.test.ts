import assert from "node:assert/strict";
import test from "node:test";

import { isValidOperationId } from "../src/lib/generationGuard";

test("accepts stable UUID operation IDs", () => {
  assert.equal(
    isValidOperationId("123e4567-e89b-42d3-a456-426614174000"),
    true
  );
});

test("rejects malformed and empty operation IDs", () => {
  assert.equal(isValidOperationId(""), false);
  assert.equal(isValidOperationId("operation-123"), false);
  assert.equal(isValidOperationId("123e4567-not-a-uuid"), false);
});
