"use client";

import Image from "next/image";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { usePreview } from "@/context/PreviewContext";

import type { GeneratedMedia } from "@/types/generation";

import GenerationGallery from "./GenerationGallery";
import Icon from "./ui/Icon";
import ZoomSurface from "./studio/ZoomSurface";
import ComparisonSlider from "./studio/ComparisonSlider";

type StudioCanvasProps = {
  previewUrl: string;
  fileName: string;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onBack: () => void;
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

type ZoomAction = number | "in" | "out" | "fit";
function nextZoom(value: number, action: ZoomAction) {
  if (typeof action === "number") return action;
  if (action === "fit") return 1;
  return Math.min(4, Math.max(0.75, value + (action === "in" ? 0.25 : -0.25)));
}

function ZoomControls({
  value,
  onChange,
  target,
  mixed = false,
}: {
  value: number;
  onChange: (action: ZoomAction) => void;
  target?: string;
  mixed?: boolean;
}) {
  const suffix = target ? " · " + target : "";
  return (
    <div
      role="group"
      aria-label={(target ?? "Shared") + " zoom"}
      className={
        target
          ? "pane-zoom"
          : "zoom-controls mx-auto flex w-fit items-center gap-1 rounded-2xl border border-border bg-surface p-1 shadow-xl shadow-black/10"
      }
    >
      <button
        type="button"
        aria-label={"Zoom out" + suffix}
        disabled={!mixed && value <= 0.75}
        onClick={() => onChange("out")}
      >
        −
      </button>
      <button
        type="button"
        title={target ? "Fit " + target : "Reset zoom"}
        aria-label={"Fit image" + suffix}
        onClick={() => onChange("fit")}
      >
        {mixed ? "Fit" : Math.round(value * 100) + "%"}
      </button>
      <button
        type="button"
        aria-label={"Zoom in" + suffix}
        disabled={!mixed && value >= 4}
        onClick={() => onChange("in")}
      >
        +
      </button>
    </div>
  );
}

// Reusable image preview
function ImagePreview({
  src,
  label,
  zoom = 1,
  onZoom,
  showControls = false,
}: {
  src: string;
  label: string;
  zoom?: number;
  showControls?: boolean;
  onZoom: (action: ZoomAction) => void;
}) {
  return (
    <ZoomSurface
      zoom={zoom}
      onZoom={onZoom}
      className="studio-canvas-grid relative min-h-64 min-w-0 flex-1 overflow-hidden rounded-[20px] border border-border"
    >
      <div className="absolute inset-0">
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
      {showControls && (
        <ZoomControls target={label} value={zoom} onChange={onZoom} />
      )}
    </ZoomSurface>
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
  onBack,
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
  const [separate, setSeparate] = useState<{
    original: number;
    generated: number;
  } | null>(null);
  const originalZoom = separate?.original ?? zoom;
  const generatedZoom = separate?.generated ?? zoom;
  const canvasRef = useRef<HTMLElement>(null);

  // Keep all zoom groups in sync without re-rendering on every pointer move.
  useEffect(() => {
    const canvas = canvasRef.current!;
    let timer: number;
    function reveal() {
      delete canvas.dataset.zoomIdle;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        canvas.dataset.zoomIdle = "true";
      }, 1500);
    }
    const events = new AbortController();
    for (const type of [
      "pointermove",
      "pointerdown",
      "pointerup",
      "wheel",
      "keydown",
      "focusin",
    ]) {
      canvas.addEventListener(type, reveal, {
        passive: true,
        capture: true,
        signal: events.signal,
      });
    }
    reveal();
    return () => {
      events.abort();
      window.clearTimeout(timer);
    };
  }, []);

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

  const sideBySide = activeView === "compare" && !slider;
  function updateShared(action: ZoomAction) {
    if (sideBySide && separate && action !== "fit") {
      const original = nextZoom(originalZoom, action);
      const generated = nextZoom(generatedZoom, action);
      if (original !== generated) {
        setSeparate({ original, generated });
        return;
      }
      setZoom(original);
    } else {
      setZoom(nextZoom(zoom, action));
    }
    setSeparate(null);
  }
  function updatePane(pane: "original" | "generated", action: ZoomAction) {
    const values = { original: originalZoom, generated: generatedZoom };
    values[pane] = nextZoom(values[pane], action);
    if (values.original === values.generated) {
      setSeparate(null);
      setZoom(values.original);
    } else setSeparate(values);
  }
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
                  zoom={zoom}
                  onZoom={updateShared}
                />
              </div>
            ) : (
              <div className="grid min-h-0 flex-1 grid-cols-2 gap-2">
                <ImagePreview
                  src={previewUrl}
                  label="Original"
                  zoom={originalZoom}
                  showControls
                  onZoom={(action) => updatePane("original", action)}
                />

                <ImagePreview
                  src={currentImageUrl}
                  label={imageLabel}
                  zoom={generatedZoom}
                  showControls
                  onZoom={(action) => updatePane("generated", action)}
                />
              </div>
            )}
          </>
        ) : activeView === "generated" && currentImageUrl ? (
          /* Generated image view */
          <ImagePreview
            src={currentImageUrl}
            label={imageLabel}
            zoom={zoom}
            onZoom={updateShared}
          />
        ) : (
          /* Original image view */
          <ImagePreview
            src={previewUrl}
            label="Original product"
            zoom={zoom}
            onZoom={updateShared}
          />
        )}
      </div>

      {/* Floating canvas controls */}
      {status !== "generating" && (
        <ZoomControls
          value={zoom}
          mixed={sideBySide && originalZoom !== generatedZoom}
          onChange={updateShared}
        />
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
            onClick={onBack}
            title="Leave the editor and return to the start screen"
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium transition hover:bg-surface-hover"
          >
            <Icon name="back" size={16} /> Back to start
          </button>
        </div>
      </div>
    </section>
  );
}
