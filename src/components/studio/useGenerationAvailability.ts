"use client";

import { useEffect, useState } from "react";

export type GenerationAvailability =
  | "checking"
  | "live"
  | "offline"
  | "unavailable";

export function useGenerationAvailability(enabled: boolean) {
  const [mode, setMode] = useState<GenerationAvailability>("checking");
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    async function check() {
      let next: GenerationAvailability = "unavailable";
      try {
        const response = await fetch("/api/health", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (response.ok) {
          const health = await response.json();
          if (health.liveGeneration === true) next = "live";
          else if (health.offlinePreview === true) next = "offline";
        }
      } catch {
        // Leave the paid action unavailable on errors.
      }
      if (!controller.signal.aborted) setMode(next);
    }
    void check();
    return () => controller.abort();
  }, [enabled]);
  return mode;
}
