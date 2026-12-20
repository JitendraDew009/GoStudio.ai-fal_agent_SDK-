"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { usePreview } from "@/context/PreviewContext";

import type { GeneratedMedia } from "@/types/generation";

type GenerationApprovalProps = {
  generationPrompt: string;
  selectedFile: File;
};

// Create a local mock advertisement
async function createMockPreview(
  file: File
): Promise<Blob> {
  const bitmap = await createImageBitmap(file);

  try {
    const canvas = document.createElement("canvas");

    canvas.width = 1080;
    canvas.height = 1080;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Canvas is unavailable.");
    }

    // Background gradient
    const gradient = context.createLinearGradient(
      0,
      0,
      1080,
      1080
    );

    gradient.addColorStop(0, "#f4ede0");
    gradient.addColorStop(1, "#dcebe3");

    context.fillStyle = gradient;

    context.fillRect(0, 0, 1080, 1080);

    // Preserve image aspect ratio
    const maxWidth = 880;
    const maxHeight = 840;

    const scale = Math.min(
      maxWidth / bitmap.width,
      maxHeight / bitmap.height
    );

    const width = bitmap.width * scale;
    const height = bitmap.height * scale;

    const x = (1080 - width) / 2;
    const y = (1080 - height) / 2;

    // Product shadow
    context.save();

    context.shadowColor = "rgba(0, 0, 0, 0.18)";
    context.shadowBlur = 35;
    context.shadowOffsetY = 16;

    context.drawImage(
      bitmap,
      x,
      y,
      width,
      height
    );

    context.restore();

    // Mock preview label
    context.fillStyle = "#246b50";
    context.font = "500 22px Arial";
    context.textAlign = "center";

    context.fillText(
      "PRODUCT STUDIO · MOCK PREVIEW",
      540,
      1020
    );

    // Convert canvas into persistent Blob
    const blob = await new Promise<Blob>(
      (resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) {
            resolve(result);
          } else {
            reject(
              new Error("Unable to create preview.")
            );
          }
        }, "image/png");
      }
    );

    return blob;
  } finally {
    bitmap.close();
  }
}

