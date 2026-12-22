"use client";

import Image from "next/image";

import { useRef, useState, type ChangeEvent } from "react";

import { usePreview } from "@/context/PreviewContext";

import type { GeneratedMedia } from "@/types/generation";

import GenerationGallery from "./GenerationGallery";
import Icon from "./ui/Icon";
import ComparisonSlider from "./studio/ComparisonSlider";

type StudioCanvasProps = {
  previewUrl: string;
  fileName: string;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
};

type CanvasView = "original" | "generated" | "compare";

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

// Reusable image preview
function ImagePreview({
  src,
  label,
  zoom = 1,
}: {
  src: string;
  label: string;
  zoom?: number;
}) {
  return (
    <div className="studio-canvas-grid relative min-h-64 min-w-0 flex-1 overflow-hidden rounded-[20px] border border-border">
      <div
        className="absolute inset-0 transition-transform duration-200"
        style={{ transform: `scale(${zoom})` }}
      >
        <Image
          src={src}
          alt={label}
          fill
          unoptimized
          className="object-contain"
        />
      </div>

      <span className="absolute top-4 left-4 rounded-lg border border-border bg-surface/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
        {label}
      </span>
    </div>
  );
}

// Reset version selection when a new image is generated
export default function StudioCanvas(props: StudioCanvasProps) {
  const { generatedMedia } = usePreview();

  const latestImage = [...generatedMedia]
    .reverse()
    .find(
      (item) =>
        item.type === "image" &&
        item.blob instanceof Blob &&
        item.blob.size > 0,
    );

  return <CanvasContent key={latestImage?.id ?? "original"} {...props} />;
}

