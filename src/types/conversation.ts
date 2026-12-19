import type { CreativeBrief } from "./creative";
import type { GeneratedMedia } from "./generation";

export type ConversationMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

export type Conversation = {
  id: string;
  title: string;

  productImage: File;

  messages: ConversationMessage[];

  brief: CreativeBrief | null;

  generationPrompt: string | null;

  generatedMedia: GeneratedMedia[];

  createdAt: string;
  updatedAt: string;
};