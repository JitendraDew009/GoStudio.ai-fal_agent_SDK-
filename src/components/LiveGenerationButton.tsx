"use client";

import { useEffect, useRef, useState } from "react";

import { usePreview } from "@/context/PreviewContext";

import { submitGenerationRequest } from "@/lib/generationApi";

import { TerminalJobError } from "@/lib/generationResultApi";
import { pollImageGeneration } from "@/lib/imageGenerationPolling";

import type { Platform } from "@/types/creative";

type LiveGenerationButtonProps = {
  generationPrompt: string;
  selectedFile: File | null;
  onCreated?: (
    media: import("@/types/generation").GeneratedMedia,
  ) => Promise<void>;
  references: File[];
  platform: Platform;
  ratio: import("@/lib/campaign").Ratio;
  approved: boolean;
};

type PendingOperation = {
  operationId: string;
  requestId?: string;
};

// Create a stable identifier for this image and prompt
async function createOperationStorageKey(
  file: File | null,
  prompt: string,
  platform: Platform,
  references: File[],
): Promise<string> {
  const imageBuffer = file ? await file.arrayBuffer() : new ArrayBuffer(0);

  const imageHash = await crypto.subtle.digest("SHA-256", imageBuffer);

  const imageId = Array.from(new Uint8Array(imageHash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  const data = new TextEncoder().encode(
    JSON.stringify([
      imageId,
      prompt,
      platform,
      ...(await Promise.all(
        references.map(async (file) =>
          Array.from(
            new Uint8Array(
              await crypto.subtle.digest("SHA-256", await file.arrayBuffer()),
            ),
          ),
        ),
      )),
    ]),
  );

  const hash = await crypto.subtle.digest("SHA-256", data);

  const key = Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  return `product-studio-operation-${key}`;
}

export default function LiveGenerationButton({
  generationPrompt,
  selectedFile,
  onCreated,
  references,
  platform,
  ratio,
  approved,
}: LiveGenerationButtonProps) {
  const {
    status,
    generatedMedia,
    startGeneration,
    completeGeneration,
    failGeneration,
    cancelGeneration,
  } = usePreview();

  const [isProcessing, setIsProcessing] = useState(false);

  const [progress, setProgress] = useState("");

  const [error, setError] = useState("");

  const [success, setSuccess] = useState(false);
  const [liveEnabled, setLiveEnabled] = useState(false);

  const controllerRef = useRef<AbortController | null>(null);

  const pendingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCapability() {
      try {
        const response = await fetch("/api/health", {
          cache: "no-store",
          signal: controller.signal,
        });

        const result = await response.json().catch(() => null);

        if (
          !controller.signal.aborted &&
          response.ok &&
          result?.liveGeneration === true
        ) {
          setLiveEnabled(true);
        }
      } catch {
        if (!controller.signal.aborted) {
          setLiveEnabled(false);
        }
      }
    }

    void loadCapability();

    return () => controller.abort();
  }, []);

  // Stop local tracking when component unmounts
  useEffect(() => {
    return () => {
      controllerRef.current?.abort();

      if (pendingRef.current) {
        pendingRef.current = false;
        cancelGeneration();
      }
    };
  }, [generationPrompt, selectedFile, platform, cancelGeneration]);

  async function handleGenerate() {
    if (!approved || pendingRef.current || status === "generating") {
      return;
    }

    const confirmed = window.confirm(
      "Generate one real AI advertisement? " +
        (selectedFile
          ? "This sends your photo, instructions and references to fal and "
          : "This sends your description to fal and ") +
        "may consume credits.",
    );

    if (!confirmed) return;

    const controller = new AbortController();

    controllerRef.current = controller;
    pendingRef.current = true;

    setIsProcessing(true);
    setSuccess(false);
    setError("");

    setProgress("Preparing your advertisement...");

    startGeneration();

    let storageKey = "";
    try {
      // Identify current generation operation
      storageKey = await createOperationStorageKey(
        selectedFile,
        generationPrompt + "\n" + ratio,
        platform,
        references,
      );

      controller.signal.throwIfAborted();

      const savedOperation = localStorage.getItem(storageKey);

      let operation: PendingOperation = {
        operationId: crypto.randomUUID(),
      };

      if (savedOperation) {
        try {
          const parsed = JSON.parse(
            savedOperation,
          ) as Partial<PendingOperation>;

          if (
            typeof parsed.operationId === "string" &&
            /^[0-9a-f-]{36}$/i.test(parsed.operationId)
          ) {
            operation = {
              operationId: parsed.operationId,
              ...(typeof parsed.requestId === "string"
                ? { requestId: parsed.requestId }
                : {}),
            };
          }
        } catch {
          localStorage.removeItem(storageKey);
        }
      }

      // Preserve the operation ID before submission
      localStorage.setItem(storageKey, JSON.stringify(operation));

      let requestId = operation.requestId;

      // Submit only if a request was not already received
      if (!requestId) {
        setProgress(
          selectedFile
            ? "Uploading your product image..."
            : "Sending your description...",
        );

        const response = await submitGenerationRequest({
          prompt: generationPrompt,
          media: selectedFile,
          references,
          approved,
          platform,
          mode: "live",
          ratio,
          operationId: operation.operationId,
          signal: controller.signal,
        });

        if (response.mock || response.status !== "queued") {
          throw new Error("Unexpected image generation response.");
        }

        requestId = response.requestId;

        // Save request ID for safe polling retries
        localStorage.setItem(
          storageKey,
          JSON.stringify({
            operationId: operation.operationId,
            requestId,
          }),
        );
      }

      controller.signal.throwIfAborted();

      setProgress("Waiting for AI generation...");

      // Track the existing generation
      const media = await pollImageGeneration(requestId, {
        signal: controller.signal,

        intervalMs: 3000,

        timeoutMs: 180000,

        onProgress: (message) => {
          if (!controller.signal.aborted) {
            setProgress(message);
          }
        },
      });

      controller.signal.throwIfAborted();

      if (!media.blob) {
        throw new Error("Generated advertisement is unavailable.");
      }

      // Prevent duplicate history entries
      const alreadyExists = generatedMedia.some((item) => item.id === media.id);

      if (onCreated) {
        await onCreated({
          ...media,
          platform,
          ratio,
          prompt: generationPrompt,
        });
      } else if (!alreadyExists) {
        const previewUrl = URL.createObjectURL(media.blob);

        completeGeneration(
          {
            ...media,
            platform,
            ratio,
            prompt: generationPrompt,
            provider: "fal",
          },
          previewUrl,
        );
      } else {
        cancelGeneration();
      }

      // Completed operations can be cleared
      localStorage.removeItem(storageKey);

      setSuccess(true);
      setProgress("");
    } catch (exception) {
      if (controller.signal.aborted) {
        return;
      }

      if (exception instanceof TerminalJobError && storageKey)
        localStorage.removeItem(storageKey);
      const message =
        exception instanceof Error
          ? exception.message
          : "Unable to generate advertisement.";

      setError(message);
      setProgress("");

      failGeneration();
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        pendingRef.current = false;

        if (!controller.signal.aborted) {
          setIsProcessing(false);
        }
      }
    }
  }

  function handleStopTracking() {
    controllerRef.current?.abort();

    controllerRef.current = null;
    pendingRef.current = false;

    setIsProcessing(false);

    setProgress("");

    setError(
      "Tracking stopped. The remote generation may still be running. Resume to check its status.",
    );

    cancelGeneration();
  }

  if (!liveEnabled && approved && !selectedFile)
    return (
      <p role="status" className="rounded-xl bg-surface p-4 text-sm text-muted">
        Live generation is off. Your description stays on this device.
      </p>
    );
  if (!liveEnabled || !approved) {
    return null;
  }

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-surface-elevated p-4">
      {/* AI generation header */}
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-primary">
          AI Image Generation
        </h3>

        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          fal AI
        </span>
      </div>

      {/* Model information */}
      <div className="space-y-2 text-sm">
        <div className="flex justify-between gap-4">
          <span className="text-muted">Model</span>

          <span className="font-medium">
            Nano Banana 2.1{selectedFile ? " Edit" : ""}
          </span>
        </div>

        <div className="flex justify-between gap-4">
          <span className="text-muted">Resolution</span>

          <span className="font-medium">1K</span>
        </div>

        <div className="flex justify-between gap-4">
          <span className="text-muted">Platform</span>

          <span className="font-medium">
            {platform} · {ratio}
          </span>
        </div>

        <div className="flex justify-between gap-4">
          <span className="text-muted">Images</span>

          <span className="font-medium">1</span>
        </div>
      </div>

      {/* Credit disclosure */}
      <p className="text-xs leading-5 text-muted">
        Real AI generation uses available API credits.
      </p>

      {/* Loading state */}
      {isProcessing && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-border bg-surface p-4"
        >
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-primary border-t-transparent"
            />

            <p className="text-sm text-primary">{progress}</p>
          </div>

          <button
            type="button"
            onClick={handleStopTracking}
            className="mt-4 text-sm text-red-600 hover:underline"
          >
            Stop tracking
          </button>
        </div>
      )}

      {/* Success state */}
      {success && (
        <div
          role="status"
          className="rounded-xl border border-primary/20 bg-surface p-4"
        >
          <p className="text-sm font-medium text-primary">
            ✓ AI advertisement ready
          </p>

          <p className="mt-2 text-xs text-muted">
            Your generated advertisement is available on the creative canvas.
            Save your project to keep it.
          </p>
        </div>
      )}

      {/* Error handling */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* Generation action */}
      {!isProcessing && (
        <button
          type="button"
          onClick={handleGenerate}
          disabled={status === "generating"}
          className="h-12 w-full rounded-xl bg-primary px-5 text-sm font-semibold text-[#07120f] transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {error
            ? "Retry or resume generation"
            : success
              ? "✦ Generate another advertisement"
              : selectedFile
                ? "Generate AI Advertisement"
                : "Generate image"}
        </button>
      )}
    </div>
  );
}
