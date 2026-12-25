"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { activeMessages, restoreVersion } from "@/lib/versionContext";
import { useAutosave } from "./useAutosave";
import { useEdits } from "./useEdits";
import { useProject } from "@/context/ProjectContext";

import type { GeneratedMedia } from "@/types/generation";

type PreviewStatus = "idle" | "generating" | "completed" | "failed";

type PreviewContextType = ReturnType<typeof useEdits> & {
  autosave: ReturnType<typeof useAutosave>;
  generatedUrl: string | null;

  generatedMedia: GeneratedMedia[];

  selectedMediaId: string | null;

  status: PreviewStatus;

  startGeneration: () => void;

  completeGeneration: (media: GeneratedMedia, url: string) => void;

  failGeneration: () => void;

  cancelGeneration: () => void;

  resetGeneration: () => void;

  selectGeneratedMedia: (media: GeneratedMedia, url: string) => void;
};

const PreviewContext = createContext<PreviewContextType | null>(null);

export function PreviewProvider({
  children,
  initialPrompt,
}: {
  children: ReactNode;
  initialPrompt: string;
}) {
  const { activeProject, restoredMediaUrl, restoredMedia } = useProject();

  // Restore generated media history
  const [generatedMedia, setGeneratedMedia] = useState<GeneratedMedia[]>(
    activeProject?.generatedMedia ?? [],
  );

  // Restore latest image preview
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(
    restoredMediaUrl ?? null,
  );

  const [status, setStatus] = useState<PreviewStatus>(
    restoredMediaUrl ? "completed" : "idle",
  );

  const edits = useEdits(
    activeProject,
    restoredMedia?.id ?? null,
    status === "generating",
  );
  const {
    edit,
    current: { selectedMediaId },
  } = edits;
  const autosave = useAutosave(edits.current, generatedMedia, initialPrompt);
  function travel(direction: "undo" | "redo") {
    const target = direction === "undo" ? edits.undo : edits.redo;
    if (!target) return;
    if (target.selectedMediaId !== selectedMediaId) {
      const media = generatedMedia.find(
        (item) => item.id === target.selectedMediaId,
      );
      setGeneratedUrl(
        media?.blob ? URL.createObjectURL(media.blob) : (media?.url ?? null),
      );
      setStatus(media ? "completed" : "idle");
    }
    edits.travel(direction);
  }
  // Release locally created preview URLs
  useEffect(() => {
    if (
      !generatedUrl ||
      generatedUrl === restoredMediaUrl ||
      !generatedUrl.startsWith("blob:")
    ) {
      return;
    }

    return () => {
      URL.revokeObjectURL(generatedUrl);
    };
  }, [generatedUrl, restoredMediaUrl]);

  // Start generation
  const startGeneration = useCallback(() => {
    setStatus("generating");
  }, []);

  // Store completed generation
  function completeGeneration(media: GeneratedMedia, url: string) {
    const messages = activeMessages(
      edits.current.messages,
      generatedMedia,
      selectedMediaId,
    );
    const context = {
      messageIds: messages.map((m) => m.id),
      brief: {
        ...edits.current.briefState,
        processed: messages.filter((m) => m.role === "user").length,
      },
      instructionOverrides: edits.current.instructionOverrides,
    };
    setGeneratedMedia((previous) => [...previous, { ...media, context }]);

    setGeneratedUrl(url);
    edit({
      selectedMediaId: media.id,
      useOriginal: false,
      falConversationId: null,
    });
    setStatus("completed");
  }

  // Handle generation failure
  const failGeneration = useCallback(() => {
    setStatus("failed");
  }, []);

  // Cancel generation and preserve previous preview
  const cancelGeneration = useCallback(() => {
    setStatus(generatedUrl ? "completed" : "idle");
  }, [generatedUrl]);

  // Reset preview without deleting history
  const resetGeneration = useCallback(() => {
    setGeneratedUrl(null);
    edit({ selectedMediaId: null });
    setStatus("idle");
  }, [edit]);

  function selectGeneratedMedia(media: GeneratedMedia, url: string) {
    setGeneratedUrl(url);
    edit({
      ...restoreVersion(edits.current.messages, generatedMedia, media),
      selectedMediaId: media.id,
      useOriginal: false,
      falConversationId: null,
    });
    setStatus("completed");
  }

  return (
    <PreviewContext.Provider
      value={{
        ...edits,
        autosave,
        travel,
        generatedUrl,
        generatedMedia,
        selectedMediaId,
        status,
        startGeneration,
        completeGeneration,
        failGeneration,
        cancelGeneration,
        resetGeneration,
        selectGeneratedMedia,
      }}
    >
      {children}
    </PreviewContext.Provider>
  );
}

export function usePreview() {
  const context = useContext(PreviewContext);

  if (!context) {
    throw new Error("usePreview must be used inside PreviewProvider");
  }

  return context;
}
