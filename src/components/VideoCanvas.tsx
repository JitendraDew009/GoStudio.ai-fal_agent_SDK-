"use client";

import { useState } from "react";

type VideoCanvasProps = {
  file: File;
  previewUrl: string;
  onRemove: () => void;
};

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);

  const remainingSeconds = Math.floor(
    seconds % 60
  );

  return `${minutes}:${remainingSeconds
    .toString()
    .padStart(2, "0")}`;
}

export default function VideoCanvas({
  file,
  previewUrl,
  onRemove,
}: VideoCanvasProps) {
  const [duration, setDuration] = useState(0);

  const [resolution, setResolution] =
    useState("");

  const [error, setError] = useState("");

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-6 lg:p-10">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Creative canvas
          </p>

          <h2 className="mt-2 text-xl font-semibold">
            Original video
          </h2>
        </div>

        <span className="rounded-full bg-primary/10 px-4 py-2 text-xs font-medium text-primary">
          Video preview
        </span>
      </div>

      {/* Video player */}
      <div className="flex min-h-72 items-center justify-center overflow-hidden rounded-2xl border border-border bg-black">
        <video
          src={previewUrl}
          controls
          playsInline
          preload="metadata"
          aria-label="Original product video"
          className="max-h-[60vh] w-full object-contain"
          onLoadedMetadata={(event) => {
            const video = event.currentTarget;

            setError("");
            setDuration(video.duration);

            setResolution(
              `${video.videoWidth} × ${video.videoHeight}`
            );
          }}
          onError={() => {
            setError(
              "Unable to play this video."
            );
          }}
        />
      </div>

      {/* Playback error */}
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-600"
        >
          {error}
        </p>
      )}

      {/* Video metadata */}
      <div className="grid grid-cols-2 gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-4">

        <div>
          <p className="text-xs text-muted">
            Format
          </p>

          <p className="mt-1 text-sm font-medium">
            {file.type.split("/")[1].toUpperCase()}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted">
            File size
          </p>

          <p className="mt-1 text-sm font-medium">
            {(file.size / 1000000).toFixed(2)} MB
          </p>
        </div>

        <div>
          <p className="text-xs text-muted">
            Duration
          </p>

          <p className="mt-1 text-sm font-medium">
            {duration
              ? formatDuration(duration)
              : error ? "Unavailable" : "Loading..."}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted">
            Resolution
          </p>

          <p className="mt-1 text-sm font-medium">
            {resolution || (error ? "Unavailable" : "Loading...")}
          </p>
        </div>
      </div>

      {/* Video controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p
          title={file.name}
          className="min-w-0 truncate text-sm text-muted"
        >
          {file.name}
        </p>

        <button
          type="button"
          onClick={onRemove}
          className="rounded-xl border border-border bg-surface px-5 py-3 text-sm font-medium transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
        >
          Remove video
        </button>
      </div>

      {/* Current feature availability */}
      {!error && resolution && <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
        <p className="text-sm font-medium text-primary">
          Video loaded successfully
        </p>

        <p className="mt-1 text-xs leading-5 text-muted">
          Your video is available for local preview.
          AI video editing is currently unavailable.
        </p>
      </div>}
    </section>
  );
}