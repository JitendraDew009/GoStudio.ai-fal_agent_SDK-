import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { capabilities, trustedOrigin } from "../src/lib/capabilities";
import {
  HostedGenerationLedger,
  withGenerationLedger,
} from "../src/lib/generationLedger";
import { validateImageExecutionPermission } from "../src/lib/falImageExecution";

const hosted = {
  VERCEL: "1",
  STUDIO_OFFLINE: "false",
  FAL_KEY: "fixture",
  STUDIO_ALLOW_HOSTED: "true",
  STUDIO_VERCEL_LIVE: "true",
  STUDIO_ORIGIN: "https://studio.example",
  STUDIO_DAILY_LIMIT: "5",
  STUDIO_SUPABASE_URL: "https://fixture.supabase.co",
  STUDIO_SUPABASE_SECRET_KEY: "sb_secret_fixture",
  DEMO_AUTH_ID: "fixture",
  DEMO_AUTH_PASSWORD: "fixture",
  DEMO_AUTH_SESSION_SECRET: "fixture",
  FAL_GENERATION_ENABLED: "true",
  FAL_DIRECT_EDIT_ENABLED: "true",
  STUDIO_ALLOW_AGENT: "true",
  FAL_AGENT_MODE: "live",
};

test("Vercel requires full durable configuration before enabling generation or Agent chat", async () => {
  const before = process.env;
  try {
    process.env = { ...before, ...hosted };
    assert.equal(capabilities().liveGeneration, true);
    assert.equal(capabilities().liveChat, true);
    assert.equal(capabilities().offlinePreview, false);
    assert.throws(() => validateImageExecutionPermission(false), /approval/);
    assert.doesNotThrow(() => validateImageExecutionPermission(true));
    const request = (host: string, origin: string) =>
      new Request(host + "/api/generate", { headers: { origin } });
    assert.equal(
      trustedOrigin(request(hosted.STUDIO_ORIGIN, hosted.STUDIO_ORIGIN)),
      true,
    );
    assert.equal(
      trustedOrigin(request("https://preview.example", hosted.STUDIO_ORIGIN)),
      false,
    );
    assert.equal(
      trustedOrigin(
        new Request("http://proxy.internal/api/generate", {
          headers: { host: "studio.example", origin: hosted.STUDIO_ORIGIN },
        }),
      ),
      true,
    );
    assert.equal(
      trustedOrigin(
        new Request(hosted.STUDIO_ORIGIN + "/api/generate", {
          headers: { host: "preview.example", origin: hosted.STUDIO_ORIGIN },
        }),
      ),
      false,
    );
    assert.equal(
      trustedOrigin(request(hosted.STUDIO_ORIGIN, "https://foreign.example")),
      false,
    );
    for (const variable of [
      "FAL_KEY",
      "STUDIO_ALLOW_HOSTED",
      "STUDIO_VERCEL_LIVE",
      "STUDIO_SUPABASE_URL",
      "STUDIO_SUPABASE_SECRET_KEY",
      "STUDIO_ORIGIN",
      "DEMO_AUTH_SESSION_SECRET",
      "STUDIO_OFFLINE",
    ] as const) {
      delete process.env[variable];
      assert.equal(capabilities().liveGeneration, false, variable);
      assert.equal(capabilities().liveChat, false, variable);
      assert.throws(() => validateImageExecutionPermission(true), variable);
      process.env[variable] = hosted[variable];
    }
    for (const variable of [
      "STUDIO_DAILY_LIMIT",
      "FAL_GENERATION_ENABLED",
      "FAL_DIRECT_EDIT_ENABLED",
    ] as const) {
      delete process.env[variable];
      assert.equal(capabilities().liveGeneration, false, variable);
      assert.equal(capabilities().liveChat, true, variable);
      assert.throws(() => validateImageExecutionPermission(true), variable);
      process.env[variable] = hosted[variable];
    }
    for (const variable of ["STUDIO_ALLOW_AGENT", "FAL_AGENT_MODE"] as const) {
      delete process.env[variable];
      assert.equal(capabilities().liveChat, false, variable);
      assert.equal(capabilities().liveGeneration, true, variable);
      process.env[variable] = hosted[variable];
    }
    process.env.STUDIO_SUPABASE_URL =
      "https://fixture.supabase.co.attacker.invalid";
    await assert.rejects(
      withGenerationLedger(() => assert.fail("Unexpected ledger")),
      /storage/,
    );
  } finally {
    process.env = before;
  }
});

test("hosted adapter never retries or falls back when the database is unavailable", async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 503 }),
  );
  const ledger = new HostedGenerationLedger({
    url: hosted.STUDIO_SUPABASE_URL,
    key: hosted.STUDIO_SUPABASE_SECRET_KEY,
  });
  await assert.rejects(
    ledger.reserve(randomUUID(), randomUUID(), "a".repeat(64), 5, true),
    /storage/,
  );
  assert.equal(fetchMock.mock.callCount(), 1);
});

const isolatedUrl = process.env.STUDIO_TEST_SUPABASE_URL;
const isolatedKey = process.env.STUDIO_TEST_SUPABASE_SECRET_KEY;
test(
  "isolated PostgreSQL ledger enforces concurrent quota, ownership and state transitions",
  {
    skip:
      !isolatedUrl || !isolatedKey
        ? "Requires a fresh isolated Supabase database with the migration installed"
        : false,
  },
  async () => {
    assert.match(isolatedUrl!, /^https:\/\/[a-z0-9]+\.supabase\.co$/);
    assert.match(isolatedKey!, /^sb_secret_/);
    const a = new HostedGenerationLedger({
      url: isolatedUrl!,
      key: isolatedKey!,
    });
    const b = new HostedGenerationLedger({
      url: isolatedUrl!,
      key: isolatedKey!,
    });
    assert.equal(await a.ready(), true);
    const fingerprint = "a".repeat(64);
    const owners = [randomUUID(), randomUUID(), randomUUID()];
    const ids = owners.map(() => randomUUID());
    const claims = await Promise.all(
      owners.map((owner, i) =>
        (i % 2 ? b : a).reserve(owner, ids[i], fingerprint, 1, true),
      ),
    );
    assert.equal(claims.filter((c) => c.lease).length, 1);
    const i = claims.findIndex((c) => c.lease);
    const lease = claims[i].lease!;
    const owner = owners[i];
    const id = ids[i];
    await a.submitting(lease);
    await b.abandon(lease);
    assert.match(
      (await b.reserve(owner, id, fingerprint, 1, true)).error!,
      /unconfirmed/i,
    );
    assert.match(
      (await b.reserve(owner, id, "b".repeat(64), 1, true)).error!,
      /does not match/i,
    );
    const request = randomUUID();
    await a.accept(lease, request);
    assert.equal(
      (await b.reserve(owner, id, fingerprint, 1, true)).requestId,
      request,
    );
    assert.equal(await b.owns(owners[(i + 1) % 3], request), false);
    assert.equal(await b.owns(owner, request), true);
    await b.finish(owner, request, "completed");
    assert.match(
      (await a.reserve(owner, randomUUID(), fingerprint, 1, true)).error!,
      /daily/i,
    );
    const failure = await a.reserve(owner, randomUUID(), fingerprint, 2, true);
    assert.ok(failure.lease);
    await a.submitting(failure.lease);
    const failedRequest = randomUUID();
    await a.accept(failure.lease, failedRequest);
    await b.finish(owner, failedRequest, "failed");
    const next = await b.reserve(owner, randomUUID(), fingerprint, 3, true);
    assert.ok(next.lease);
    await b.abandon(next.lease);
  },
);
