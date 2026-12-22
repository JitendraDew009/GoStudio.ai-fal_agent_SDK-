"use client";

import { useEffect, useRef, useState } from "react";

import { usePreview } from "@/context/PreviewContext";

import {
  fetchGenerationResult,
} from "@/lib/generationResultApi";

export default function LoadGenerationButton() {
  const {
    status,
    generatedMedia,
    completeGeneration,
  } = usePreview();

  const [requestId, setRequestId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const controllerRef =
    useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  // Development-only testing interface
  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  const alreadyLoaded = generatedMedia.some(
    (media) => media.id === requestId.trim()
  );

  async function handleLoad() {
    if (
      !requestId.trim() ||
      alreadyLoaded ||
      controllerRef.current ||
      status === "generating"
    ) {
      return;
    }

    const controller = new AbortController();

    controllerRef.current = controller;

    setIsLoading(true);
    setError("");

    try {
      const result = await fetchGenerationResult(
        requestId,
        controller.signal
      );

      if (controller.signal.aborted) return;

      if (
        result.status !== "completed" ||
        !result.media?.blob
      ) {
        throw new Error(
          "Generation is not complete yet."
        );
      }

      const previewUrl = URL.createObjectURL(
        result.media.blob
      );

      completeGeneration(
        result.media,
        previewUrl
      );
    } catch (error) {
      if (controller.signal.aborted) return;

      setError(
        error instanceof Error
          ? error.message
          : "Unable to load advertisement."
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }

      controllerRef.current = null;
    }
  }

  return (
    <div className="mt-5 rounded-2xl border border-primary/20 bg-primary/5 p-4">
      <h3 className="text-sm font-semibold text-primary">
        Load existing AI advertisement
      </h3>

      <p className="mt-2 text-xs leading-5 text-muted">
        Development preview. Retrieve a previously
        generated image without creating a new one.
      </p>

      <input
        type="text"
        aria-label="Generation request ID"
        value={requestId}
        onChange={(event) => {
          setRequestId(event.target.value);
          setError("");
        }}
        placeholder="Enter generation request ID"
        disabled={isLoading}
        className="mt-4 w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
      />

      <button
        type="button"
        onClick={handleLoad}
        disabled={
          isLoading ||
          alreadyLoaded ||
          !requestId.trim() ||
          status === "generating"
        }
        className="mt-3 w-full rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoading
          ? "Loading advertisement..."
          : alreadyLoaded
            ? "✓ Advertisement loaded"
            : "Load AI advertisement"}
      </button>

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