import assert from "node:assert/strict";
import test from "node:test";
import { shouldUploadMissingProject, singleFlight } from "../src/lib/projectSync";

test("a missing previously synced project is not silently recreated from stale cache", () => {
  assert.equal(shouldUploadMissingProject({}), true);
  assert.equal(shouldUploadMissingProject({ productImageStoragePath: "old/path.jpg" }), false);
  assert.equal(shouldUploadMissingProject({ cloudSyncedAt: "2026-12-25T00:00:00Z" }), false);
});

test("overlapping history reads share one operation and subsequent reads refresh", async () => {
  let calls = 0;
  const read = singleFlight(async () => ++calls);
  const first = read();
  const second = read();
  assert.equal(first, second);
  assert.deepEqual(await Promise.all([first, second]), [1, 1]);
  assert.equal(await read(), 2);
});

test("failed shared history read can be retried", async () => {
  let calls = 0;
  const read = singleFlight(async () => {
    if (++calls === 1) throw Error("offline");
    return "restored";
  });
  await assert.rejects(read(), /offline/);
  assert.equal(await read(), "restored");
});
