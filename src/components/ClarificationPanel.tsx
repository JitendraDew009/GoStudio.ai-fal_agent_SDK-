"use client";
import { postStudioForm } from "@/lib/studioRequest";
import { addPhotos } from "@/components/studio/prepareReference";
import { isPlatform, ratioFor } from "@/lib/campaign";
import { usePreview } from "@/context/PreviewContext";
import Image from "next/image";
import { resolveBrief } from "@/lib/resolveBrief";
import SaveProjectButton from "./SaveProjectButton";

import type { GenerationState } from "@/types/generation";
import type { ConversationMessage } from "@/types/conversation";
import { useReducer, useCallback, useState } from "react";
import GenerationApproval from "./GenerationApproval";
import {
  buildDraftGenerationPrompt,
  extractRefinements,
  removeInstructionRefinement,
} from "@/lib/promptBuilder";
import { initialCreativeBrief, type CreativeBrief } from "@/types/creative";

import { getNextQuestion, isBriefComplete } from "@/lib/clarification";

import { generationReducer } from "@/lib/generationReducer";

import { initialGenerationState } from "@/types/generation";
import { finalPrompt } from "@/lib/references";

type ClarificationPanelProps = {
  sourceUrl: string;
  sourceLabel: string;
  pendingReferences: boolean;
  prompt: string;
  selectedFile: File;
  messages: ConversationMessage[];
};

