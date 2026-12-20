"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";

type PreviewStatus =
  | "idle"
  | "generating"
  | "completed"
  | "failed";

type PreviewContextType = {
  generatedUrl: string | null;
  status: PreviewStatus;
  startGeneration: () => void;
  completeGeneration: (url: string) => void;
  failGeneration: () => void;
  resetGeneration: () => void;
};

const PreviewContext =
  createContext<PreviewContextType | null>(null);

export function PreviewProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [generatedUrl, setGeneratedUrl] =
    useState<string | null>(null);

  const [status, setStatus] =
    useState<PreviewStatus>("idle");

  const startGeneration = useCallback(() => {
    setGeneratedUrl(null);
    setStatus("generating");
  }, []);

  const completeGeneration = useCallback(
    (url: string) => {
      setGeneratedUrl(url);
      setStatus("completed");
    },
    []
  );

  const failGeneration = useCallback(() => {
    setGeneratedUrl(null);
    setStatus("failed");
  }, []);

  const resetGeneration = useCallback(() => {
    setGeneratedUrl(null);
    setStatus("idle");
  }, []);

  return (
    <PreviewContext.Provider
      value={{
        generatedUrl,
        status,
        startGeneration,
        completeGeneration,
        failGeneration,
        resetGeneration,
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