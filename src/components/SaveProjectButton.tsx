"use client";

import { useState } from "react";

import { saveConversation } from "@/lib/conversationService";

import { useProject } from "@/context/ProjectContext";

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
  falConversationId?: string | null;
};

type SavedSnapshot = {
  messages: ConversationMessage[];
  brief: CreativeBrief;
  generationPrompt: string;
  falConversationId: string | null;
  selectedFile: File;
};

export default function SaveProjectButton({
  selectedFile,
  messages,
  brief,
  generationPrompt,
  falConversationId,
}: SaveProjectButtonProps) {
  const { activeProject } = useProject();

  const [isSaving, setIsSaving] = useState(false);

  const [savedSnapshot, setSavedSnapshot] =
    useState<SavedSnapshot | null>(null);

  const [error, setError] = useState("");

  // Use the current or restored fal conversation ID
  const currentFalConversationId =
    falConversationId ??
    activeProject?.falConversationId ??
    null;

  // Detect changes since the last save
  const isSaved =
    savedSnapshot !== null &&
    savedSnapshot.messages === messages &&
    savedSnapshot.brief === brief &&
    savedSnapshot.generationPrompt === generationPrompt &&
    savedSnapshot.falConversationId ===
      currentFalConversationId &&
    savedSnapshot.selectedFile === selectedFile;

  async function handleSave() {
    if (isSaving || isSaved || messages.length === 0) {
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      const conversation: Conversation = {
        // Preserve existing project identity
        id: activeProject?.id ?? messages[0].id,

        title: brief.prompt.trim().slice(0, 60),

        // Save remote conversation reference
        falConversationId: currentFalConversationId,

        // Store original product
        productImage: selectedFile,

        // Store conversation history
        messages,

        // Store creative preferences
        brief,

        // Store generation instructions
        generationPrompt,

        // Preserve previously generated media
        generatedMedia:
          activeProject?.generatedMedia ?? [],

        // Preserve original creation timestamp
        createdAt:
          activeProject?.createdAt ??
          messages[0].createdAt,

        updatedAt: new Date().toISOString(),
      };

      await saveConversation(conversation);

      // Remember the successfully saved state
      setSavedSnapshot({
        messages,
        brief,
        generationPrompt,
        falConversationId: currentFalConversationId,
        selectedFile,
      });
    } catch {
      setError(
        "Unable to save project. Please try again."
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
          isSaved ||
          messages.length === 0
        }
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