export default function ClarificationPanel({
  sourceUrl: previewUrl,
  sourceLabel,
  pendingReferences,
  prompt,
  selectedFile,
  messages,
}: ClarificationPanelProps) {
  // Creative brief state

  const {
    generatedUrl,
    current: { briefState, confirmed, instructionOverrides },
    edit,
    setConfirming,
    confirming,
    status,
    approvalRevision,
  } = usePreview();
  const [editingInstructions, setEditingInstructions] = useState(false);
  const [instructionPromptDraft, setInstructionPromptDraft] = useState("");
  const [refinementDrafts, setRefinementDrafts] = useState<string[]>([]);
  function setBrief(
    value: CreativeBrief | ((prev: CreativeBrief) => CreativeBrief),
  ) {
    edit({
      briefState: typeof value === "function" ? value(brief) : value,
      confirmed: false,
    });
  }
  const brief = resolveBrief(briefState, messages);
  const [transient, dispatch] = useReducer(
    generationReducer,
    initialGenerationState,
  );
  const generation: GenerationState = confirmed
    ? { status: "ready", prompt: "" }
    : transient;
  // Extract follow-up instructions
  const refinements = extractRefinements(messages);
  const displayedRefinements =
    instructionOverrides?.refinements ?? refinements;

  // Combine the original brief with conversation refinements
  const effectiveGenerationPrompt =
    generation.status === "ready" && isBriefComplete(brief)
      ? buildDraftGenerationPrompt(
          brief,
          refinements,
          instructionOverrides,
        )
      : "";

  const question = getNextQuestion(brief);

  const isPreparing = generation.status === "preparing";

  // Handle preference selection
  function handleSelection(option: string) {
    if (!question) return;

    if (question.id === "platform" && isPlatform(option)) {
      setBrief((previous) => ({
        ...previous,
        platform: option,
      }));
    }

    if (
      question.id === "style" &&
      (option === "Premium" || option === "Minimal" || option === "Lifestyle")
    ) {
      setBrief((previous) => ({
        ...previous,
        style: option,
      }));
    }
  }

  // Reset preferences
  function handleEdit() {
    setBrief({
      ...initialCreativeBrief,
      processed: brief.processed,
      prompt,
    });

    edit({ instructionOverrides: null });
    setEditingInstructions(false);
    dispatch({ type: "RESET" });
  }

  function openInstructionEditor() {
    if (pendingReferences || confirming || isPreparing || status === "generating")
      return;
    setInstructionPromptDraft(
      instructionOverrides?.originalPrompt ?? brief.prompt,
    );
    setRefinementDrafts(instructionOverrides?.refinements ?? refinements);
    setEditingInstructions(true);
  }

  function saveInstructionChanges() {
    const originalPrompt = instructionPromptDraft.trim();
    if (
      !originalPrompt ||
      pendingReferences ||
      confirming ||
      isPreparing ||
      status === "generating"
    )
      return;
    const overrides = {
      originalPrompt,
      refinements: refinementDrafts
        .map((instruction) => instruction.trim())
        .filter(Boolean),
    };
    edit({
      instructionOverrides: overrides,
      confirmed: true,
      falConversationId: null,
    });
    setEditingInstructions(false);
  }

  // Prepare generation request
  async function handleConfirm() {
    if (
      !brief.platform ||
      !brief.style ||
      !isBriefComplete(brief) ||
      (generation.status !== "idle" && generation.status !== "failed")
    ) {
      return;
    }

    setConfirming(true);
    dispatch({ type: "PREPARE" });

    try {
      const formData = new FormData();

      formData.append("action", "brief");
      formData.append("message", brief.prompt);
      await addPhotos(formData, "image", selectedFile, references);
      formData.append("platform", brief.platform);
      formData.append("style", brief.style);
      formData.append("ratio", ratioFor(brief.platform, brief.ratio));
      for (const step of refinements) formData.append("refinement", step);

      formData.append("preserveProduct", String(brief.preserveProduct));

      const response = await postStudioForm("/api/chat", formData);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to prepare creative brief.");
      }

      if (
        data.status !== "ready" ||
        typeof data.generationPrompt !== "string" ||
        !data.generationPrompt.trim()
      ) {
        throw new Error("Invalid generation instructions.");
      }

      edit({ confirmed: true });
      dispatch({ type: "RESET" });
    } catch (error) {
      dispatch({
        type: "FAIL",
        error: error instanceof Error ? error.message : "Something went wrong.",
      });
    } finally {
      setConfirming(false);
    }
  }

  const showReview = useCallback(
    (element: HTMLDivElement | null) => {
      if (element && !generatedUrl) element.scrollIntoView({ block: "start" });
    },
    [generatedUrl],
  );
  const request = messages.findLast((item) => item.role === "user");
  const references = request?.references ?? [];
  const length = isBriefComplete(brief)
    ? finalPrompt(
        buildDraftGenerationPrompt(brief, refinements, instructionOverrides),
        references.length,
      ).length
    : 0;
  const tooLong = length > 10000;
  const editorLength =
    isBriefComplete(brief) && instructionPromptDraft.trim()
      ? finalPrompt(
          buildDraftGenerationPrompt(brief, refinements, {
            originalPrompt: instructionPromptDraft,
            refinements: refinementDrafts,
          }),
          references.length,
        ).length
      : 0;
  const editorTooLong = editorLength > 10000;
  const editingDisabled =
    pendingReferences || confirming || isPreparing || status === "generating";
  // Completed preferences
  if (isBriefComplete(brief)) {
    return (
      <>
        <details
          className="brief-panel rounded-2xl border border-border bg-surface p-4"
          open={!generatedUrl}
        >
          <summary className="cursor-pointer font-semibold">
            {generatedUrl ? "Review changes" : "Creative brief"}
          </summary>
          <p className="text-sm font-semibold text-foreground">
            {generation.status === "ready"
              ? "✓ Creative brief confirmed"
              : "Preferences"}
          </p>

          {/* Selected preferences */}
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-muted">Platform</span>

              <span className="font-medium">{brief.platform}</span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-muted">Visual style</span>

              <span className="font-medium">{brief.style}</span>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-muted">Product identity</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setBrief((previous) => ({
                      ...previous,
                      preserveProduct: true,
                    }))
                  }
                  className={`h-10 rounded-xl border text-xs font-medium transition ${
                    brief.preserveProduct
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted hover:border-primary/40"
                  }`}
                >
                  Preserve original
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setBrief((previous) => ({
                      ...previous,
                      preserveProduct: false,
                    }))
                  }
                  className={`h-10 rounded-xl border text-xs font-medium transition ${
                    !brief.preserveProduct
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted hover:border-primary/40"
                  }`}
                >
                  Allow changes
                </button>
              </div>
            </div>
          </div>

          {/* Confirmation and retry button */}
          {(generation.status === "idle" ||
            generation.status === "failed" ||
            generation.status === "preparing") && (
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isPreparing || tooLong || pendingReferences}
              className="mt-5 h-12 w-full rounded-xl bg-primary px-5 text-sm font-semibold text-[#07120f] transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPreparing
                ? "Preparing instructions..."
                : generation.status === "failed"
                  ? "Try again"
                  : "Confirm brief"}
            </button>
          )}

          {tooLong && (
            <p role="alert" className="text-danger">
              Shorten your instructions by {length - 10000} characters before
              approving.
            </p>
          )}
          {generation.status === "ready" && (
            <div
              ref={showReview}
              className="mt-4 rounded-2xl border border-border bg-surface-elevated p-4"
            >
              {previewUrl && (
                <Image
                  src={previewUrl}
                  unoptimized
                  width={360}
                  height={240}
                  className="mb-4 h-48 w-full rounded-xl bg-background object-contain"
                  alt="Product for review"
                />
              )}
              <div role="status" className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-primary" />

                <p className="text-sm font-medium text-primary">
                  Ready for generation
                </p>
              </div>

              <p className="mt-2 text-xs text-muted">
                Source · {sourceLabel} · {brief.platform}{" "}
                {brief.platform && ratioFor(brief.platform, brief.ratio)}
              </p>

              {/* Expandable prompt preview */}
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-medium text-primary">
                  View creative instructions
                </summary>

                <div className="mt-3 max-h-56 overflow-y-auto rounded-lg bg-background p-4">
                  <p className="text-xs leading-6 break-words whitespace-pre-wrap text-foreground">
                    {effectiveGenerationPrompt}
                  </p>
                </div>
              </details>

              {/* Conversation refinements */}
              {displayedRefinements.length > 0 && (
                <div className="mt-4 rounded-2xl border border-border bg-surface p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-semibold text-primary">
                      Creative refinements
                    </h4>

                    <span className="rounded-full bg-primary px-2.5 py-1 text-xs text-white">
                      {displayedRefinements.length}
                    </span>
                  </div>

                  <ol className="mt-3 space-y-3">
                    {displayedRefinements.map((instruction, index) => (
                      <li
                        key={`${index}-${instruction}`}
                        className="flex items-start gap-3 text-sm"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                          {index + 1}
                        </span>

                        <span className="min-w-0 break-words leading-5">
                          {instruction}
                        </span>
                      </li>
                    ))}
                  </ol>

                  <p className="mt-4 text-xs leading-5 text-muted">
                    These instructions are included in your updated creative
                    prompt.
                  </p>
                </div>
              )}
              {references.length > 0 && (
                <p className="mt-3 break-words text-sm">
                  References for this edit —{" "}
                  {references.map((file) => file.name).join(", ")}
                </p>
              )}
              {editingInstructions && (
                <section
                  aria-label="Edit creative instructions"
                  className="mt-4 space-y-4 rounded-2xl border border-border bg-surface p-4"
                >
                  <h4 className="text-sm font-semibold">
                    Review &amp; edit instructions
                  </h4>
                  <label className="block text-sm font-medium">
                    Original creative prompt
                    <textarea
                      required
                      rows={4}
                      value={instructionPromptDraft}
                      onChange={(event) =>
                        setInstructionPromptDraft(event.target.value)
                      }
                      disabled={editingDisabled}
                      className="mt-2 w-full resize-y rounded-xl border border-border bg-background p-3 text-sm leading-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
                    />
                  </label>
                  <div className="space-y-3">
                    <h5 className="text-sm font-medium">
                      Individual refinements
                    </h5>
                    {refinementDrafts.map((instruction, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <label className="sr-only" htmlFor={`refinement-${index}`}>
                          Refinement {index + 1}
                        </label>
                        <textarea
                          id={`refinement-${index}`}
                          rows={2}
                          value={instruction}
                          onChange={(event) =>
                            setRefinementDrafts((previous) =>
                              previous.map((item, itemIndex) =>
                                itemIndex === index
                                  ? event.target.value
                                  : item,
                              ),
                            )
                          }
                          disabled={editingDisabled}
                          className="min-w-0 flex-1 resize-y rounded-xl border border-border bg-background p-3 text-sm leading-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setRefinementDrafts((previous) =>
                              removeInstructionRefinement(previous, index),
                            )
                          }
                          disabled={editingDisabled}
                          className="rounded-lg border border-border px-3 py-2 text-sm font-medium transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    {!refinementDrafts.length && (
                      <p className="text-sm text-muted">No refinements.</p>
                    )}
                  </div>
                  <p className="text-xs leading-5 text-muted">
                    System safety and platform instructions are read-only and
                    remain included automatically.
                  </p>
                  {(!instructionPromptDraft.trim() || editorTooLong) && (
                    <p role="alert" className="text-sm text-danger">
                      {!instructionPromptDraft.trim()
                        ? "Enter an original creative prompt before saving."
                        : `Shorten your combined instructions by ${editorLength - 10000} characters.`}
                    </p>
                  )}
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={saveInstructionChanges}
                      disabled={
                        editingDisabled ||
                        !instructionPromptDraft.trim() ||
                        editorTooLong
                      }
                      className="h-11 flex-1 rounded-xl bg-primary px-4 text-sm font-semibold text-background transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Save changes
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingInstructions(false)}
                      disabled={editingDisabled}
                      className="h-11 flex-1 rounded-xl border border-border bg-surface px-4 text-sm font-semibold transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </div>
                </section>
              )}
              <fieldset
                disabled={pendingReferences}
                className="min-w-0 disabled:opacity-50"
              >
                <GenerationApproval
                  ratio={
                    brief.platform
                      ? ratioFor(brief.platform, brief.ratio)
                      : "1:1"
                  }
                  references={references}
                  generationPrompt={effectiveGenerationPrompt}
                  selectedFile={selectedFile}
                  platform={brief.platform}
                  onEditInstructions={openInstructionEditor}
                  promptValid={!tooLong}
                  instructionsEditingDisabled={editingDisabled}
                  approvalRevision={approvalRevision}
                />
              </fieldset>
            </div>
          )}

          {/* Failed state */}
          {generation.status === "failed" && (
            <div role="alert" className="mt-4 rounded-lg bg-red-50 p-3">
              <p className="text-sm text-red-600">{generation.error}</p>
            </div>
          )}

          {/* Edit preferences */}
          <button
            type="button"
            onClick={handleEdit}
            disabled={isPreparing}
            className="mt-5 text-sm font-medium text-primary hover:underline disabled:opacity-50"
          >
            Edit preferences
          </button>
        </details>
        {generation.status === "ready" && <SaveProjectButton />}
      </>
    );
  }

  if (!question) return null;

  // Interactive clarification questions
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="mb-2 text-xs font-medium text-primary">
        Creative preferences
      </p>

      {brief.platform && (
        <p className="mb-3 text-xs text-muted">Platform: {brief.platform}</p>
      )}

      <p className="text-sm font-medium">{question.question}</p>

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
