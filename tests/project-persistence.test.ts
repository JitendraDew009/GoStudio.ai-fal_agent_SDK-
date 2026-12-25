import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import type { Conversation } from "../src/types/conversation";
import type { PersistedConversation } from "../src/types/persistedProject";
import {
  loadCloudConversations,
  saveCloudConversation,
} from "../src/lib/projectPersistenceApi";
import { isPersistedConversation } from "../src/lib/persistedProjectValidation";

function sampleConversation(): Conversation {
  const now = new Date().toISOString();
  return {
    id: randomUUID(),
    title: "Coffee",
    createdAt: now,
    updatedAt: now,
    productImage: new File(
      [new Uint8Array([0xff, 0xd8, 0xff, 0x00])],
      "product.jpg",
      { type: "image/jpeg", lastModified: 10 },
    ),
    messages: [
      {
        id: randomUUID(),
        role: "user",
        content: "Keep the label clear.",
        createdAt: now,
        references: [
          new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "style.png", {
            type: "image/png",
            lastModified: 11,
          }),
        ],
      },
    ],
    brief: null,
    generationPrompt: null,
    selectedGenerationId: null,
    generatedMedia: [
      {
        id: randomUUID(),
        type: "image",
        provider: "mock",
        blob: new Blob([new Uint8Array([0x52, 0x49, 0x46, 0x46])], {
          type: "image/webp",
        }),
        mimeType: "image/webp",
        fileName: "version-1.webp",
        createdAt: now,
      },
    ],
  };
}

test("cloud save uploads every image before committing path-only project metadata", async (t) => {
  const conversation = sampleConversation();
  let uploadCount = 0;
  let storedBody = "";
  t.mock.method(
    globalThis,
    "fetch",
    async (input: URL | RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/health")
        return Response.json({ projectPersistence: "supabase" });
      if (url === "/api/projects/assets") {
        assert.equal(init?.method, "POST");
        uploadCount++;
        return Response.json({
          path: `a${"a".repeat(63)}/${conversation.id}/${uploadCount}.png`,
        });
      }
      if (url === "/api/projects" && init?.method === "PUT") {
        assert.equal(uploadCount, 3);
        storedBody = String(init.body);
        return Response.json({ success: true });
      }
      assert.fail(`Unexpected fetch: ${url}`);
    },
  );

  const saved = await saveCloudConversation(conversation);
  assert.equal(uploadCount, 3);
  assert.ok(saved.productImageStoragePath);
  assert.ok(saved.generatedMedia[0].storagePath);
  assert.ok(saved.messages[0].referenceStoragePaths?.[0]);
  assert.notEqual(storedBody, "");
  const stored = JSON.parse(storedBody) as PersistedConversation;
  assert.equal(stored.productImage.path, saved.productImageStoragePath);
  assert.equal("blob" in stored.generatedMedia[0], false);
  assert.equal("url" in stored.generatedMedia[0], false);
  assert.equal(
    stored.messages[0].references?.[0].path,
    saved.messages[0].referenceStoragePaths?.[0],
  );
});

test("cloud save persists instruction overrides without replacing older versions", async (t) => {
  const conversation = sampleConversation();
  conversation.messages = [];
  conversation.instructionOverrides = {
    originalPrompt: "Updated creative prompt",
    refinements: ["Remove the extra prop."],
  };
  conversation.generatedMedia[0].context = {
    messageIds: [],
    brief: {
      prompt: "Original creative prompt",
      platform: "Instagram",
      style: "Minimal",
      preserveProduct: true,
    },
    instructionOverrides: {
      originalPrompt: "First-version prompt",
      refinements: [],
    },
  };
  conversation.generatedMedia.push({
    id: randomUUID(),
    type: "image",
    provider: "mock",
    blob: new Blob([new Uint8Array([0x01, 0x02])], {
      type: "image/png",
    }),
    mimeType: "image/png",
    fileName: "version-2.png",
    createdAt: new Date().toISOString(),
    context: {
      messageIds: [],
      brief: {
        prompt: "Original creative prompt",
        platform: "Instagram",
        style: "Minimal",
        preserveProduct: true,
      },
      instructionOverrides: conversation.instructionOverrides,
    },
  });
  let uploadCount = 0;
  const stored: { value?: PersistedConversation } = {};
  t.mock.method(
    globalThis,
    "fetch",
    async (input: URL | RequestInfo, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/health")
        return Response.json({ projectPersistence: "supabase" });
      if (url === "/api/projects/assets") {
        uploadCount++;
        return Response.json({
          path: `owner/${conversation.id}/${uploadCount}.png`,
        });
      }
      if (url === "/api/projects" && init?.method === "PUT") {
        stored.value = JSON.parse(String(init.body)) as PersistedConversation;
        return Response.json({ success: true });
      }
      assert.fail(`Unexpected fetch: ${url}`);
    },
  );

  const saved = await saveCloudConversation(conversation);

  assert.equal(uploadCount, 3);
  assert.deepEqual(
    saved.generatedMedia.map((media) => media.id),
    conversation.generatedMedia.map((media) => media.id),
  );
  assert.deepEqual(
    saved.generatedMedia[0].context?.instructionOverrides,
    conversation.generatedMedia[0].context?.instructionOverrides,
  );
  assert.deepEqual(
    stored.value?.instructionOverrides,
    conversation.instructionOverrides,
  );
  assert.deepEqual(
    stored.value?.generatedMedia[1].context?.instructionOverrides,
    conversation.instructionOverrides,
  );
  assert.equal(isPersistedConversation(stored.value), true);
});

