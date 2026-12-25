"use client";

import { useEffect, useRef, useState } from "react";
import { useGenerationAvailability } from "./studio/useGenerationAvailability";
import LiveGenerationButton from "./LiveGenerationButton";

import { dimensions, type Ratio } from "@/lib/campaign";
import type { Platform } from "@/types/creative";
import { usePreview } from "@/context/PreviewContext";
import { submitGenerationRequest } from "@/lib/generationApi";
import {
  isApprovalCurrent,
  type ApprovedGeneration,
} from "@/lib/generationApproval";

import type { GeneratedMedia } from "@/types/generation";

type GenerationApprovalProps = {
  generationPrompt: string;
  selectedFile: File;
  references: File[];
  ratio: Ratio;
  platform: Platform | null;
  onEditInstructions: () => void;
  promptValid: boolean;
  instructionsEditingDisabled: boolean;
  approvalRevision: number;
};

// Create a local mock advertisement
async function createMockPreview(file: File, ratio: Ratio): Promise<Blob> {
  const bitmap = await createImageBitmap(file);

  try {
    const canvas = document.createElement("canvas");

    const [w, h] = dimensions[ratio];
    canvas.width = w;
    canvas.height = h;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Canvas is unavailable.");
    }

    // Background gradient
    const gradient = context.createLinearGradient(0, 0, w, h);

    gradient.addColorStop(0, "#f4ede0");
    gradient.addColorStop(1, "#dcebe3");

    context.fillStyle = gradient;
    context.fillRect(0, 0, w, h);

    // Preserve image aspect ratio
    const maxWidth = w * 0.82;
    const maxHeight = h * 0.78;

    const scale = Math.min(maxWidth / bitmap.width, maxHeight / bitmap.height);

    const width = bitmap.width * scale;
    const height = bitmap.height * scale;

    const x = (w - width) / 2;
    const y = (h - height) / 2;

    // Product shadow
    context.save();

    context.shadowColor = "rgba(0, 0, 0, 0.18)";
    context.shadowBlur = 35;
    context.shadowOffsetY = 16;

    context.drawImage(bitmap, x, y, width, height);

    context.restore();

    // Clearly identify mock output
    context.fillStyle = "#246b50";
    context.font = "500 22px Arial";
    context.textAlign = "center";

    context.fillText("PRODUCT STUDIO · MOCK PREVIEW", w / 2, h - 60);

    // Convert canvas into persistent Blob
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error("Unable to create preview."));
        }
      }, "image/png");
    });

    return blob;
  } finally {
    bitmap.close();
  }
}

