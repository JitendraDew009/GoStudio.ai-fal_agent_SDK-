"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import type { Conversation } from "@/types/conversation";

import type { GeneratedMedia } from "@/types/generation";

type ProjectSession = {
  file: File;

  previewUrl: string;

  project: Conversation | null;

  restoredMedia: GeneratedMedia | null;

  restoredMediaUrl: string | null;
};

type ProjectContextType = {
  activeProject: Conversation | null;

  selectedFile: File | null;

  previewUrl: string | null;

  restoredMedia: GeneratedMedia | null;

  restoredMediaUrl: string | null;

  openProject: (project: Conversation) => void;

  selectProduct: (file: File) => void;

  clearProject: () => void;
};

const ProjectContext =
  createContext<ProjectContextType | null>(null);

export function ProjectProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [session, setSession] =
    useState<ProjectSession | null>(null);

  // Release unused object URLs
  useEffect(() => {
    if (!session) return;

    return () => {
      URL.revokeObjectURL(session.previewUrl);

      if (
        session.restoredMediaUrl &&
        session.restoredMedia?.blob
      ) {
        URL.revokeObjectURL(
          session.restoredMediaUrl
        );
      }
    };
  }, [session]);

  // Restore a saved project
  function openProject(project: Conversation) {
    const generatedMedia =
      project.generatedMedia ?? [];

    const selectedImage =
      generatedMedia.find(
        (media) =>
          media.id === project.selectedGenerationId
      ) ??
      [...generatedMedia].reverse().find(
        (media) =>
          media.type === "image" &&
          media.blob instanceof Blob &&
          media.blob.size > 0
      );

    // Create a fresh preview URL from stored Blob
    const restoredMediaUrl = selectedImage?.blob
      ? URL.createObjectURL(selectedImage.blob)
      : null;

    setSession({
      file: project.productImage,

      previewUrl: URL.createObjectURL(
        project.productImage
      ),

      project,

      restoredMedia: selectedImage ?? null,

      restoredMediaUrl,
    });
  }

  // Start a new product session
  function selectProduct(file: File) {
    setSession({
      file,

      previewUrl: URL.createObjectURL(file),

      project: null,

      restoredMedia: null,

      restoredMediaUrl: null,
    });
  }

  // Reset workspace
  function clearProject() {
    setSession(null);
  }

  return (
    <ProjectContext.Provider
      value={{
        activeProject:
          session?.project ?? null,

        selectedFile:
          session?.file ?? null,

        previewUrl:
          session?.previewUrl ?? null,

        restoredMedia:
          session?.restoredMedia ?? null,

        restoredMediaUrl:
          session?.restoredMediaUrl ?? null,

        openProject,

        selectProduct,

        clearProject,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useProject() {
  const context = useContext(ProjectContext);

  if (!context) {
    throw new Error(
      "useProject must be used inside ProjectProvider"
    );
  }

  return context;
}