import { getDatabase } from "./database";
import type { Conversation } from "@/types/conversation";

// Create or update a conversation
export async function saveConversation(
  conversation: Conversation,
): Promise<void> {
  const db = await getDatabase();

  try {
    await db.put("conversations", {
      ...conversation,
      updatedAt: new Date().toISOString(),
    });
  } finally {
    db.close();
  }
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
    return updated;
  } finally {
    db.close();
  }
}

// Retrieve all conversations
export async function getAllConversations(): Promise<Conversation[]> {
  const db = await getDatabase();

  try {
    const conversations = await db.getAllFromIndex(
      "conversations",
      "by-updated",
    );

    return conversations.reverse();
  } finally {
    db.close();
  }
}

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
  const db = await getDatabase();

  try {
    await db.delete("conversations", id);
  } finally {
    db.close();
  }
}
