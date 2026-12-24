import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import test from "node:test";
import {
  PROJECT_STORAGE_BUCKET,
  projectOwnerId,
  projectStorageReady,
  saveStoredProject,
  storeProjectAsset,
} from "../src/lib/supabaseProjectStore";
import type { PersistedConversation } from "../src/types/persistedProject";

const imageBytes = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function setProjectEnvironment() {
  const before = process.env;
  process.env = {
    ...before,
    STUDIO_SUPABASE_URL: "https://fixture.supabase.co",
    STUDIO_SUPABASE_SECRET_KEY: "sb_secret_fixture",
    DEMO_AUTH_ID: "reviewer",
  };
  return () => {
    process.env = before;
  };
}

test("project image upload is content-addressed, private and server-authenticated", async (t) => {
  const restore = setProjectEnvironment();
  t.after(restore);
  const projectId = randomUUID();
  const owner = projectOwnerId();
  const file = new File([imageBytes], "original.png", {
    type: "image/png",
  });
  let target = "";
  let headers = new Headers();
  t.mock.method(
    globalThis,
    "fetch",
    async (input: URL | RequestInfo, init?: RequestInit) => {
      target = String(input);
      headers = new Headers(init?.headers);
      return Response.json({ Key: "stored" });
    },
  );

  const path = await storeProjectAsset(owner, projectId, file);
  const digest = createHash("sha256").update(imageBytes).digest("hex");
  assert.equal(path, `${owner}/${projectId}/${digest}.png`);
  assert.equal(
    target,
    `https://fixture.supabase.co/storage/v1/object/${PROJECT_STORAGE_BUCKET}/${path}`,
  );
  assert.equal(headers.get("x-upsert"), "true");
  assert.equal(headers.get("Authorization"), "Bearer sb_secret_fixture");
});

test("project metadata commits only after all referenced objects can be signed", async (t) => {
  const restore = setProjectEnvironment();
  t.after(restore);
  const projectId = randomUUID();
  const owner = projectOwnerId();
  const project: PersistedConversation = {
    id: projectId,
    title: "Persisted",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    productImage: {
      path: `${owner}/${projectId}/original.png`,
      name: "original.png",
      type: "image/png",
      size: imageBytes.length,
      lastModified: 123,
    },
    messages: [],
    brief: null,
    generationPrompt: null,
    selectedGenerationId: null,
    generatedMedia: [],
  };
  const calls: string[] = [];
  let savedPayload: PersistedConversation | undefined;
  let signedURL = `/object/sign/${PROJECT_STORAGE_BUCKET}/${owner}/${projectId}/original.png?token=short-lived`;
  t.mock.method(
    globalThis,
    "fetch",
    async (input: URL | RequestInfo, init?: RequestInit) => {
      const url = String(input);
      calls.push(url);
      if (url.includes("/storage/v1/object/sign/")) {
        assert.equal(JSON.parse(String(init?.body)).expiresIn, 300);
        return Response.json({ signedURL });
      }
      if (url.endsWith("/rest/v1/rpc/studio_save_project")) {
        savedPayload = JSON.parse(String(init?.body)).p_payload;
        return Response.json(true);
      }
      assert.fail(`Unexpected fetch: ${url}`);
    },
  );

  await saveStoredProject(owner, project);
  assert.equal(calls.length, 2);
  assert.ok(calls[0].includes("/storage/v1/object/sign/"));
  assert.ok(calls[1].endsWith("/rest/v1/rpc/studio_save_project"));
  assert.equal(savedPayload?.productImage.path, project.productImage.path);
  assert.equal("url" in (savedPayload?.productImage ?? {}), false);

  calls.length = 0;
  signedURL = `https://attacker.example/storage/v1/object/sign/${PROJECT_STORAGE_BUCKET}/${owner}/${projectId}/original.png?token=invalid`;
  await assert.rejects(
    saveStoredProject(owner, project),
    /unexpected url/i,
  );
  assert.equal(calls.length, 1);

  await assert.rejects(
    saveStoredProject("b".repeat(64), project),
    /asset path/i,
  );
});

test("hosted project readiness requires the configured bucket to be private", async (t) => {
  const restore = setProjectEnvironment();
  t.after(restore);
  t.mock.method(
    globalThis,
    "fetch",
    async (input: URL | RequestInfo) => {
      if (String(input).includes("/rest/v1/studio_projects"))
        return Response.json([]);
      return Response.json({ public: true });
    },
  );
  assert.equal(await projectStorageReady(), false);
});