test("same-account cloud restore downloads source, version and chat attachment blobs", async (t) => {
  const source = sampleConversation();
  const sourceBlob = new Blob([await source.productImage.arrayBuffer()], {
    type: source.productImage.type,
  });
  const versionBlob = source.generatedMedia[0].blob!;
  const reference = source.messages[0].references![0];
  const referenceBlob = new Blob([await reference.arrayBuffer()], {
    type: reference.type,
  });
  const projectId = source.id;
  const assetPaths = {
    original: `owner/${projectId}/original.jpg`,
    version: `owner/${projectId}/version.webp`,
    reference: `owner/${projectId}/reference.png`,
  };
  const stored: PersistedConversation = {
    id: source.id,
    title: source.title,
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
    productImage: {
      path: assetPaths.original,
      name: source.productImage.name,
      type: source.productImage.type,
      size: source.productImage.size,
      lastModified: source.productImage.lastModified,
    },
    messages: [
      {
        ...source.messages[0],
        references: [
          {
            path: assetPaths.reference,
            name: reference.name,
            type: reference.type,
            size: reference.size,
            lastModified: reference.lastModified,
          },
        ],
      },
    ],
    brief: null,
    generationPrompt: null,
    selectedGenerationId: source.generatedMedia[0].id,
    generatedMedia: [
      {
        id: source.generatedMedia[0].id,
        type: "image",
        provider: "mock",
        mimeType: "image/webp",
        fileName: "version-1.webp",
        storagePath: assetPaths.version,
        storageSize: versionBlob.size,
        createdAt: source.generatedMedia[0].createdAt,
      },
    ],
  };
  const urls = Object.fromEntries(
    Object.values(assetPaths).map((path) => [
      path,
      `https://fixture.supabase.co/storage/sign/${encodeURIComponent(path)}`,
    ]),
  );
  const assets = new Map<string, Blob>([
    [assetPaths.original, sourceBlob],
    [assetPaths.version, versionBlob],
    [assetPaths.reference, referenceBlob],
  ]);
  t.mock.method(
    globalThis,
    "fetch",
    async (input: URL | RequestInfo) => {
      const url = String(input);
      if (url === "/api/projects")
        return Response.json({
          mode: "supabase",
          projects: [{ project: stored, urls }],
        });
      const path = Object.entries(urls).find(([, signed]) => signed === url)?.[0];
      const blob = path ? assets.get(path) : undefined;
      if (!blob) assert.fail(`Unexpected fetch: ${url}`);
      return new Response(blob, {
        headers: { "Content-Type": blob.type },
      });
    },
  );

  const restored = await loadCloudConversations();
  assert.equal(restored.mode, "supabase");
  const project = restored.projects[0];
  assert.equal(project.productImage.size, source.productImage.size);
  assert.equal(project.generatedMedia[0].blob?.size, versionBlob.size);
  assert.equal(project.generatedMedia[0].storagePath, assetPaths.version);
  assert.equal(project.messages[0].references?.[0].size, reference.size);
  assert.equal(
    project.selectedGenerationId,
    source.generatedMedia[0].id,
  );
});

test("identical bytes in an original and generated version upload only once per save", async (t) => {
  const conversation = sampleConversation();
  conversation.messages = [];
  const original = conversation.productImage;
  conversation.generatedMedia = [{
    ...conversation.generatedMedia[0],
    blob: new Blob([await original.arrayBuffer()], { type: original.type }),
    mimeType: original.type,
    fileName: "copy.jpg",
  }];
  let uploads = 0;
  t.mock.method(globalThis, "fetch", async (input: URL | RequestInfo, init?: RequestInit) => {
    const url = String(input);
    if (url === "/api/health")
      return Response.json({ projectPersistence: "supabase" });
    if (url === "/api/projects/assets") {
      uploads++;
      return Response.json({ path: `owner/${conversation.id}/same.jpg` });
    }
    if (url === "/api/projects" && init?.method === "PUT") {
      const stored = JSON.parse(String(init.body)) as PersistedConversation;
      assert.equal(stored.productImage.path, stored.generatedMedia[0].storagePath);
      assert.equal("cloudSyncedAt" in stored, false);
      return Response.json({ success: true });
    }
    assert.fail(`Unexpected fetch: ${url}`);
  });
  const saved = await saveCloudConversation(conversation);
  assert.equal(uploads, 1);
  assert.equal(saved.cloudSyncedAt, saved.updatedAt);
});
