"use client";

import ZoomSurface from "./ZoomSurface";
import Image from "next/image";
import { useState } from "react";

type ComparisonSliderProps = {
  originalUrl: string;
  generatedUrl: string;
  generatedLabel: string;
  zoom: number;
  onZoom: (value: number) => void;
};

export default function ComparisonSlider({
  originalUrl,
  generatedUrl,
  generatedLabel,
  zoom,
  onZoom,
}: ComparisonSliderProps) {
  const [position, setPosition] = useState(50);

  return (
    <ZoomSurface
      zoom={zoom}
      onZoom={onZoom}
      className="studio-canvas-grid focus-within:ring-2 focus-within:ring-primary relative min-h-0 min-w-0 flex-1 overflow-hidden rounded-[20px] border border-border"
    >
      <div className="absolute inset-0">
        <Image
          src={originalUrl}
          alt="Original product"
          fill
          unoptimized
          className="object-contain"
        />
      </div>

      <div
        className="absolute inset-0"
        style={{
          clipPath: `inset(0 0 0 ${position}%)`,
        }}
      >
        <Image
          src={generatedUrl}
          alt={generatedLabel}
          fill
          unoptimized
          className="object-contain"
        />
      </div>

      <span className="absolute left-4 top-4 rounded-lg border border-border bg-surface/95 px-3 py-1.5 text-xs font-medium">
        Original
      </span>
      <span className="absolute right-4 top-4 rounded-lg border border-border bg-surface/95 px-3 py-1.5 text-xs font-medium">
        {generatedLabel}
      </span>

      <div
        className="absolute bottom-0 top-0 z-10 w-px bg-primary"
        style={{ left: `${position}%` }}
        aria-hidden="true"
      >
        <span className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-primary bg-surface text-sm text-primary shadow-lg">
          ↔
        </span>
      </div>

      <input
        type="range"
        style={{
          clipPath:
            zoom > 1
              ? "inset(0 calc(" +
                (100 - position) +
                "% - 22px) 0 calc(" +
                position +
                "% - 22px))"
              : undefined,
        }}
        min={0}
        max={100}
        value={position}
        onChange={(event) => setPosition(Number(event.target.value))}
        aria-label="Before and after comparison position"
        className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
      />
    </ZoomSurface>
  );
}
