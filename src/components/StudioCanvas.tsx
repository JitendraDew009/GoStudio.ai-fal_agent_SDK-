"use client";

import Image from "next/image";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";

import { usePreview } from "@/context/PreviewContext";

import type { GeneratedMedia } from "@/types/generation";

import GenerationGallery from "./GenerationGallery";
import Icon from "./ui/Icon";
import ComparisonSlider from "./studio/ComparisonSlider";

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

type SelectedVersion = {
  id: string;
  url: string;
};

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
          className="object-contain p-5 pt-12"
        />
      </div>

      <span className="absolute top-4 left-4 rounded-lg border border-border bg-surface/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
        {label}
      </span>
    </div>
  );
}

// Reset version selection when a new image is generated
export default function StudioCanvas(
  props: StudioCanvasProps
) {
  const { generatedMedia } = usePreview();

  const latestImage = [...generatedMedia]
    .reverse()
    .find(
      (item) =>
        item.type === "image" &&
        item.blob instanceof Blob &&
        item.blob.size > 0
    );

  return (
    <CanvasContent
      key={latestImage?.id ?? "original"}
      {...props}
    />
  );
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
    selectGeneratedMedia,
    status,
  } = usePreview();

  const [view, setView] =
    useState<CanvasView>("generated");

  const [selectedVersion, setSelectedVersion] =
    useState<SelectedVersion | null>(null);
  const [zoom, setZoom] =
    useState(1);
  const canvasRef =
    useRef<HTMLElement>(null);

  // Get locally available images
  const images = generatedMedia.filter(
    (item) =>
      item.type === "image" &&
      item.blob instanceof Blob &&
      item.blob.size > 0
  );

  const latestImage = images[images.length - 1];

  // Release selected version URL
  useEffect(() => {
    const url = selectedVersion?.url;

    if (!url) return;

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [selectedVersion]);

  // Select a previous generated image
  function handleVersionSelect(
    media: GeneratedMedia
  ) {
    if (!media.blob || status === "generating") {
      return;
    }

    if (
      media.id === latestImage?.id &&
      generatedUrl
    ) {
      setSelectedVersion(null);
      selectGeneratedMedia(media, generatedUrl);
    } else {
      const url = URL.createObjectURL(media.blob);

      setSelectedVersion({
        id: media.id,
        url,
      });

      selectGeneratedMedia(media, url);
    }

    // Keep comparison open when switching versions
    if (view !== "compare") {
      setView("generated");
    }
  }

  const currentImageUrl =
    selectedVersion?.url ?? generatedUrl;

  const selectedId =
    selectedVersion?.id ??
    (generatedUrl ? latestImage?.id : null) ??
    null;

  const versionNumber =
    images.findIndex(
      (item) => item.id === selectedId
    ) + 1;

  const hasGeneratedImage =
    Boolean(currentImageUrl) &&
    status !== "generating";

  const activeView: CanvasView =
    hasGeneratedImage ? view : "original";

  const selectedMedia = images.find(
    (item) => item.id === selectedId
  );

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
      className="flex min-w-0 flex-1 flex-col gap-4 bg-background p-4 sm:p-5 lg:p-6"
    >

      {/* Canvas header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Creative canvas
          </p>

          <p className="mt-1 text-xs text-muted">
            {status === "generating"
              ? "Preparing preview..."
              : hasGeneratedImage
                ? `Version ${versionNumber} of ${images.length}`
                : status === "failed"
                  ? "Preview failed"
                  : "Original product photo"}
          </p>
        </div>

        {/* Download selected image */}
        <div className="flex items-center gap-2">
          {hasGeneratedImage && (
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-muted transition hover:border-primary/40 hover:text-foreground"
              aria-label="Enter fullscreen canvas"
            >
              <Icon name="fullscreen" size={17} />
            </button>
          )}
          {hasGeneratedImage && currentImageUrl && (
            <a
              href={currentImageUrl}
              download={`product-studio-${
                isMock ? "mock-" : ""
              }v${versionNumber}.png`}
              className="flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-[#07120f] transition hover:bg-primary-hover"
            >
              <Icon name="download" size={17} />
              Download V{versionNumber}
            </a>
          )}
        </div>
      </div>

      {/* View controls */}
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
                  ? "bg-primary text-[#07120f]"
                  : "text-muted hover:bg-background"
              } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Main canvas */}
      <div className="flex min-h-80 flex-1 flex-col">

        {/* Loading */}
        {status === "generating" ? (
          <div
            role="status"
            className="flex min-h-80 flex-1 flex-col items-center justify-center rounded-2xl border border-border bg-surface p-8 text-center"
          >
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />

            <h3 className="mt-6 text-lg font-semibold">
              Preparing your preview
            </h3>

            <p className="mt-2 text-sm text-muted">
              AI generation or mock preview is in progress.
            </p>
          </div>

        ) : activeView === "compare" &&
          currentImageUrl ? (

          /* Comparison view */
          <>
            <div className="hidden min-h-[440px] flex-1 md:flex">
              <ComparisonSlider
                originalUrl={previewUrl}
                generatedUrl={currentImageUrl}
                generatedLabel={imageLabel}
              />
            </div>
            <div className="grid min-h-80 flex-1 grid-cols-1 gap-4 md:hidden">
              <ImagePreview
                src={previewUrl}
                label="Original"
                zoom={zoom}
              />

              <ImagePreview
                src={currentImageUrl}
                label={imageLabel}
                zoom={zoom}
              />
            </div>
          </>

        ) : activeView === "generated" &&
          currentImageUrl ? (

          /* Generated image view */
          <ImagePreview
            src={currentImageUrl}
            label={imageLabel}
            zoom={zoom}
          />

        ) : (

          /* Original image view */
          <ImagePreview
            src={previewUrl}
            label="Original product"
            zoom={zoom}
          />
        )}
      </div>

      {/* Floating canvas controls */}
      {status !== "generating" && (
        <div className="mx-auto flex w-fit items-center gap-1 rounded-2xl border border-border bg-surface p-1 shadow-xl shadow-black/10">
          <button
            type="button"
            onClick={() =>
              setZoom((current) =>
                Math.max(0.75, current - 0.25)
              )
            }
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
            onClick={() =>
              setZoom((current) =>
                Math.min(2, current + 0.25)
              )
            }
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
          Mock preview created locally using your
          original photo. AI generation is disabled.
        </p>
      )}

      {/* Generation history gallery */}
      {images.length > 0 &&
        status !== "generating" && (
          <GenerationGallery
            media={images}
            selectedId={selectedId}
            onSelect={handleVersionSelect}
          />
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