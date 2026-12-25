import type { Conversation, ConversationMessage } from "@/types/conversation";
import type { GeneratedMedia } from "@/types/generation";
import type {
  PersistedConversation,
  StoredAsset,
} from "@/types/persistedProject";

type CloudProject = {
  project: PersistedConversation;
  urls: Record<string, string>;
};

let modeCache: { mode: "local" | "supabase"; expiresAt: number } | null = null;
const assetDigestCache = new WeakMap<Blob, Promise<string>>();

async function persistenceMode(): Promise<"local" | "supabase"> {
  if (modeCache && modeCache.expiresAt > Date.now()) return modeCache.mode;
  const response = await fetch("/api/health", { cache: "no-store" });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result)
    throw Error(result?.error ?? "Could not check project storage status.");
  if (
    result.projectPersistence !== "local" &&
    result.projectPersistence !== "supabase"
  ) {
    modeCache = null;
    throw Error("Cloud project storage is unavailable.");
  }
  modeCache = {
    mode: result.projectPersistence,
    expiresAt: Date.now() + 15_000,
  };
  return modeCache.mode;
}

async function uploadAsset(
  projectId: string,
  file: Blob,
  name: string,
): Promise<string> {
  const form = new FormData();
  form.set("projectId", projectId);
  form.set("file", file, name);
  const response = await fetch("/api/projects/assets", {
    method: "POST",
    body: form,
    cache: "no-store",
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || typeof result?.path !== "string")
    throw Error(result?.error ?? "Could not save a project image.");
  return result.path;
}

function assetDigest(blob: Blob) {
  let digest = assetDigestCache.get(blob);
  if (!digest) {
    digest = blob
      .arrayBuffer()
      .then((bytes) => crypto.subtle.digest("SHA-256", bytes))
      .then((hash) =>
        Array.from(new Uint8Array(hash), (byte) =>
          byte.toString(16).padStart(2, "0"),
        ).join(""),
      );
    assetDigestCache.set(blob, digest);
  }
  return digest;
}

async function pathMatchesAsset(blob: Blob, path: string | undefined) {
  if (!path) return false;
  const extension =
    blob.type === "image/jpeg"
      ? "jpg"
      : blob.type === "image/png"
        ? "png"
        : blob.type === "image/webp"
          ? "webp"
          : "";
  if (!extension) return false;
  return path.endsWith(`/${await assetDigest(blob)}.${extension}`);
}

function asset(file: File, path: string): StoredAsset {
  return {
    path,
    name: file.name,
    type: file.type,
    size: file.size,
    lastModified: file.lastModified,
  };
}

async function durableConversation(
  conversation: Conversation,
): Promise<Conversation> {
  const projectId = conversation.id;
  // A text-start project or repeated reference can use the same bytes twice.
  // Deduplicate uploads for this save only; never reuse paths across projects.
  const uploads = new Map<string, Promise<string>>();
  async function uploadOnce(file: Blob, name: string) {
    const key = file.type + ":" + await assetDigest(file);
    let pending = uploads.get(key);
    if (!pending) {
      pending = uploadAsset(projectId, file, name);
      uploads.set(key, pending);
    }
    return pending;
  }
  const existingProductPath = conversation.productImageStoragePath;
  const productImageStoragePath =
    existingProductPath &&
    (await pathMatchesAsset(conversation.productImage, existingProductPath))
      ? existingProductPath
      : await uploadOnce(
          conversation.productImage,
          conversation.productImage.name,
        );

  const generatedMedia: GeneratedMedia[] = await Promise.all(
    conversation.generatedMedia.map(async (media) => {
      if (media.type !== "image")
        throw Error("Only image versions can be saved to cloud project history.");
      const storagePath = media.blob
        ? media.storagePath &&
          (await pathMatchesAsset(media.blob, media.storagePath))
          ? media.storagePath
          : await uploadOnce(
              media.blob,
              media.fileName ?? `${media.id}.png`,
            )
        : media.storagePath;
      if (!storagePath)
        throw Error("An image version is missing its saved image data.");
      const storageSize = media.blob?.size ?? media.storageSize;
      if (!storageSize || storageSize > 4_000_000)
        throw Error("An image version exceeds the 4 MB project storage limit.");
      return {
        ...media,
        storagePath,
        storageSize,
        url: undefined,
      };
    }),
  );

  const messages: ConversationMessage[] = await Promise.all(
    conversation.messages.map(async (message) => {
      const references = message.references ?? [];
      const existingPaths = message.referenceStoragePaths ?? [];
      const referenceStoragePaths = await Promise.all(
        references.map(
          (file, index) =>
            pathMatchesAsset(file, existingPaths[index]).then((matches) =>
              matches
                ? (existingPaths[index] ?? "")
                : uploadOnce(file, file.name),
            ),
        ),
      );
      return { ...message, referenceStoragePaths };
    }),
  );
  const draftReferences = conversation.draftReferences ?? [];
  const draftReferenceStoragePaths = await Promise.all(
    draftReferences.map(
      (file, index) =>
        pathMatchesAsset(
          file,
          conversation.draftReferenceStoragePaths?.[index],
        ).then((matches) =>
          matches
            ? (conversation.draftReferenceStoragePaths?.[index] ?? "")
            : uploadOnce(file, file.name),
        ),
    ),
  );
  const durable = {
    ...conversation,
    productImageStoragePath,
    generatedMedia,
    messages,
    draftReferenceStoragePaths,
  };
  const toStoredAsset = (file: File, path: string) => {
    if (!path) throw Error("A project image has not been saved to storage.");
    return asset(file, path);
  };
  const stored: PersistedConversation = {
    id: durable.id,
    title: durable.title,
    createdAt: durable.createdAt,
    updatedAt: new Date().toISOString(),
    sample: durable.sample,
    useOriginal: durable.useOriginal,
    falConversationId: durable.falConversationId,
    productImage: toStoredAsset(
      durable.productImage,
      durable.productImageStoragePath,
    ),
    messages: durable.messages.map(
      ({ references, referenceStoragePaths, ...message }) => ({
        ...message,
        references: references?.map((file, index) =>
          toStoredAsset(file, referenceStoragePaths?.[index] ?? ""),
        ),
      }),
    ),
    brief: durable.brief,
    generationPrompt: durable.generationPrompt,
    instructionOverrides: durable.instructionOverrides,
    selectedGenerationId: durable.selectedGenerationId,
    generatedMedia: durable.generatedMedia.map(({ blob, url, storagePath, storageSize, ...media }) => {
      void blob;
      void url;
      if (!storagePath || !storageSize)
        throw Error("An image version has not been saved to storage.");
      return { ...media, storagePath, storageSize };
    }),
    draft: durable.draft,
    draftReferences: durable.draftReferences?.map((file, index) =>
      toStoredAsset(file, durable.draftReferenceStoragePaths?.[index] ?? ""),
    ),
  };
  const response = await fetch("/api/projects", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(stored),
    cache: "no-store",
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.success !== true)
    throw Error(result?.error ?? "Could not save this project to cloud storage.");
  return { ...durable, updatedAt: stored.updatedAt, cloudSyncedAt: stored.updatedAt };
}

async function readStoredAsset(
  asset: StoredAsset,
  urls: Record<string, string>,
): Promise<File> {
  const url = urls[asset.path];
  if (!url) throw Error("A saved project image is missing its temporary URL.");
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.username || parsed.password)
    throw Error("A saved project image URL is invalid.");
  const response = await fetch(parsed.href, {
    cache: "no-store",
    credentials: "omit",
  });
  if (!response.ok) throw Error("Could not restore a saved project image.");
  const blob = await response.blob();
  if (blob.size !== asset.size || blob.type !== asset.type)
    throw Error("A saved project image failed validation.");
  return new File([blob], asset.name, {
    type: asset.type,
    lastModified: asset.lastModified,
  });
}

