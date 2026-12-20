"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { usePreview } from "@/context/PreviewContext";

type GenerationApprovalProps = {
  generationPrompt: string;
  selectedFile: File;
};

// Prepare a local mock advertisement
async function createMockPreview(
  file: File
): Promise<string> {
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

    // Image shadow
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

    return URL.createObjectURL(blob);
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

  const previewRef = useRef<string | null>(null);

  const requestRef = useRef(0);

  const isApproved =
    approvedPrompt === generationPrompt;

  const isGenerating = status === "generating";

  // Clean up when preferences or product change
  useEffect(() => {
    return () => {
      requestRef.current += 1;

      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }

      if (previewRef.current) {
        URL.revokeObjectURL(previewRef.current);
      }

      resetGeneration();
    };
  }, [resetGeneration]);

  function handleApprove() {
    if (!generationPrompt.trim()) return;

    setApprovedPrompt(generationPrompt);
    setError("");
  }

  function handleCancelApproval() {
    requestRef.current += 1;

    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = null;
    }

    setApprovedPrompt(null);
    setError("");

    resetGeneration();
  }

  function handleGenerate() {
    if (!isApproved || isGenerating) return;

    const requestId = ++requestRef.current;

    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = null;
    }

    setError("");
    startGeneration();

    timerRef.current = setTimeout(async () => {
      try {
        const url = await createMockPreview(
          selectedFile
        );

        // Ignore cancelled or outdated requests
        if (requestId !== requestRef.current) {
          URL.revokeObjectURL(url);
          return;
        }

        previewRef.current = url;

        completeGeneration(url);
      } catch {
        if (requestId !== requestRef.current) {
          return;
        }

        failGeneration();

        setError(
          "Unable to create preview. Please try again."
        );
      }
    }, 2500);
  }

  return (
    <div className="mt-5 border-t border-border pt-5">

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

          {/* Mock mode */}
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs font-medium text-amber-800">
              Mock mode · Local preview only
            </p>
          </div>

          {/* Generate */}
          {status === "idle" && (
            <button
              type="button"
              onClick={handleGenerate}
              className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition hover:opacity-90"
            >
              ✦ Generate advertisement
            </button>
          )}

          {/* Loading */}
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

          {/* Completed */}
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
                  View, compare or download your
                  preview from the creative canvas.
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

          {/* Failed */}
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

          {/* Cancel */}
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