"use client";

import { useState } from "react";

import { useProject } from "@/context/ProjectContext";
import { saveConversation } from "@/lib/conversationService";

import type {
  Conversation,
  ConversationMessage,
} from "@/types/conversation";

type SaveVideoProjectButtonProps = {
  selectedFile: File;
  messages: ConversationMessage[];
  isLoading: boolean;
};

export default function SaveVideoProjectButton({
  selectedFile,
  messages,
  isLoading,
}: SaveVideoProjectButtonProps) {
  const { activeProject } = useProject();

  const [isSaving, setIsSaving] = useState(false);

  const [savedMessages, setSavedMessages] =
    useState<ConversationMessage[] | null>(
      activeProject?.messages ?? null
    );

  const [error, setError] = useState("");

  // Check whether current messages are already saved
  const isSaved = savedMessages === messages;

  async function handleSave() {
    if (
      isSaving ||
      isLoading ||
      isSaved ||
      messages.length === 0
    ) {
      return;
    }

    // Extract user editing instructions
    const userMessages = messages.filter(
      (message) => message.role === "user"
    );

    const firstMessage = userMessages[0];

    if (!firstMessage) return;

    setIsSaving(true);
    setError("");

    try {
      // Prepare video editing instructions
      const generationPrompt = userMessages
        .map(
          (message, index) =>
            `${index + 1}. ${message.content}`
        )
        .join("\n");

      // Create or update video project
      const conversation: Conversation = {
        id: activeProject?.id ?? firstMessage.id,

        title:
          activeProject?.title ??
          firstMessage.content.trim().slice(0, 60),

        falConversationId:
          activeProject?.falConversationId ?? null,

        // Store original video file in IndexedDB
        productImage: selectedFile,

        messages,

        brief: null,

        generationPrompt,

        generatedMedia:
          activeProject?.generatedMedia ?? [],

        createdAt:
          activeProject?.createdAt ??
          firstMessage.createdAt,

        updatedAt: new Date().toISOString(),
      };

      await saveConversation(conversation);

      setSavedMessages(messages);
    } catch {
      setError(
        "Unable to save video project. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={handleSave}
        disabled={
          isSaving ||
          isLoading ||
          isSaved ||
          messages.length === 0
        }
        className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSaving
          ? "Saving..."
          : isSaved
            ? "✓ Video project saved"
            : "Save video project"}
      </button>

      {/* Successfully saved */}
      {isSaved && (
        <p
          role="status"
          className="mt-2 text-center text-xs text-muted"
        >
          Video and conversation saved on this browser.
        </p>
      )}

      {/* Error handling */}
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