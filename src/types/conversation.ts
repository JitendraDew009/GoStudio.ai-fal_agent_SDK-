import type { CreativeBrief, InstructionOverrides } from "./creative";
import type { GeneratedMedia } from "./generation";

export type ConversationMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  references?: File[];
  referenceStoragePaths?: string[];
  createdAt: string;

  // Optional fal response reference
  falResponseId?: string;
};

export type Conversation = {
  draft?: string;
  instructionOverrides?: InstructionOverrides | null;
  useOriginal?: boolean;
  draftReferences?: File[];
  draftReferenceStoragePaths?: string[];
  sample?: boolean;
  // Local project identity
  id: string;
  title: string;

  // Remote fal conversation identity
  falConversationId?: string | null;

  // Original product image
  productImage: File;
  productImageStoragePath?: string;
  // Browser-only marker: a cloud copy of this project was saved successfully.
  cloudSyncedAt?: string;

  // Conversation history
  messages: ConversationMessage[];

  // Creative preferences
  brief: CreativeBrief | null;

  // Prepared generation instructions
  generationPrompt: string | null;

  // Selected generated version for restoration
  selectedGenerationId?: string | null;

  // Generated images and videos
  generatedMedia: GeneratedMedia[];

  // Project timestamps
  createdAt: string;
  updatedAt: string;
};
