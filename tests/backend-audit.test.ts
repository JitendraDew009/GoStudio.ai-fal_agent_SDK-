import { uploadBudgets } from "../src/components/studio/prepareReference";
import { capabilities } from "../src/lib/capabilities";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pollImageGeneration } from "../src/lib/imageGenerationPolling";
import { buildImageEditRequest } from "../src/lib/falImageRequest";
import { JobLedger } from "../src/lib/generationTracker";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { resolveBrief } from "../src/lib/resolveBrief";
import { initialCreativeBrief } from "../src/types/creative";
import {
  formats,
  dimensions,
  platforms,
  type Ratio,
  changePlatform,
} from "../src/lib/campaign";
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

test("parallel clients, restart, terminal jobs and budget", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "product-studio-test-"));
  const file = join(dir, "jobs.db");
  const a = new JobLedger(file),
    b = new JobLedger(file);
  t.after(() => {
    b.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const first = a.reserve("a", "1", "edit", 2, true);
  assert.ok(first.lease);
  assert.ok(b.reserve("a", "2", "another", 2, true).error);
  assert.ok(b.reserve("b", "1", "edit", 2, true).error);
  a.submitting(first.lease);
  assert.ok(b.reserve("a", "1", "edit", 2, true).error);
  a.accept(first.lease, "request");
  a.close();
  const restored = new JobLedger(file);
  try {
    assert.equal(restored.reserve("a", "1", "edit", 2, true).requestId, "request");
    assert.ok(restored.reserve("a", "1", "changed", 2, true).error);
    assert.equal(restored.owns("b", "request"), false);
    restored.finish("a", "request", "completed");
    assert.equal(restored.owns("a", "request"), true);
    const next = b.reserve("a", "2", "another", 2, true);
    assert.ok(next.lease);
    b.submitting(next.lease);
    b.accept(next.lease, "r2");
    b.finish("a", "r2", "failed");
    assert.ok(restored.reserve("a", "3", "new", 2, true).error);
  } finally {
    restored.close();
  }
});
test("a definite rejection releases its lease but cannot erase accepted work", () => {
  const db = new JobLedger(":memory:");
  try {
    const first = db.reserve("a", "operation", "text", 1, true);
    assert.ok(first.lease);
    db.submitting(first.lease);
    db.rejected(first.lease);
    const retry = db.reserve("a", "operation", "text", 1, true);
    assert.ok(retry.lease);
    db.submitting(retry.lease);
    db.accept(retry.lease, "job");
    db.rejected(retry.lease);
    assert.equal(db.reserve("a", "operation", "text", 1, true).requestId, "job");
  } finally {
    db.close();
  }
});
test("unapproved work is not reserved and stored usage survives ledger restart", () => {
  const dir = mkdtempSync(join(tmpdir(), "product-studio-approval-"));
  const file = join(dir, "jobs.db");
  const owner = "owner";
  const operation = "operation";
  const fingerprint = "approved-edit";
  const first = new JobLedger(file);
  try {
    assert.match(
      first.reserve(owner, operation, fingerprint, 1, false).error!,
      /approval/i,
    );
    const reservation = first.reserve(
      owner,
      operation,
      fingerprint,
      1,
      true,
    );
    assert.ok(reservation.lease);
    first.submitting(reservation.lease!);
    first.accept(reservation.lease!, "provider-request");
    first.finish(owner, "provider-request", "completed");
  } finally {
    first.close();
  }
  const restored = new JobLedger(file);
  try {
    assert.equal(
      restored.reserve(owner, operation, fingerprint, 1, true).requestId,
      "provider-request",
    );
    assert.match(
      restored.reserve(owner, "another-operation", "another-edit", 1, true)
        .error!,
      /daily/i,
    );
  } finally {
    restored.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
test("abandoning an upload cannot release an uncertain submission", () => {
  const db = new JobLedger(":memory:");
  try {
    const attempt = db.reserve("x", "a", "p", 2, true, 0);
    assert.ok(attempt.lease);
    db.abandon(attempt.lease);
    const retry = db.reserve("x", "a", "p", 2, true, 1);
    assert.ok(retry.lease);
    const renewed = db.reserve("x", "a", "p", 2, true, 310000);
    assert.ok(renewed.lease);
    assert.throws(() => db.submitting(retry.lease!));
    db.submitting(renewed.lease, 310000);
    db.abandon(renewed.lease);
    assert.ok(db.reserve("x", "a", "p", 2, true, 999999).error);
  } finally {
    db.close();
  }
});
test("campaign sizes agree with provider payloads and export dimensions", () => {
  for (const platform of platforms)
    for (const ratio of Object.keys(formats[platform]) as Ratio[]) {
      const [w, h] = dimensions[ratio];
      const [x, y] = ratio.split(":").map(Number);
      assert.equal(w * y, h * x);
      const plan = buildImageEditRequest({
        platform,
        ratio,
        prompt: "example",
        approved: true,
        imageUrl: "https://fixture.invalid/photo",
      });
      assert.equal(plan.input.aspect_ratio, ratio);
    }
});
test("latest instructions win and a subsequent manual selection persists", () => {
  const messages = ["Instagram premium", "Switch to Minimal for Website"].map(
    (content, i) => ({
      content,
      id: String(i),
      role: "user" as const,
      createdAt: "",
    }),
  );
  const brief = resolveBrief(initialCreativeBrief, messages);
  assert.equal(brief.platform, "Website");
  assert.equal(brief.style, "Minimal");
  assert.equal(brief.ratio, "16:9");
  const picked = changePlatform(brief, "Facebook", "9:16");
  assert.deepEqual(resolveBrief(picked, messages), picked);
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
      assert.equal(options.method, "POST");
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
test("Vercel request copies leave space for metadata", () => {
  const sizes = [4000000, 1500000, 1500000, 1500000];
  const budget = uploadBudgets(sizes);
  assert.ok(budget.reduce((a, b) => a + b, 0) <= 4000000);
  assert.ok(budget.every((size, i) => size > 0 && size <= sizes[i]));
  assert.deepEqual(uploadBudgets([1000000, 500000]), [1000000, 500000]);
});
test("Vercel cannot enable local SQLite-backed paid calls", () => {
  const before = process.env;
  try {
    process.env = {
      ...before,
      VERCEL: "1",
      STUDIO_OFFLINE: "false",
      FAL_KEY: "fixture",
      STUDIO_ALLOW_AGENT: "true",
      FAL_AGENT_MODE: "live",
      STUDIO_DAILY_LIMIT: "5",
      STUDIO_ALLOW_HOSTED: "true",
      STUDIO_DATA_DIR: "/tmp",
      STUDIO_ORIGIN: "https://fixture.invalid",
      FAL_GENERATION_ENABLED: "true",
      FAL_DIRECT_EDIT_ENABLED: "true",
    };
    assert.equal(capabilities().liveGeneration, false);
    assert.equal(capabilities().liveChat, false);
  } finally {
    process.env = before;
  }
});
