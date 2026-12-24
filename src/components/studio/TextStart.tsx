"use client";

import { useState } from "react";
import { usePreview } from "@/context/PreviewContext";
import { useProject } from "@/context/ProjectContext";
import { campaignName, formats, platforms, type Ratio } from "@/lib/campaign";
import { saveConversation } from "@/lib/conversationService";
import { buildGenerationPrompt } from "@/lib/promptBuilder";
import type { VisualStyle } from "@/types/creative";
import type { GeneratedMedia } from "@/types/generation";
import LiveGenerationButton from "../LiveGenerationButton";

const key = "studio-text-draft";
const placements = platforms.flatMap((platform) =>
  (Object.keys(formats[platform]) as Ratio[]).map((ratio) => ({
    platform,
    ratio,
    name: campaignName(platform, ratio),
  })),
);
const styles: VisualStyle[] = ["Premium", "Minimal", "Lifestyle"];

export default function TextStart() {
  const { openProject } = useProject();
  const { status } = usePreview();
  const [draft, setDraft] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null");
      if (
        typeof saved?.text === "string" &&
        styles.includes(saved.style) &&
        placements[saved.index]
      )
        return saved as { text: string; style: VisualStyle; index: number };
    } catch {
      /* Storage may be unavailable. */
    }
    return { text: "", index: 0, style: styles[0] };
  });
  const [review, setReview] = useState(false);
  const [warning, setWarning] = useState("");
  function update(patch: Partial<typeof draft>) {
    const next = { ...draft, ...patch };
    setReview(false);
    setDraft(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setWarning("This browser could not save your draft.");
    }
  }
  const { platform, ratio } = placements[draft.index];
  const prompt = draft.text.trim();
  const brief = {
    prompt,
    platform,
    ratio,
    style: draft.style,
    preserveProduct: true,
    processed: 1,
  };
  const instructions = prompt ? buildGenerationPrompt(brief, [], "create") : "";
  async function startProject(media: GeneratedMedia) {
    if (!media.blob) throw Error("Missing generated image.");
    const createdAt = new Date().toISOString();
    const project = {
      id: crypto.randomUUID(),
      createdAt,
      updatedAt: createdAt,
      title: prompt.slice(0, 60),
      brief,
      generationPrompt: null,
      productImage: new File([media.blob], media.fileName ?? "campaign.png", {
        type: media.blob.type,
      }),
      selectedGenerationId: media.id,
      generatedMedia: [media],
      messages: [
        {
          id: crypto.randomUUID(),
          role: "user" as const,
          content: prompt,
          createdAt,
        },
        {
          id: crypto.randomUUID(),
          role: "assistant" as const,
          content: "Your first image is ready. Describe what to change next.",
          createdAt,
        },
      ],
    };
    media.context = { brief, messageIds: project.messages.map((m) => m.id) };
    await saveConversation(project);
    localStorage.removeItem(key);
    openProject(project);
  }
  return (
    <div className="mx-auto grid w-full max-w-xl gap-3 rounded-3xl border border-border bg-sidebar p-4 text-left shadow-xl">
      <fieldset
        disabled={status === "generating"}
        className="grid min-w-0 gap-3"
      >
        <label className="grid gap-2 font-semibold">
          Describe your image
          <textarea
            className="min-h-28 resize-y rounded-xl border border-border bg-surface p-3 text-base font-normal focus:border-primary"
            placeholder="A cobalt blue perfume bottle on black marble, lit by a narrow beam of sunlight…"
            maxLength={4000}
            value={draft.text}
            onChange={(e) => update({ text: e.target.value })}
          />
        </label>
        <label className="grid gap-2 text-sm font-semibold">
          Campaign size
          <select
            className="w-full rounded-xl border border-border bg-surface p-3"
            value={draft.index}
            onChange={(e) => update({ index: Number(e.target.value) })}
          >
            {placements.map(({ name }, index) => (
              <option key={name} value={index}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-3 gap-2">
          {styles.map((style) => (
            <button
              key={style}
              aria-pressed={draft.style === style}
              className="rounded-xl border border-border py-3 text-sm aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
              onClick={() => update({ style })}
            >
              {style}
            </button>
          ))}
        </div>
        {!review && (
          <button
            disabled={prompt.length < 3}
            onClick={() => setReview(true)}
            className="rounded-xl bg-primary p-3 font-semibold text-[#061614] disabled:opacity-50"
          >
            Review image
          </button>
        )}
      </fieldset>
      {warning && <p role="alert">{warning}</p>}
      {review && (
        <>
          <details className="text-sm">
            <summary className="cursor-pointer">Full instructions</summary>
            <p className="mt-3 whitespace-pre-wrap break-words text-muted">
              {instructions}
            </p>
          </details>
          <LiveGenerationButton
            generationPrompt={instructions}
            selectedFile={null}
            references={[]}
            platform={platform}
            ratio={ratio}
            approved
            onCreated={startProject}
            onReviewAgain={() => setReview(false)}
          />
        </>
      )}
    </div>
  );
}
