"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import type { Conversation } from "@/types/conversation";

type ProjectSession = {
  file: File;
  previewUrl: string;
  project: Conversation | null;
};

type ProjectContextType = {
  activeProject: Conversation | null;
  selectedFile: File | null;
  previewUrl: string | null;
  openProject: (project: Conversation) => void;
  selectProduct: (file: File) => void;
  clearProject: () => void;
};

const ProjectContext = createContext<ProjectContextType | null>(
  null
);

export function ProjectProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [session, setSession] =
    useState<ProjectSession | null>(null);

  // Release unused preview URLs
  useEffect(() => {
    if (!session) return;

    return () => {
      URL.revokeObjectURL(session.previewUrl);
    };
  }, [session]);

  // Restore saved project
  function openProject(project: Conversation) {
    setSession({
      file: project.productImage,
      previewUrl: URL.createObjectURL(project.productImage),
      project,
    });
  }

  // Start with a newly selected product
  function selectProduct(file: File) {
    setSession({
      file,
      previewUrl: URL.createObjectURL(file),
      project: null,
    });
  }

  // Clear current workspace
  function clearProject() {
    setSession(null);
  }

  return (
    <ProjectContext.Provider
      value={{
        activeProject: session?.project ?? null,
        selectedFile: session?.file ?? null,
        previewUrl: session?.previewUrl ?? null,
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