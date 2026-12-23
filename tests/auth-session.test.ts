import assert from "node:assert/strict";
import test from "node:test";
import { createAuthCookieValue, verifyAuthCookieValue } from "../src/lib/demoAuth";

test("development sessions survive refresh but end with the dev run", () => {
  const previous = process.env;
  try {
    process.env = {
      ...previous,
      NODE_ENV: "development",
      DEMO_AUTH_ID: "local-test",
      DEMO_AUTH_SESSION_SECRET: "unit-test-only",
      STUDIO_DEV_RUN_ID: "first",
    };
    const cookie = createAuthCookieValue();
    assert.equal(verifyAuthCookieValue(cookie), true);

    process.env.STUDIO_DEV_RUN_ID = "second";
    assert.equal(verifyAuthCookieValue(cookie), false);
    assert.equal(verifyAuthCookieValue(createAuthCookieValue()), true);
  } finally {
    process.env = previous;
  }
});
