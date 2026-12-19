"use client";

import { useState } from "react";

import { saveConversation } from "@/lib/conversationService";

import type {
  Conversation,
  ConversationMessage,
} from "@/types/conversation";

import type { CreativeBrief } from "@/types/creative";

type SaveProjectButtonProps = {
  selectedFile: File;
  messages: ConversationMessage[];
  brief: CreativeBrief;
  generationPrompt: string;
};

export default function SaveProjectButton({
  selectedFile,
  messages,
  brief,
  generationPrompt,
}: SaveProjectButtonProps) {
  const [isSaving, setIsSaving] = useState(false);

  const [savedMessages, setSavedMessages] =
    useState<ConversationMessage[] | null>(null);

  const [error, setError] = useState("");

  const isSaved = savedMessages === messages;

  async function handleSave() {
    if (isSaving || isSaved || messages.length === 0) {
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      const conversation: Conversation = {
        id: messages[0].id,

        title: brief.prompt.trim().slice(0, 60),

        productImage: selectedFile,

        messages,

        brief,

        generationPrompt,

        generatedMedia: [],

        createdAt: messages[0].createdAt,

        updatedAt: new Date().toISOString(),
      };

      await saveConversation(conversation);

      setSavedMessages(messages);
    } catch {
      setError("Unable to save project. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={handleSave}
        disabled={isSaving || isSaved || messages.length === 0}
        className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSaving
          ? "Saving..."
          : isSaved
            ? "✓ Project saved"
            : "Save project"}
      </button>

      {isSaved && (
        <p
          role="status"
          className="mt-2 text-center text-xs text-muted"
        >
          Saved on this browser.
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-3 text-sm text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  );
}