export default function GenerationApproval({
  generationPrompt,
  selectedFile,
  references,
  platform,
  ratio,
  onEditInstructions,
  promptValid,
  instructionsEditingDisabled,
  approvalRevision,
}: GenerationApprovalProps) {
  const {
    status,
    generatedMedia,
    startGeneration,
    completeGeneration,
    failGeneration,
    cancelGeneration,
  } = usePreview();

  const [approval, setApproval] = useState<ApprovedGeneration | null>(null);

  const [error, setError] = useState("");

  const [progressMessage, setProgressMessage] = useState("");
  const [isMockProcessing, setIsMockProcessing] = useState(false);

  const controllerRef = useRef<AbortController | null>(null);

  const requestRef = useRef(0);

  const pendingRef = useRef(false);

  const isApproved = isApprovalCurrent(
    approval,
    {
      prompt: generationPrompt,
      file: selectedFile,
      references,
      ratio,
      platform,
    },
    approvalRevision,
  );

  const availability = useGenerationAvailability(true);
  const isGenerating = status === "generating";

  // Cancel pending work when inputs change
  // or the component unmounts
  useEffect(() => {
    return () => {
      requestRef.current += 1;

      controllerRef.current?.abort();
      controllerRef.current = null;

      if (pendingRef.current) {
        pendingRef.current = false;
        cancelGeneration();
      }
    };
  }, [generationPrompt, selectedFile, cancelGeneration]);

  // Approve current creative instructions
  function handleApprove() {
    if (!generationPrompt.trim() || isGenerating) {
      return;
    }

    setError("");

    setApproval({
      snapshot: {
        prompt: generationPrompt,
        file: selectedFile,
        references: [...references],
        ratio,
        platform,
      },
      revision: approvalRevision,
    });
  }

  // Cancel active generation
  function handleCancelGeneration() {
    requestRef.current += 1;

    controllerRef.current?.abort();
    controllerRef.current = null;

    pendingRef.current = false;

    setProgressMessage("");
    setError("");

    cancelGeneration();
  }

  // Remove approval
  function handleCancelApproval() {
    setApproval(null);
    setError("");
    setProgressMessage("");
  }

  // Submit approved generation request
  async function handleGenerate() {
    if (
      availability !== "offline" ||
      !isApproved ||
      !promptValid ||
      isGenerating ||
      pendingRef.current
    ) {
      return;
    }

    pendingRef.current = true;
    setIsMockProcessing(true);

    const requestId = ++requestRef.current;

    const controller = new AbortController();

    controllerRef.current = controller;

    setError("");
    setProgressMessage("Validating your generation request...");

    startGeneration();

    // Prevent indefinitely pending network requests
    const timeout = setTimeout(() => {
      controller.abort(new Error("Generation request timed out."));
    }, 30000);

    try {
      // Step 1: Validate request through backend
      const response = await submitGenerationRequest({
        prompt: generationPrompt,
        media: selectedFile,
        platform: platform ?? undefined,
        ratio,
        references,
        approved: isApproved,
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (requestId !== requestRef.current) {
        return;
      }

      controller.signal.throwIfAborted();

      // Step 2: Confirm mock response
      if (response.mock !== true || response.status !== "ready") {
        throw new Error("Unexpected generation response.");
      }

      setProgressMessage("Creating your local preview...");

      // Step 3: Generate local mock preview
      const blob = await createMockPreview(selectedFile, ratio);

      // Ignore outdated results
      if (requestId !== requestRef.current || controller.signal.aborted) {
        return;
      }

      // Step 4: Prepare generated media
      const media: GeneratedMedia = {
        id: response.requestId,
        type: "image",
        provider: "mock",
        platform: platform ?? undefined,
        ratio,

        blob,

        prompt: generationPrompt,

        fileName: `product-studio-${Date.now()}.png`,

        mimeType: "image/png",

        createdAt: new Date().toISOString(),
      };

      const previewUrl = URL.createObjectURL(blob);

      // Step 5: Update canvas and generation history
      pendingRef.current = false;
      controllerRef.current = null;
      setIsMockProcessing(false);
      completeGeneration(media, previewUrl);

      setProgressMessage("");
    } catch (exception) {
      // Ignore cancelled or outdated requests
      if (requestId !== requestRef.current) {
        return;
      }

      const message = controller.signal.aborted
        ? "Generation request timed out. Please try again."
        : exception instanceof Error
          ? exception.message
          : "Unable to create your preview.";

      setError(message);
      setProgressMessage("");

      failGeneration();
    } finally {
      clearTimeout(timeout);

      if (requestId === requestRef.current) {
        pendingRef.current = false;
        controllerRef.current = null;
        setIsMockProcessing(false);
      }
    }
  }

  return (
    <div className="mt-4 space-y-3">
      {/* Generation history */}
      {generatedMedia.length > 0 && (
        <div className="rounded-xl border border-border bg-background p-4">
          <p className="text-sm font-medium text-primary">Generation history</p>

          <p className="mt-1 text-xs text-muted">
            {generatedMedia.length}{" "}
            {generatedMedia.length === 1 ? "preview" : "previews"} in this
            project.
          </p>
        </div>
      )}

      {/* Approval request */}
      {!isApproved && (
        <div>
          <p className="mt-2 text-sm leading-6 text-muted">
            Review your creative instructions before approving generation.
          </p>

          <button
            type="button"
            onClick={onEditInstructions}
            disabled={instructionsEditingDisabled || isGenerating}
            className="mt-3 w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm font-semibold text-foreground transition hover:border-primary/40 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
          >
            Review &amp; edit instructions
          </button>

          <button
            type="button"
            onClick={handleApprove}
            disabled={isGenerating || !generationPrompt.trim() || !promptValid}
            className="mt-4 h-12 w-full rounded-xl bg-primary px-5 text-sm font-semibold text-[#07120f] transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            Approve generation
          </button>
        </div>
      )}

      {/* Approved state */}
      {isApproved && (
        <>
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
            <p className="text-sm font-semibold text-primary">
              ✓ Generation approved
            </p>

            <p className="mt-2 text-xs leading-5 text-muted">
              Your creative instructions have been approved.
            </p>
          </div>

          {/* Real AI generation */}
          {availability !== "offline" && platform && promptValid && (
            <LiveGenerationButton
              generationPrompt={generationPrompt}
              selectedFile={selectedFile}
              platform={platform}
              ratio={ratio}
              references={references}
              availability={availability}
              approved={isApproved}
            />
          )}

          {availability === "offline" && (
            <>
              {/* Mock mode disclosure */}
              <div className="rounded-xl border border-warning/20 bg-warning/10 p-3">
                <p className="text-xs leading-5 text-warning">
                  The optional mock preview runs locally and uses no generation
                  credits.
                </p>
              </div>

              {/* Loading state */}
              {isGenerating && isMockProcessing && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-xl border border-primary/20 bg-primary/5 p-4"
                >
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent"
                    />

                    <p className="text-sm font-medium text-primary">
                      {progressMessage || "Preparing preview..."}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCancelGeneration}
                    className="mt-4 text-sm font-medium text-red-600 hover:underline"
                  >
                    Cancel generation
                  </button>
                </div>
              )}

              {/* Success state */}
              {status === "completed" && !error && (
                <div
                  role="status"
                  className="rounded-xl border border-primary/20 bg-primary/5 p-4"
                >
                  <p className="text-sm font-semibold text-primary">
                    ✓ Mock preview ready
                  </p>

                  <p className="mt-2 text-xs leading-5 text-muted">
                    Save your project to keep the generated preview on this
                    browser.
                  </p>
                </div>
              )}

              {/* Error state */}
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-4"
                >
                  <p className="text-sm font-medium text-red-700">
                    Generation failed
                  </p>

                  <p className="mt-2 text-xs leading-5 text-red-600">{error}</p>
                </div>
              )}
            </>
          )}
          {/* Generate and retry controls */}
          {!isGenerating && (
            <>
              {availability === "offline" && (
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={!promptValid}
                  className="h-12 w-full rounded-xl bg-primary px-5 text-sm font-semibold text-[#07120f] transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {error
                    ? "Try again"
                    : generatedMedia.length > 0
                      ? "New mock preview"
                      : "Try mock preview"}
                </button>
              )}

              <button
                type="button"
                onClick={handleCancelApproval}
                disabled={isGenerating}
                className="h-12 w-full rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-foreground transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel approval
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}