async function restoreCloudProject({
  project,
  urls,
}: CloudProject): Promise<Conversation> {
  const productImage = await readStoredAsset(project.productImage, urls);
  const generatedMedia = await Promise.all(
    project.generatedMedia.map(async (media) => {
      const file = await readStoredAsset(
        {
          path: media.storagePath,
          name: media.fileName ?? `${media.id}.png`,
          type: media.mimeType ?? "image/png",
          size: media.storageSize,
        },
        urls,
      );
      return { ...media, blob: file, mimeType: file.type };
    }),
  );
  const messages = await Promise.all(
    project.messages.map(async (message) => {
      const references = await Promise.all(
        (message.references ?? []).map((reference) =>
          readStoredAsset(reference, urls),
        ),
      );
      return {
        ...message,
        references,
        referenceStoragePaths: message.references?.map((item) => item.path),
      };
    }),
  );
  const draftReferences = await Promise.all(
    (project.draftReferences ?? []).map((reference) =>
      readStoredAsset(reference, urls),
    ),
  );
  return {
    ...project,
    productImage,
    productImageStoragePath: project.productImage.path,
    cloudSyncedAt: project.updatedAt,
    generatedMedia,
    messages,
    draftReferences,
    draftReferenceStoragePaths: project.draftReferences?.map(
      (item) => item.path,
    ),
  };
}