function CanvasContent({
  previewUrl,
  fileName,
  onFileChange,
  onRemove,
}: StudioCanvasProps) {
  const {
    generatedUrl,
    generatedMedia,
    selectedMediaId,
    selectGeneratedMedia,
    status,
  } = usePreview();

  const [view, setView] = useState<CanvasView>("generated");

  const [slider, setSlider] = useState(false);
  const [zoom, setZoom] = useState(1);
  const canvasRef = useRef<HTMLElement>(null);

  // Get locally available images
  const images = generatedMedia.filter(
    (item) =>
      item.type === "image" && item.blob instanceof Blob && item.blob.size > 0,
  );

  function handleVersionSelect(media: GeneratedMedia) {
    if (!media.blob || status === "generating") return;
    selectGeneratedMedia(media, URL.createObjectURL(media.blob));
    if (view !== "compare") setView("generated");
  }

  const currentImageUrl = generatedUrl;
  const selectedId = selectedMediaId;
  const versionNumber = images.findIndex((item) => item.id === selectedId) + 1;

  const hasGeneratedImage = Boolean(currentImageUrl) && status !== "generating";

  const activeView: CanvasView = hasGeneratedImage ? view : "original";

  const selectedMedia = images.find((item) => item.id === selectedId);

  const isMock = selectedMedia?.provider === "mock";

  const imageLabel = isMock
    ? `Mock preview · V${versionNumber}`
    : `Generated · V${versionNumber}`;

  async function toggleFullscreen() {
    if (!canvasRef.current) return;

    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await canvasRef.current.requestFullscreen();
    }
  }

  return (
    <section
      ref={canvasRef}
      className="canvas flex min-w-0 flex-1 flex-col gap-4 bg-background p-4 sm:p-5 lg:p-6"
    >
      {/* View controls */}
      <div className="view-tabs flex w-fit max-w-full items-center gap-1 rounded-xl border border-border bg-surface p-1">
        {views.map((item) => {
          const disabled = item.id !== "original" && !hasGeneratedImage;

          return (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              aria-pressed={activeView === item.id}
              onClick={() => setView(item.id)}
              className={`rounded-lg px-3 py-2 text-xs font-medium transition sm:px-5 sm:text-sm ${
                activeView === item.id
                  ? "bg-primary text-[#07120f]"
                  : "text-muted hover:bg-background"
              } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="canvas-actions flex items-center gap-2">
        {activeView === "compare" && (
          <button
            className="rounded-xl border border-border px-3 py-2 text-sm"
            onClick={() => setSlider(!slider)}
          >
            {slider ? "Side by side" : "Slider"}
          </button>
        )}
        <button
          type="button"
          className="rounded-xl border border-border p-2"
          onClick={() => void toggleFullscreen()}
          aria-label="Toggle fullscreen canvas"
        >
          <Icon name="fullscreen" />
        </button>
        {hasGeneratedImage && currentImageUrl && (
          <a
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-semibold text-[#07120f]"
            download={
              "product-studio-" +
              (isMock ? "mock-" : "") +
              "v" +
              versionNumber +
              "." +
              (selectedMedia?.blob?.type.split("/")[1] || "png")
            }
            href={currentImageUrl}
          >
            <Icon name="download" />
            Download V{versionNumber}
          </a>
        )}
      </div>
      {/* Main canvas */}
      <div className="canvas-stage flex min-h-0 flex-1 flex-col">
        {/* Loading */}
        {status === "generating" ? (
          <div
            role="status"
            className="relative isolate flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden rounded-2xl border border-border bg-black p-8 text-center text-white"
          >
            <Image
              alt=""
              fill
              unoptimized
              src={previewUrl}
              className="-z-10 object-contain opacity-30"
            />
            <div className="h-24 w-24 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />

            <h3 className="mt-6 text-lg font-semibold">Creating your ad</h3>

            <p className="mt-2 text-sm text-white">
              AI generation or mock preview is in progress.
            </p>
          </div>
        ) : activeView === "compare" && currentImageUrl ? (
          /* Comparison view */
          <>
            {slider ? (
              <div className="flex min-h-0 flex-1">
                <ComparisonSlider
                  originalUrl={previewUrl}
                  generatedUrl={currentImageUrl}
                  generatedLabel={imageLabel}
                />
              </div>
            ) : (
              <div className="grid min-h-0 flex-1 grid-cols-2 gap-2">
                <ImagePreview src={previewUrl} label="Original" zoom={zoom} />

                <ImagePreview
                  src={currentImageUrl}
                  label={imageLabel}
                  zoom={zoom}
                />
              </div>
            )}
          </>
        ) : activeView === "generated" && currentImageUrl ? (
          /* Generated image view */
          <ImagePreview src={currentImageUrl} label={imageLabel} zoom={zoom} />
        ) : (
          /* Original image view */
          <ImagePreview src={previewUrl} label="Original product" zoom={zoom} />
        )}
      </div>

      {/* Floating canvas controls */}
      {status !== "generating" && !(slider && activeView === "compare") && (
        <div className="zoom-controls mx-auto flex w-fit items-center gap-1 rounded-2xl border border-border bg-surface p-1 shadow-xl shadow-black/10">
          <button
            type="button"
            onClick={() => setZoom((current) => Math.max(0.75, current - 0.25))}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-muted transition hover:bg-surface-hover hover:text-foreground"
            aria-label="Zoom out"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="h-10 min-w-16 rounded-xl px-2 text-xs font-semibold text-muted transition hover:bg-surface-hover hover:text-foreground"
            aria-label="Fit image"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((current) => Math.min(2, current + 0.25))}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-muted transition hover:bg-surface-hover hover:text-foreground"
            aria-label="Zoom in"
          >
            +
          </button>
        </div>
      )}

      {/* Mock preview notice */}
      {hasGeneratedImage && isMock && (
        <p className="text-center text-xs text-muted">
          Mock preview created locally using your original photo. AI generation
          is disabled.
        </p>
      )}

      {/* Generation history gallery */}
      {images.length > 0 && status !== "generating" && (
        <GenerationGallery
          media={images}
          selectedId={selectedId}
          onSelect={handleVersionSelect}
        />
      )}

      {/* Product controls */}
      <div className="canvas-files flex flex-wrap items-center justify-between gap-4">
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
