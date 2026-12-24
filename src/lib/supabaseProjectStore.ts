import { createHash } from "node:crypto";
import { hostedLedgerConfig } from "./hostedLedgerConfig";
import type { PersistedConversation } from "@/types/persistedProject";
import { isPersistedConversation } from "./persistedProjectValidation";

export const PROJECT_STORAGE_BUCKET = "product-studio-media";
const maxAssetBytes = 4_000_000;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

type StorageConfig = NonNullable<ReturnType<typeof hostedLedgerConfig>>;
type ProjectRow = { id: string; payload: PersistedConversation };

function config(): StorageConfig {
  const value = hostedLedgerConfig();
  if (!value) throw Error("Hosted project storage is not configured.");
  return value;
}

function apiHeaders(value: StorageConfig): HeadersInit {
  return {
    apikey: value.key,
    Authorization: `Bearer ${value.key}`,
  };
}

function encodedPath(path: string) {
  return path.split("/").map(encodeURIComponent).join("/");
}

function projectPath(owner: string, projectId: string, path: string) {
  if (!/^[a-f0-9]{64}$/.test(owner) || !isProjectId(projectId))
    throw Error("Invalid project identity.");
  if (!path.startsWith(`${owner}/${projectId}/`) || path.includes(".."))
    throw Error("Invalid project asset path.");
  return path;
}

export function isProjectId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export function projectOwnerId() {
  const loginId = process.env.DEMO_AUTH_ID?.trim();
  if (!loginId) throw Error("Demo account is not configured.");
  return createHash("sha256").update(`product-studio:${loginId}`).digest("hex");
}

function assetPaths(project: PersistedConversation) {
  return [
    project.productImage.path,
    ...project.generatedMedia.map((media) => media.storagePath),
    ...project.messages.flatMap((message) =>
      (message.references ?? []).map((asset) => asset.path),
    ),
    ...(project.draftReferences ?? []).map((asset) => asset.path),
  ];
}