export default function GenerationApproval({
  generationPrompt,
  selectedFile,
}: GenerationApprovalProps) {
  const {
    status,
    generatedMedia,
    startGeneration,
    completeGeneration,
    failGeneration,
    resetGeneration,
  } = usePreview();

  const [approvedPrompt, setApprovedPrompt] =
    useState<string | null>(null);

  const [error, setError] = useState("");

  const timerRef = useRef<
    ReturnType<typeof setTimeout> | null
  >(null);

  const requestRef = useRef(0);

  const pendingRef = useRef(false);

  const isApproved =
    approvedPrompt === generationPrompt;

  const isGenerating = status === "generating";

  // Cancel pending work when component unmounts
  useEffect(() => {
    return () => {
      requestRef.current += 1;

      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }

      if (pendingRef.current) {
        resetGeneration();
      }
    };
  }, [resetGeneration]);

  // Approve generation
  function handleApprove() {
    if (!generationPrompt.trim()) return;

    setApprovedPrompt(generationPrompt);
    setError("");
  }

  // Cancel current generation
  function handleCancelApproval() {
    requestRef.current += 1;

    pendingRef.current = false;

    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    setApprovedPrompt(null);
    setError("");

    resetGeneration();
  }

  // Generate a local mock image
  function handleGenerate() {
    if (
      !isApproved ||
      isGenerating ||
      pendingRef.current
    ) {
      return;
    }

    const requestId = ++requestRef.current;

    pendingRef.current = true;

    setError("");
    startGeneration();

    timerRef.current = setTimeout(async () => {
      try {
        const blob = await createMockPreview(
          selectedFile
        );

        // Ignore cancelled requests
        if (requestId !== requestRef.current) {
          return;
        }

        // Prepare generated media metadata
        const media: GeneratedMedia = {
          id: crypto.randomUUID(),

          type: "image",

          provider: "mock",

          blob,

          prompt: generationPrompt,

          fileName: "product-studio-mock-preview.png",

          mimeType: blob.type,

          createdAt: new Date().toISOString(),
        };

        // Temporary browser preview URL
        const imageUrl = URL.createObjectURL(blob);

        completeGeneration(media, imageUrl);
      } catch {
        if (requestId !== requestRef.current) {
          return;
        }

        failGeneration();

        setError(
          "Unable to create preview. Please try again."
        );
      } finally {
        if (requestId === requestRef.current) {
          pendingRef.current = false;
          timerRef.current = null;
        }
      }
    }, 2500);
  }

  return (
    <div className="mt-5 border-t border-border pt-5">

      {/* Existing media information */}
      {generatedMedia.length > 0 && (
        <div className="mb-4 rounded-xl border border-border bg-background p-4">
          <p className="text-sm font-medium text-primary">
            Generation history
          </p>

          <p className="mt-1 text-xs text-muted">
            {generatedMedia.length}{" "}
            {generatedMedia.length === 1
              ? "preview"
              : "previews"}{" "}
            in this project.
          </p>
        </div>
      )}

      {/* Approval required */}
      {!isApproved && (
        <>
          <h4 className="text-sm font-semibold">
            Ready to create your advertisement?
          </h4>

          <p className="mt-2 text-xs leading-5 text-muted">
            Review your creative instructions before
            approving generation.
          </p>

          <button
            type="button"
            onClick={handleApprove}
            disabled={!generationPrompt.trim()}
            className="mt-4 w-full rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
          >
            Approve generation →
          </button>
        </>
      )}

      {/* Approved state */}
      {isApproved && (
        <div className="space-y-4">
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
            <p className="text-sm font-semibold text-primary">
              ✓ Generation approved
            </p>

            <p className="mt-2 text-xs leading-5 text-muted">
              Your creative instructions have been
              approved.
            </p>
          </div>

          {/* Mock indicator */}
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs font-medium text-amber-800">
              Mock mode · Local preview only
            </p>
          </div>

          {/* Generate button */}
          {status === "idle" && (
            <button
              type="button"
              onClick={handleGenerate}
              className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition hover:opacity-90"
            >
              ✦ Generate advertisement
            </button>
          )}

          {/* Loading state */}
          {isGenerating && (
            <div
              role="status"
              className="rounded-xl border border-border bg-background p-5 text-center"
            >
              <div className="mx-auto h-7 w-7 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />

              <p className="mt-3 text-sm font-medium text-primary">
                Preparing mock preview...
              </p>
            </div>
          )}

          {/* Completed state */}
          {status === "completed" && (
            <div className="space-y-3">
              <div
                role="status"
                className="rounded-xl border border-primary/20 bg-primary/5 p-4"
              >
                <p className="text-sm font-semibold text-primary">
                  ✓ Mock preview ready
                </p>

                <p className="mt-2 text-xs leading-5 text-muted">
                  Save your project to keep the
                  generated preview on this browser.
                </p>
              </div>

              <button
                type="button"
                onClick={handleGenerate}
                className="w-full rounded-xl border border-primary px-5 py-3 text-sm font-medium text-primary transition hover:bg-primary/5"
              >
                ↻ Generate again
              </button>
            </div>
          )}

          {/* Failed state */}
          {status === "failed" && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p
                role="alert"
                className="text-sm text-red-600"
              >
                {error}
              </p>

              <button
                type="button"
                onClick={handleGenerate}
                className="mt-3 text-sm font-medium text-red-700 hover:underline"
              >
                Try again
              </button>
            </div>
          )}

          {/* Cancel approval */}
          <button
            type="button"
            onClick={handleCancelApproval}
            className="text-sm font-medium text-muted transition hover:text-red-600"
          >
            {isGenerating
              ? "Cancel generation"
              : "Cancel approval"}
          </button>
        </div>
      )}
    </div>
  );
}