"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";

const ALLOWED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
];

const MAX_VIDEO_SIZE = 4_000_000;

type VideoUploadProps = {
  onVideoSelect: (file: File) => void;
};

export default function VideoUpload({
  onVideoSelect,
}: VideoUploadProps) {
  const [error, setError] = useState("");

  const [isValidating, setIsValidating] =
    useState(false);

  const cleanupRef = useRef<(() => void) | null>(
    null
  );

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  function handleVideoChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    event.target.value = "";

    setError("");

    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      setError("Please select an MP4 or WebM video.");
      return;
    }

    if (file.size === 0) {
      setError("The selected video is empty.");
      return;
    }

    if (file.size > MAX_VIDEO_SIZE) {
      setError("Video must be 4 MB or smaller.");
      return;
    }

    cleanupRef.current?.();

    setIsValidating(true);

    const video = document.createElement("video");

    const url = URL.createObjectURL(file);

    video.preload = "metadata";

    function cleanup() {
      video.onloadedmetadata = null;
      video.onerror = null;

      clearTimeout(timeout);

      video.removeAttribute("src");
      video.load();

      URL.revokeObjectURL(url);

      cleanupRef.current = null;
    }

    const timeout = window.setTimeout(() => {
      cleanup();

      setIsValidating(false);

      setError(
        "Video validation timed out. Try another file."
      );
    }, 15000);

    cleanupRef.current = cleanup;

    video.onloadedmetadata = () => {
      const isValid =
        Number.isFinite(video.duration) &&
        video.duration > 0 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0;

      cleanup();

      setIsValidating(false);

      if (!isValid) {
        setError(
          "The video is invalid or unsupported."
        );
        return;
      }

      onVideoSelect(file);
    };

    video.onerror = () => {
      cleanup();

      setIsValidating(false);

      setError(
        "Unable to read this video. Please try another MP4 or WebM file."
      );
    };

    video.src = url;
  }

  return (
    <div className="mt-5 w-full max-w-xl rounded-2xl border border-border bg-surface p-6">
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <div
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xl text-primary"
        >
          ▶
        </div>

        <div className="flex-1 text-center sm:text-left">
          <h3 className="font-semibold">
            Working with a video?
          </h3>

          <p className="mt-1 text-sm text-muted">
            Upload a short product video.
          </p>
        </div>

        <label
          className={`shrink-0 rounded-xl border border-primary px-5 py-3 text-sm font-medium text-primary transition focus-within:ring-2 focus-within:ring-primary ${
            isValidating
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer hover:bg-primary/5"
          }`}
        >
          {isValidating
            ? "Checking..."
            : "Choose video"}

          <input
            type="file"
            accept="video/mp4,video/webm"
            disabled={isValidating}
            onChange={handleVideoChange}
            className="sr-only"
          />
        </label>
      </div>

      <p className="mt-4 text-center text-xs text-muted">
        MP4 or WebM · Max 4 MB
      </p>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-50 p-3 text-center text-sm text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  );
}