async function signAsset(
  value: StorageConfig,
  owner: string,
  projectId: string,
  path: string,
) {
  projectPath(owner, projectId, path);
  const response = await fetch(
    `${value.url}/storage/v1/object/sign/${PROJECT_STORAGE_BUCKET}/${encodedPath(path)}`,
    {
      method: "POST",
      headers: { ...apiHeaders(value), "Content-Type": "application/json" },
      body: JSON.stringify({ expiresIn: 300 }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    },
  );
  const result = (await response.json().catch(() => null)) as
    | { signedURL?: unknown }
    | null;
  if (!response.ok || typeof result?.signedURL !== "string")
    throw Error("A saved project image is unavailable.");
  const relative =
    result.signedURL.startsWith("/storage/v1/")
      ? result.signedURL
      : `/storage/v1/${result.signedURL.replace(/^\/+/, "")}`;
  const signedUrl = new URL(
    result.signedURL.startsWith("https://") ? result.signedURL : relative,
    value.url,
  );
  if (
    signedUrl.origin !== value.url ||
    !signedUrl.pathname.startsWith(
      `/storage/v1/object/sign/${PROJECT_STORAGE_BUCKET}/`,
    )
  )
    throw Error("Project storage returned an unexpected URL.");
  return signedUrl.href;
}

export async function projectStorageReady() {
  const value = hostedLedgerConfig();
  if (!value) return false;
  try {
    const [table, bucket] = await Promise.all([
      fetch(
        `${value.url}/rest/v1/studio_projects?select=id&limit=0`,
        {
          headers: apiHeaders(value),
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(5000),
        },
      ),
      fetch(
        `${value.url}/storage/v1/bucket/${PROJECT_STORAGE_BUCKET}`,
        {
          headers: apiHeaders(value),
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(5000),
        },
      ),
    ]);
    const details = (await bucket.json().catch(() => null)) as
      | { public?: unknown }
      | null;
    return table.ok && bucket.ok && details?.public === false;
  } catch {
    return false;
  }
}

export async function storeProjectAsset(
  owner: string,
  projectId: string,
  file: File,
) {
  if (!isProjectId(projectId)) throw Error("Invalid project ID.");
  if (
    file.size === 0 ||
    file.size > maxAssetBytes ||
    !allowedTypes.has(file.type)
  )
    throw Error("Project images must be JPG, PNG or WebP up to 4 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const valid =
    (file.type === "image/jpeg" &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff) ||
    (file.type === "image/png" &&
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a) ||
    (file.type === "image/webp" &&
      String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP");
  if (!valid) throw Error("The project image content is invalid.");

  const extension = file.type === "image/jpeg" ? "jpg" : file.type.slice(6);
  const digest = createHash("sha256").update(bytes).digest("hex");
  const path = `${owner}/${projectId}/${digest}.${extension}`;
  const value = config();
  const response = await fetch(
    `${value.url}/storage/v1/object/${PROJECT_STORAGE_BUCKET}/${encodedPath(path)}`,
    {
      method: "POST",
      headers: {
        ...apiHeaders(value),
        "Content-Type": file.type,
        "x-upsert": "true",
      },
      body: bytes,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!response.ok) throw Error("Could not save the project image.");
  return path;
}

export async function saveStoredProject(
  owner: string,
  project: PersistedConversation,
) {
  if (!isProjectId(project.id)) throw Error("Invalid project ID.");
  const paths = [...new Set(assetPaths(project))];
  const value = config();
  await Promise.all(
    paths.map((path) => signAsset(value, owner, project.id, path)),
  );
  const response = await fetch(
    `${value.url}/rest/v1/rpc/studio_save_project`,
    {
      method: "POST",
      headers: {
        ...apiHeaders(value),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        p_id: project.id,
        p_owner: owner,
        p_payload: project,
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!response.ok || (await response.json().catch(() => null)) !== true)
    throw Error("Could not save the project record.");
}

export async function listStoredProjects(owner: string) {
  const value = config();
  const query = new URLSearchParams({
    owner: `eq.${owner}`,
    select: "id,payload",
    order: "updated_at.desc",
  });
  const response = await fetch(
    `${value.url}/rest/v1/studio_projects?${query}`,
    {
      headers: apiHeaders(value),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!response.ok) throw Error("Could not load saved projects.");
  const rows = (await response.json()) as ProjectRow[];
  return Promise.all(
    rows.map(async (row) => {
      if (
        row.id !== row.payload.id ||
        !isProjectId(row.id) ||
        !isPersistedConversation(row.payload)
      )
        throw Error("Saved project data is invalid.");
      const signed = await Promise.all(
        [...new Set(assetPaths(row.payload))].map(async (path) => [
          path,
          await signAsset(value, owner, row.id, path),
        ] as const),
      );
      const urls = Object.fromEntries(signed);
      return { project: row.payload, urls };
    }),
  );
}

export async function deleteStoredProject(owner: string, projectId: string) {
  if (!isProjectId(projectId)) throw Error("Invalid project ID.");
  const value = config();
  const query = new URLSearchParams({
    id: `eq.${projectId}`,
    owner: `eq.${owner}`,
    select: "id,payload",
    limit: "1",
  });
  const read = await fetch(
    `${value.url}/rest/v1/studio_projects?${query}`,
    {
      headers: apiHeaders(value),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!read.ok) throw Error("Could not verify project ownership.");
  const rows = (await read.json()) as ProjectRow[];
  const project = rows[0];
  if (!project) return false;

  const paths = [...new Set(assetPaths(project.payload))].map((path) =>
    projectPath(owner, projectId, path),
  );
  if (paths.length) {
    const remove = await fetch(
      `${value.url}/storage/v1/object/${PROJECT_STORAGE_BUCKET}`,
      {
        method: "DELETE",
        headers: {
          ...apiHeaders(value),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prefixes: paths }),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!remove.ok) throw Error("Could not remove the project's private images.");
  }

  const deleteQuery = new URLSearchParams({
    id: `eq.${projectId}`,
    owner: `eq.${owner}`,
  });
  const deleted = await fetch(
    `${value.url}/rest/v1/studio_projects?${deleteQuery}`,
    {
      method: "DELETE",
      headers: apiHeaders(value),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!deleted.ok) throw Error("Could not remove the saved project record.");
  return true;
}
