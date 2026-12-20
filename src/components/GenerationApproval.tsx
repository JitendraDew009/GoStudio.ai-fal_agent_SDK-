"use client";

import Image from "next/image";

import { useEffect, useRef, useState } from "react";

type GenerationApprovalProps = {
  generationPrompt: string;
  selectedFile: File;
};

type PreviewStatus =
  | "idle"
  | "generating"
  | "completed"
  | "failed";

export default function GenerationApproval({
  generationPrompt,
  selectedFile,
}: GenerationApprovalProps) {
  const [approvedPrompt, setApprovedPrompt] =
    useState<string | null>(null);

  const [status, setStatus] =
    useState<PreviewStatus>("idle");

  const [previewUrl, setPreviewUrl] =
    useState<string | null>(null);

  const [error, setError] = useState("");

  const timerRef = useRef<
    ReturnType<typeof setTimeout> | null
  >(null);

  const isApproved =
    approvedPrompt === generationPrompt;

  const isGenerating = status === "generating";

  // Clean up pending generation
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  // Release image preview memory
  useEffect(() => {
    if (!previewUrl) return;

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Approve creative instructions
  function handleApprove() {
    if (!generationPrompt.trim()) return;

    setApprovedPrompt(generationPrompt);
    setError("");
  }

  // Reset approval
  function handleCancelApproval() {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    setApprovedPrompt(null);
    setStatus("idle");
    setPreviewUrl(null);
    setError("");
  }

  // Simulate generation locally
  function handleGenerate() {
    if (!isApproved || isGenerating) return;

    setStatus("generating");
    setError("");
    setPreviewUrl(null);

    timerRef.current = setTimeout(() => {
      try {
        const imageUrl =
          URL.createObjectURL(selectedFile);

        setPreviewUrl(imageUrl);
        setStatus("completed");
      } catch {
        setStatus("failed");

        setError(
          "Unable to prepare preview. Please try again."
        );
      } finally {
        timerRef.current = null;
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
              Your creative instructions have been approved.
            </p>
          </div>

          {/* Mock mode indicator */}
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs font-medium text-amber-800">
              Mock mode · No AI generation or API charges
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

          {/* Generation loading */}
          {isGenerating && (
            <div
              role="status"
              className="rounded-xl border border-border bg-background p-6 text-center"
            >
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />

              <p className="mt-4 text-sm font-medium text-primary">
                Preparing mock preview...
              </p>

              <p className="mt-2 text-xs text-muted">
                Simulating the generation workflow.
              </p>
            </div>
          )}

          {/* Completed state */}
          {status === "completed" && previewUrl && (
            <div className="space-y-4">

              <p
                role="status"
                className="text-sm font-semibold text-primary"
              >
                ✓ Mock preview ready
              </p>

              <div className="relative h-56 w-full overflow-hidden rounded-xl border border-border bg-background">
                <Image
                  src={previewUrl}
                  alt="Original product used for mock preview"
                  fill
                  unoptimized
                  className="object-contain p-3"
                  onError={() => {
                    setStatus("failed");
                    setError("Unable to display preview.");
                  }}
                />
              </div>

              <p className="text-xs leading-5 text-muted">
                This preview uses your original image.
                AI generation is currently disabled.
              </p>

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

          {/* Cancel approval or generation */}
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