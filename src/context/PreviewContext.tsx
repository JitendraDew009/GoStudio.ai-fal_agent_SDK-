"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { useProject } from "@/context/ProjectContext";

import type { GeneratedMedia } from "@/types/generation";

type PreviewStatus =
  | "idle"
  | "generating"
  | "completed"
  | "failed";

type PreviewContextType = {
  generatedUrl: string | null;

  generatedMedia: GeneratedMedia[];

  selectedMediaId: string | null;

  status: PreviewStatus;

  startGeneration: () => void;

  completeGeneration: (
    media: GeneratedMedia,
    url: string
  ) => void;

  failGeneration: () => void;

  cancelGeneration: () => void;

  resetGeneration: () => void;

  selectGeneratedMedia: (
    media: GeneratedMedia,
    url: string
  ) => void;
};

const PreviewContext =
  createContext<PreviewContextType | null>(null);

export function PreviewProvider({
  children,
}: {
  children: ReactNode;
}) {
  const {
    activeProject,
    restoredMediaUrl,
  } = useProject();

  // Restore generated media history
  const [generatedMedia, setGeneratedMedia] =
    useState<GeneratedMedia[]>(
      activeProject?.generatedMedia ?? []
    );

  // Restore latest image preview
  const [generatedUrl, setGeneratedUrl] =
    useState<string | null>(
      restoredMediaUrl ?? null
    );

  const [status, setStatus] =
    useState<PreviewStatus>(
      restoredMediaUrl ? "completed" : "idle"
    );

  const [selectedMediaId, setSelectedMediaId] =
    useState<string | null>(
      activeProject?.selectedGenerationId ??
      (activeProject?.generatedMedia ?? []).at(-1)?.id ??
      null
    );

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
  const completeGeneration = useCallback(
    (media: GeneratedMedia, url: string) => {
      setGeneratedMedia((previous) => [
        ...previous,
        media,
      ]);

      setGeneratedUrl(url);
      setSelectedMediaId(media.id);
      setStatus("completed");
    },
    []
  );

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
    setSelectedMediaId(null);
    setStatus("idle");
  }, []);

  const selectGeneratedMedia = useCallback(
    (media: GeneratedMedia, url: string) => {
      setGeneratedUrl(url);
      setSelectedMediaId(media.id);
      setStatus("completed");
    },
    []
  );

  return (
    <PreviewContext.Provider
      value={{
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
    throw new Error(
      "usePreview must be used inside PreviewProvider"
    );
  }

  return context;
}