"use client";

import { useState } from "react";

import { saveConversation } from "@/lib/conversationService";

import { useProject } from "@/context/ProjectContext";
import { usePreview } from "@/context/PreviewContext";

import type {
  Conversation,
  ConversationMessage,
} from "@/types/conversation";

import type { CreativeBrief } from "@/types/creative";

import type { GeneratedMedia } from "@/types/generation";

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
  generatedMedia: GeneratedMedia[];
  selectedGenerationId: string | null;
};

export default function SaveProjectButton({
  selectedFile,
  messages,
  brief,
  generationPrompt,
  falConversationId,
}: SaveProjectButtonProps) {
  const { activeProject } = useProject();

  const {
    generatedMedia,
    selectedMediaId,
    status,
  } = usePreview();

  const [isSaving, setIsSaving] = useState(false);

  const [savedSnapshot, setSavedSnapshot] =
    useState<SavedSnapshot | null>(null);

  const [error, setError] = useState("");

  const currentFalConversationId =
    falConversationId ??
    activeProject?.falConversationId ??
    null;

  // Detect unsaved changes
  const isSaved =
    savedSnapshot !== null &&
    savedSnapshot.messages === messages &&
    savedSnapshot.brief === brief &&
    savedSnapshot.generationPrompt === generationPrompt &&
    savedSnapshot.falConversationId ===
      currentFalConversationId &&
    savedSnapshot.selectedFile === selectedFile &&
    savedSnapshot.generatedMedia === generatedMedia &&
    savedSnapshot.selectedGenerationId ===
      selectedMediaId;

  const isGenerating = status === "generating";

  async function handleSave() {
    if (
      isSaving ||
      isSaved ||
      isGenerating ||
      messages.length === 0
    ) {
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      const conversation: Conversation = {
        id: activeProject?.id ?? messages[0].id,

        title: brief.prompt.trim().slice(0, 60),

        falConversationId: currentFalConversationId,

        productImage: selectedFile,

        messages,

        brief,

        generationPrompt,

        selectedGenerationId: selectedMediaId,

        // Persist all generated images
        generatedMedia,

        createdAt:
          activeProject?.createdAt ??
          messages[0].createdAt,

        updatedAt: new Date().toISOString(),
      };

      await saveConversation(conversation);

      setSavedSnapshot({
        messages,
        brief,
        generationPrompt,
        falConversationId: currentFalConversationId,
        selectedFile,
        generatedMedia,
        selectedGenerationId: selectedMediaId,
      });
    } catch (err) {
      if (
        err instanceof DOMException &&
        err.name === "QuotaExceededError"
      ) {
        setError(
          "Browser storage is full. Free some space and try again."
        );
      } else {
        setError(
          "Unable to save project. Please try again."
        );
      }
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
          isGenerating ||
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
        <div
          role="status"
          className="mt-2 text-center"
        >
          <p className="text-xs text-muted">
            Saved on this browser.
          </p>

          {generatedMedia.length > 0 && (
            <p className="mt-1 text-xs text-primary">
              {generatedMedia.length} generated{" "}
              {generatedMedia.length === 1
                ? "preview"
                : "previews"}{" "}
              saved.
            </p>
          )}
        </div>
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