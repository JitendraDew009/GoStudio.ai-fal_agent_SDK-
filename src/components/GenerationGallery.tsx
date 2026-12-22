"use client";

import { useEffect, useRef } from "react";

import type { GeneratedMedia } from "@/types/generation";

type GenerationGalleryProps = {
  media: GeneratedMedia[];
  selectedId: string | null;
  onSelect: (media: GeneratedMedia) => void;
};

type ThumbnailProps = {
  item: GeneratedMedia;
  version: number;
  isSelected: boolean;
  onSelect: () => void;
};

function GenerationThumbnail({
  item,
  version,
  isSelected,
  onSelect,
}: ThumbnailProps) {
  const thumbnailRef =
    useRef<HTMLSpanElement>(null);

  // Create temporary thumbnail URL
  useEffect(() => {
    const element = thumbnailRef.current;

    if (!element || !item.blob) return;

    const url = URL.createObjectURL(item.blob);

    element.style.backgroundImage = `url("${url}")`;

    return () => {
      element.style.backgroundImage = "";
      URL.revokeObjectURL(url);
    };
  }, [item.blob]);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      aria-label={`Select generation ${version}`}
      className={`relative shrink-0 overflow-hidden rounded-xl border-2 p-1 transition ${
        isSelected
          ? "border-primary bg-primary/5"
          : "border-border bg-surface hover:border-primary/50"
      }`}
    >
      <span
        ref={thumbnailRef}
        role="img"
        aria-label={`Generation ${version}`}
        className="block h-20 w-20 rounded-lg bg-background bg-contain bg-center bg-no-repeat"
      />

      <span
        className={`mt-1 block text-center text-xs font-medium ${
          isSelected
            ? "text-primary"
            : "text-muted"
        }`}
      >
        V{version}
      </span>

      {isSelected && (
        <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-[#07120f]">
          ✓
        </span>
      )}
    </button>
  );
}

export default function GenerationGallery({
  media,
  selectedId,
  onSelect,
}: GenerationGalleryProps) {
  const images = media.filter(
    (item) =>
      item.type === "image" &&
      item.blob instanceof Blob &&
      item.blob.size > 0
  );

  if (images.length === 0) return null;

  return (
    <div className="min-w-0 rounded-2xl border border-border bg-surface p-4">
      <div className="mb-3 flex items-center justify-between gap-4">
        <h3 className="text-sm font-semibold">
          Generation history
        </h3>

        <span className="text-xs text-muted">
          {images.length}{" "}
          {images.length === 1
            ? "version"
            : "versions"}
        </span>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2">
        {images.map((item, index) => (
          <GenerationThumbnail
            key={item.id}
            item={item}
            version={index + 1}
            isSelected={item.id === selectedId}
            onSelect={() => onSelect(item)}
          />
        ))}
      </div>

      <p className="mt-2 text-xs text-muted">
        Select a version to preview or compare.
      </p>
    </div>
  );
}