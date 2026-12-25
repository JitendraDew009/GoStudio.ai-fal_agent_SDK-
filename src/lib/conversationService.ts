import { getDatabase } from "./database";
import type { Conversation } from "@/types/conversation";
import { shouldUploadMissingProject, singleFlight } from "./projectSync";
import {
  deleteCloudConversation,
  loadCloudConversations,
  saveCloudConversation,
} from "./projectPersistenceApi";

// Create or update a conversation
export async function saveConversation(
  conversation: Conversation,
): Promise<Conversation> {
  const db = await getDatabase();

  try {
    const previous = await db.get("conversations", conversation.id);
    const local = {
      ...conversation,
      updatedAt: new Date().toISOString(),
    };
    const merged = mergeStoragePaths(local, previous);
    // Preserve known cloud provenance even if the next network save fails.
    await db.put("conversations", merged);
    const durable = await saveCloudConversation(merged);
    const saved = {
      ...durable,
      updatedAt: durable.updatedAt || local.updatedAt,
    };
    await db.put("conversations", saved);
    return saved;
  } finally {
    db.close();
  }
}

function sameFiles(current: File[] | undefined, previous: File[] | undefined) {
  return (
    current !== undefined &&
    previous !== undefined &&
    current?.length === previous?.length &&
    current?.every((file, index) => {
      const old = previous[index];
      return (
        file.name === old.name &&
        file.type === old.type &&
        file.size === old.size &&
        file.lastModified === old.lastModified
      );
    })
  );
}

function mergeStoragePaths(current: Conversation, previous?: Conversation) {
  if (!previous) return current;
  const oldMessages = new Map(previous.messages.map((message) => [message.id, message]));
  const sameProduct =
    current.productImage.name === previous.productImage.name &&
    current.productImage.type === previous.productImage.type &&
    current.productImage.size === previous.productImage.size &&
    current.productImage.lastModified === previous.productImage.lastModified;
  return {
    ...current,
    cloudSyncedAt: current.cloudSyncedAt ?? previous.cloudSyncedAt ??
      (previous.productImageStoragePath ? previous.updatedAt : undefined),
    productImageStoragePath:
      sameProduct
        ? (current.productImageStoragePath ?? previous.productImageStoragePath)
        : undefined,
    generatedMedia: current.generatedMedia.map((media) => ({
      ...media,
      storagePath:
        media.storagePath ??
        previous.generatedMedia.find((item) => item.id === media.id)?.storagePath,
      storageSize:
        media.storageSize ??
        previous.generatedMedia.find((item) => item.id === media.id)?.storageSize,
    })),
    messages: current.messages.map((message) => {
      const old = oldMessages.get(message.id);
      return {
        ...message,
        referenceStoragePaths:
          old && sameFiles(message.references, old.references)
            ? old.referenceStoragePaths
            : undefined,
      };
    }),
    draftReferenceStoragePaths:
      sameFiles(current.draftReferences, previous.draftReferences)
        ? previous.draftReferenceStoragePaths
        : undefined,
  };
}

// Read the latest record inside the write transaction to preserve other edits.
export async function renameConversation(id: string, title: string) {
  const db = await getDatabase();
  try {
    const tx = db.transaction("conversations", "readwrite");
    const record = await tx.store.get(id);
    if (!record) throw new Error("Project no longer available");
    const updated = { ...record, title, updatedAt: new Date().toISOString() };
    await tx.store.put(updated);
    await tx.done;
    return await saveConversation(updated);
  } finally {
    db.close();
  }
}

// Retrieve all conversations
export const getAllConversations = singleFlight(async (): Promise<Conversation[]> => {
  const db = await getDatabase();

  try {
    const local = await db.getAllFromIndex(
      "conversations",
      "by-updated",
    );
    const cached = local.reverse();
    const cloud = await loadCloudConversations(cached);
    if (cloud.mode === "local") return cached;

    const localById = new Map(cached.map((project) => [project.id, project]));
    const cloudById = new Map(cloud.projects.map((project) => [project.id, project]));
    const restored: Conversation[] = [];
    for (const remote of cloud.projects) {
      const cachedProject = localById.get(remote.id);
      if (
        cachedProject &&
        cachedProject.updatedAt > remote.updatedAt
      ) {
        restored.push(await saveConversation(cachedProject));
      } else {
        await db.put("conversations", remote);
        restored.push(remote);
      }
    }
    for (const localProject of cached) {
      if (cloudById.has(localProject.id)) continue;
      if (!shouldUploadMissingProject(localProject)) continue;
      restored.push(await saveConversation(localProject));
    }
    return restored.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } finally {
    db.close();
  }
});

// Retrieve a single conversation by ID
export async function getConversationById(
  id: string,
): Promise<Conversation | undefined> {
  const db = await getDatabase();

  try {
    return await db.get("conversations", id);
  } finally {
    db.close();
  }
}

// Delete a conversation
export async function deleteConversation(id: string): Promise<void> {
  await deleteCloudConversation(id);
  const db = await getDatabase();

  try {
    await db.delete("conversations", id);
  } finally {
    db.close();
  }
}
