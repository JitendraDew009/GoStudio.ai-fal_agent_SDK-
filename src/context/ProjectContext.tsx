"use client";

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";

import type { Conversation } from "@/types/conversation";

// Shared project data
type ProjectContextType = {
  activeProject: Conversation | null;
  openProject: (project: Conversation) => void;
  clearProject: () => void;
};

// Create context
const ProjectContext = createContext<ProjectContextType | null>(
  null
);

// Provider component
export function ProjectProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [activeProject, setActiveProject] =
    useState<Conversation | null>(null);

  // Open saved project
  function openProject(project: Conversation) {
    setActiveProject(project);
  }

  // Clear current project
  function clearProject() {
    setActiveProject(null);
  }

  return (
    <ProjectContext.Provider
      value={{
        activeProject,
        openProject,
        clearProject,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

// Custom React Hook
export function useProject() {
  const context = useContext(ProjectContext);

  if (!context) {
    throw new Error(
      "useProject must be used inside ProjectProvider"
    );
  }

  return context;
}