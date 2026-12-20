"use client";

import { useState } from "react";

type GenerationApprovalProps = {
  generationPrompt: string;
};

export default function GenerationApproval({
  generationPrompt,
}: GenerationApprovalProps) {
  const [approvedPrompt, setApprovedPrompt] =
    useState<string | null>(null);

  const isApproved =
    approvedPrompt === generationPrompt;

  function handleApprove() {
    if (!generationPrompt.trim()) return;

    setApprovedPrompt(generationPrompt);
  }

  function handleCancelApproval() {
    setApprovedPrompt(null);
  }

  return (
    <div className="mt-5 border-t border-border pt-5">
      {!isApproved ? (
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
            className="mt-4 w-full rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Approve generation →
          </button>
        </>
      ) : (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
          <p
            role="status"
            className="text-sm font-semibold text-primary"
          >
            ✓ Generation approved
          </p>

          <p className="mt-2 text-xs leading-5 text-muted">
            Your creative instructions have been approved.
            No image has been generated yet.
          </p>

          <button
            type="button"
            onClick={handleCancelApproval}
            className="mt-3 text-sm font-medium text-primary hover:underline"
          >
            Cancel approval
          </button>
        </div>
      )}
    </div>
  );
}