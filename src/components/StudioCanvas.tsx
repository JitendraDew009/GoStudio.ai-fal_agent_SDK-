"use client";

import Image from "next/image";

import {
  useState,
  type ChangeEvent,
} from "react";

import { usePreview } from "@/context/PreviewContext";

type StudioCanvasProps = {
  previewUrl: string;
  fileName: string;
  onFileChange: (
    event: ChangeEvent<HTMLInputElement>
  ) => void;
  onRemove: () => void;
};

type CanvasView =
  | "original"
  | "generated"
  | "compare";

const views: {
  id: CanvasView;
  label: string;
}[] = [
  {
    id: "original",
    label: "Original",
  },
  {
    id: "generated",
    label: "Generated",
  },
  {
    id: "compare",
    label: "Compare",
  },
];

function ImagePreview({
  src,
  label,
}: {
  src: string;
  label: string;
}) {
  return (
    <div className="relative min-h-64 min-w-0 flex-1 overflow-hidden rounded-2xl border border-border bg-surface">
      <Image
        src={src}
        alt={label}
        fill
        unoptimized
        className="object-contain p-6 pt-12"
      />

      <span className="absolute top-4 left-4 rounded-lg border border-border bg-white/90 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
        {label}
      </span>
    </div>
  );
}

export default function StudioCanvas({
  previewUrl,
  fileName,
  onFileChange,
  onRemove,
}: StudioCanvasProps) {
  const { generatedUrl, status } = usePreview();

  const [view, setView] =
    useState<CanvasView>("generated");

  const hasGeneratedImage =
    status === "completed" && Boolean(generatedUrl);

  const activeView: CanvasView =
    hasGeneratedImage ? view : "original";

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-5 p-5 sm:p-6 lg:p-8">

      {/* Canvas header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Creative canvas
          </p>

          <p className="mt-1 text-xs text-muted">
            {status === "generating"
              ? "Preparing preview..."
              : status === "completed"
                ? "Mock preview available"
                : status === "failed"
                  ? "Preview failed"
                  : "Original product photo"}
          </p>
        </div>

        {/* Download action */}
        {hasGeneratedImage && generatedUrl && (
          <a
            href={generatedUrl}
            download="product-studio-mock-preview.png"
            className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
          >
            ↓ Download
          </a>
        )}
      </div>

      {/* Canvas view controls */}
      <div className="flex w-fit max-w-full items-center gap-1 rounded-xl border border-border bg-surface p-1">
        {views.map((item) => {
          const disabled =
            item.id !== "original" &&
            !hasGeneratedImage;

          return (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              aria-pressed={activeView === item.id}
              onClick={() => setView(item.id)}
              className={`rounded-lg px-3 py-2 text-xs font-medium transition sm:px-5 sm:text-sm ${
                activeView === item.id
                  ? "bg-primary text-white"
                  : "text-muted hover:bg-background"
              } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Main creative canvas */}
      <div className="flex min-h-80 flex-1 flex-col">

        {/* Generation loading */}
        {status === "generating" ? (
          <div className="flex min-h-80 flex-1 flex-col items-center justify-center rounded-2xl border border-border bg-surface p-8 text-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />

            <h3 className="mt-6 text-lg font-semibold">
              Preparing your preview
            </h3>

            <p className="mt-2 text-sm text-muted">
              Simulating the generation workflow...
            </p>
          </div>

        ) : activeView === "compare" &&
          generatedUrl ? (

          /* Side-by-side comparison */
          <div className="grid min-h-80 flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
            <ImagePreview
              src={previewUrl}
              label="Original"
            />

            <ImagePreview
              src={generatedUrl}
              label="Mock preview"
            />
          </div>

        ) : activeView === "generated" &&
          generatedUrl ? (

          /* Generated preview */
          <ImagePreview
            src={generatedUrl}
            label="Mock preview"
          />

        ) : (

          /* Original image */
          <ImagePreview
            src={previewUrl}
            label="Original product"
          />
        )}
      </div>

      {/* Mock preview notice */}
      {hasGeneratedImage && (
        <p className="text-center text-xs text-muted">
          Mock preview created locally using your
          original photo. AI generation is disabled.
        </p>
      )}

      {/* Product controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p
          title={fileName}
          className="min-w-0 max-w-full truncate text-sm text-muted"
        >
          {fileName}
        </p>

        <div className="flex items-center gap-3">
          <label className="cursor-pointer rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium transition hover:bg-background focus-within:ring-2 focus-within:ring-primary">
            Change photo

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onFileChange}
              className="sr-only"
            />
          </label>

          <button
            type="button"
            onClick={onRemove}
            className="rounded-lg px-4 py-2 text-sm text-muted transition hover:bg-red-50 hover:text-red-600"
          >
            Remove
          </button>
        </div>
      </div>
    </section>
  );
}