function hasLocalAssets(
  cached: Conversation | undefined,
  project: PersistedConversation,
) {
  if (
    !cached ||
    cached.updatedAt !== project.updatedAt ||
    cached.productImageStoragePath !== project.productImage.path ||
    cached.productImage.size !== project.productImage.size ||
    cached.generatedMedia.length !== project.generatedMedia.length
  )
    return false;
  const versionsMatch = project.generatedMedia.every((media) => {
    const local = cached.generatedMedia.find((item) => item.id === media.id);
    return (
      local?.storagePath === media.storagePath &&
      local.storageSize === media.storageSize &&
      local.blob instanceof Blob &&
      local.blob.size === media.storageSize
    );
  });
  const referencesMatch = project.messages.every((message) => {
    const local = cached.messages.find((item) => item.id === message.id);
    const assets = message.references ?? [];
    return (
      assets.length === (local?.references?.length ?? 0) &&
      assets.every(
        (asset, index) =>
          asset.path === local?.referenceStoragePaths?.[index] &&
          local?.references?.[index] instanceof Blob &&
          local.references[index].size === asset.size,
      )
    );
  });
  const draftAssets = project.draftReferences ?? [];
  const draftMatch =
    draftAssets.length === (cached.draftReferences?.length ?? 0) &&
    draftAssets.every(
      (asset, index) =>
        asset.path === cached.draftReferenceStoragePaths?.[index] &&
        cached.draftReferences?.[index] instanceof Blob &&
        cached.draftReferences[index].size === asset.size,
    );
  return versionsMatch && referencesMatch && draftMatch;
}

export async function saveCloudConversation(conversation: Conversation) {
  if ((await persistenceMode()) === "local") return conversation;
  try {
    return await durableConversation(conversation);
  } catch (error) {
    modeCache = null;
    throw error;
  }
}

export async function loadCloudConversations(cached: Conversation[] = []) {
  const response = await fetch("/api/projects", { cache: "no-store" });
  const result = await response.json().catch(() => null);
  if (!response.ok)
    throw Error(result?.error ?? "Could not restore saved projects.");
  if (result?.mode === "local")
    return { mode: "local" as const, projects: [] as Conversation[] };
  if (
    result?.mode !== "supabase" ||
    !Array.isArray(result.projects)
  )
    throw Error("Cloud project response is invalid.");
  const cacheById = new Map(cached.map((project) => [project.id, project]));
  const projects = await Promise.all(
    (result.projects as CloudProject[]).map((remote) => {
      const local = cacheById.get(remote.project.id);
      return local && hasLocalAssets(local, remote.project)
        ? local
        : restoreCloudProject(remote);
    }),
  );
  return { mode: "supabase" as const, projects };
}

export async function deleteCloudConversation(id: string) {
  if ((await persistenceMode()) === "local") return;
  const response = await fetch(`/api/projects?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
    cache: "no-store",
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.success !== true)
    throw Error(result?.error ?? "Could not delete the saved project.");
}
