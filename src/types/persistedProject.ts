import type { Conversation, ConversationMessage } from "./conversation";
import type { GeneratedMedia } from "./generation";

export type StoredAsset = {
  path: string;
  name: string;
  type: string;
  size: number;
  lastModified?: number;
};

type StoredMessage = Omit<
  ConversationMessage,
  "references" | "referenceStoragePaths"
> & {
  references?: StoredAsset[];
};

type StoredMedia = Omit<GeneratedMedia, "blob" | "url" | "storageSize"> & {
  storagePath: string;
  storageSize: number;
};

export type PersistedConversation = Omit<
  Conversation,
  | "productImage"
  | "productImageStoragePath"
  | "messages"
  | "generatedMedia"
  | "draftReferences"
  | "draftReferenceStoragePaths"
> & {
  productImage: StoredAsset;
  messages: StoredMessage[];
  generatedMedia: StoredMedia[];
  draftReferences?: StoredAsset[];
};
