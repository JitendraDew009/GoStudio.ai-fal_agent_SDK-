"use client";

import { useState } from "react";

import {
  initialCreativeBrief,
  type CreativeBrief,
} from "@/types/creative";

import {
  getNextQuestion,
  isBriefComplete,
} from "@/lib/clarification";

type ClarificationPanelProps = {
  prompt: string;
  selectedFile: File;
};

export default function ClarificationPanel({
  prompt,
  selectedFile,
}: ClarificationPanelProps) {
  // Creative preferences
  const [brief, setBrief] = useState<CreativeBrief>({
    ...initialCreativeBrief,
    prompt,
  });

  // Request states
  const [isConfirming, setIsConfirming] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");

  // Find next unanswered question
  const question = getNextQuestion(brief);

  // Handle preference selection
  function handleSelection(option: string) {
    if (!question) return;

    if (
      question.id === "platform" &&
      (option === "Instagram" ||
        option === "Website" ||
        option === "Marketplace")
    ) {
      setBrief((previous) => ({
        ...previous,
        platform: option,
      }));
    }

    if (
      question.id === "style" &&
      (option === "Premium" ||
        option === "Minimal" ||
        option === "Lifestyle")
    ) {
      setBrief((previous) => ({
        ...previous,
        style: option,
      }));
    }
  }

  // Reset creative preferences
  function handleEdit() {
    setBrief({
      ...initialCreativeBrief,
      prompt,
    });

    setConfirmation("");
    setError("");
  }

  // Send completed brief to backend
  async function handleConfirm() {
    if (
      !brief.platform ||
      !brief.style ||
      !isBriefComplete(brief) ||
      isConfirming ||
      confirmation
    ) {
      return;
    }

    setIsConfirming(true);
    setError("");

    try {
      const formData = new FormData();

      formData.append("action", "brief");
      formData.append("message", brief.prompt);
      formData.append("image", selectedFile);
      formData.append("platform", brief.platform);
      formData.append("style", brief.style);

      formData.append(
        "preserveProduct",
        String(brief.preserveProduct)
      );

      const response = await fetch("/api/chat", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to confirm brief."
        );
      }

      if (typeof data?.message !== "string" || !data.brief) {
        throw new Error("Invalid response from server.");
      }

      setConfirmation(data.message);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setIsConfirming(false);
    }
  }

  // Completed creative brief
  if (isBriefComplete(brief)) {
    return (
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
        <p className="text-sm font-semibold text-primary">
          {confirmation
            ? "✓ Brief confirmed"
            : "✓ Creative brief ready"}
        </p>

        {/* Selected preferences */}
        <div className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-muted">
              Platform
            </span>

            <span className="font-medium">
              {brief.platform}
            </span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted">
              Visual style
            </span>

            <span className="font-medium">
              {brief.style}
            </span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted">
              Preserve product
            </span>

            <span className="font-medium">
              {brief.preserveProduct ? "Yes" : "No"}
            </span>
          </div>
        </div>

        {/* Confirmation button */}
        {!confirmation && (
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isConfirming}
            className="mt-6 w-full rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isConfirming
              ? "Confirming..."
              : "Confirm brief"}
          </button>
        )}

        {/* Backend confirmation */}
        {confirmation && (
          <div
            role="status"
            className="mt-5 rounded-xl border border-primary/20 bg-surface p-4"
          >
            <p className="text-sm text-primary">
              {confirmation}
            </p>

            <p className="mt-2 text-xs text-muted">
              Mock response · No image generated yet.
            </p>
          </div>
        )}

        {/* Error handling */}
        {error && (
          <p
            role="alert"
            className="mt-4 text-sm text-red-600"
          >
            {error}
          </p>
        )}

        {/* Edit preferences */}
        <button
          type="button"
          onClick={handleEdit}
          disabled={isConfirming}
          className="mt-5 text-sm font-medium text-primary hover:underline disabled:opacity-50"
        >
          Edit preferences
        </button>
      </div>
    );
  }

  if (!question) return null;

  // Interactive clarification question
  return (
    <div className="rounded-2xl border border-border bg-background p-5">
      <p className="mb-2 text-xs font-medium text-primary">
        Creative preferences
      </p>

      {brief.platform && (
        <p className="mb-3 text-xs text-muted">
          Platform: {brief.platform}
        </p>
      )}

      <p className="text-sm font-medium">
        {question.question}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {question.options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => handleSelection(option)}
            className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium transition hover:border-primary hover:text-primary"
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}