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
};

export default function ClarificationPanel({
  prompt,
}: ClarificationPanelProps) {
  const [brief, setBrief] = useState<CreativeBrief>({
    ...initialCreativeBrief,
    prompt,
  });

  const question = getNextQuestion(brief);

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

  // Completed brief
  if (isBriefComplete(brief)) {
    return (
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
        <p className="text-sm font-semibold text-primary">
          ✓ Creative brief ready
        </p>

        <div className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-muted">Platform</span>

            <span className="font-medium">
              {brief.platform}
            </span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted">Visual style</span>

            <span className="font-medium">
              {brief.style}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setBrief({
              ...initialCreativeBrief,
              prompt,
            })
          }
          className="mt-5 text-sm font-medium text-primary hover:underline"
        >
          Edit preferences
        </button>
      </div>
    );
  }

  if (!question) return null;

  // Interactive question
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