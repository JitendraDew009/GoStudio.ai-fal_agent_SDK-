import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pollImageGeneration } from "../src/lib/imageGenerationPolling";
import { buildImageEditRequest } from "../src/lib/falImageRequest";
import {
  getGenerationProvider,
  registerGeneration,
  getTrackedGenerationCountForOwner,
} from "../src/lib/generationTracker";

test("edit plans derive the crop from the approved platform offline", () => {
  for (const [platform, ratio] of [
    ["Instagram", "4:5"],
    ["Website", "16:9"],
    ["Marketplace", "1:1"],
  ] as const) {
    const plan = buildImageEditRequest({
      platform,
      prompt: "Keep the label",
      imageUrl: "https://example.invalid/photo.jpg",
      approved: true,
    });
    assert.equal(plan.input.aspect_ratio, ratio);
    assert.equal(plan.input.resolution, "1K");
    assert.equal(plan.input.num_images, 1);
  }
});

test("tracking separates owners and excludes mock jobs from the paid count", () => {
  const owner = crypto.randomUUID();
  const id = crypto.randomUUID();
  registerGeneration(crypto.randomUUID(), owner, "mock");
  assert.equal(getTrackedGenerationCountForOwner(owner), 0);
  registerGeneration(id, owner, "fal");
  assert.equal(getGenerationProvider(id, owner), "fal");
  assert.equal(getGenerationProvider(id, "other"), null);
  assert.equal(getTrackedGenerationCountForOwner(owner), 1);
});

test("polling follows one request through queue, processing and an existing local fixture", async (t) => {
  const fixture = readFileSync("public/photos/coffee.webp");
  const statuses = ["queued", "generating", "completed"];
  const url = "https://fixture.fal.media/test.webp";
  let downloads = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async (path: string, options: RequestInit) => {
      if (path === url) {
        downloads++;
        return new Response(fixture, {
          headers: { "content-type": "image/webp" },
        });
      }
      assert.equal(path, "/api/generate/status?requestId=sample");
      assert.equal(options.method, "GET");
      const status = statuses.shift();
      assert.ok(status);
      return Response.json({
        success: true,
        provider: "fal",
        mock: false,
        requestId: "sample",
        status,
        generatedMedia: status === "completed" ? [{ type: "image", url }] : [],
      });
    },
  );
  const media = await pollImageGeneration("sample", {
    intervalMs: 1,
    timeoutMs: 1000,
  });
  assert.equal(statuses.length, 0);
  assert.equal(downloads, 1);
  assert.equal(media.blob?.size, fixture.length);
  assert.equal(media.mimeType, "image/webp");
});

test("polling stops on terminal failure and respects cancellation without resubmission", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json({ error: "Job failed" }, { status: 410 });
  });
  await assert.rejects(pollImageGeneration("sample"), /Job failed/);
  await assert.rejects(
    pollImageGeneration("sample", { signal: AbortSignal.abort() }),
    { name: "AbortError" },
  );
  assert.equal(calls, 1);
});
