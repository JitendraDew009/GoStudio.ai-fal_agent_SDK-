import { openDB, type DBSchema } from "idb";

import type { Conversation } from "@/types/conversation";

// Database structure
interface ProductStudioDB extends DBSchema {
  photos: { key: string; value: { id: string; file: File; createdAt: number } };
  conversations: {
    key: string;
    value: Conversation;

    indexes: {
      "by-updated": string;
    };
  };
}

// Open or create database
export function getDatabase() {
  return openDB<ProductStudioDB>("product-studio-db", 2, {
    upgrade(db) {
      if (!db.objectStoreNames.contains("photos"))
        db.createObjectStore("photos", { keyPath: "id" });
      if (!db.objectStoreNames.contains("conversations")) {
        const store = db.createObjectStore("conversations", {
          keyPath: "id",
        });

        store.createIndex("by-updated", "updatedAt");
      }
    },
  });
}
