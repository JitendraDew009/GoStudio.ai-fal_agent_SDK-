"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";

import { importVideoFromUrl } from "@/lib/videoUrl";

const ALLOWED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
];

const MAX_VIDEO_SIZE = 4_000_000;

type VideoUploadProps = {
  onVideoSelect: (file: File) => void;
};

// Validate video metadata
function validateVideo(
  file: File,
  signal: AbortSignal
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error("Video validation cancelled."));
      return;
    }

    const video = document.createElement("video");

    const url = URL.createObjectURL(file);

    video.preload = "metadata";

    function cleanup() {
      video.onloadedmetadata = null;
      video.onerror = null;

      signal.removeEventListener("abort", handleAbort);

      video.removeAttribute("src");
      video.load();

      URL.revokeObjectURL(url);
    }

    function handleAbort() {
      cleanup();

      reject(new Error("Video validation cancelled."));
    }

    signal.addEventListener("abort", handleAbort);

    video.onloadedmetadata = () => {
      const isValid =
        Number.isFinite(video.duration) &&
        video.duration > 0 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0;

      cleanup();

      if (!isValid) {
        reject(
          new Error("Invalid or unsupported video.")
        );
        return;
      }

      resolve();
    };

    video.onerror = () => {
      cleanup();

      reject(
        new Error(
          "Unable to read the video. Try another file."
        )
      );
    };

    video.src = url;
  });
}

export default function VideoUpload({
  onVideoSelect,
}: VideoUploadProps) {
  const [videoUrl, setVideoUrl] = useState("");

  const [error, setError] = useState("");

  const [isLoading, setIsLoading] = useState(false);

  const controllerRef =
    useRef<AbortController | null>(null);

  // Cancel pending requests
  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  // Shared video processing
  async function processVideo(source: File | string) {
    if (isLoading) return;

    setError("");
    setIsLoading(true);

    const controller = new AbortController();

    controllerRef.current = controller;

    const timeout = window.setTimeout(() => {
      controller.abort();
    }, 20000);

    try {
      const file =
        typeof source === "string"
          ? await importVideoFromUrl(
              source,
              controller.signal
            )
          : source;

      if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
        throw new Error(
          "Please select an MP4 or WebM video."
        );
      }

      if (file.size === 0) {
        throw new Error("The selected video is empty.");
      }

      if (file.size > MAX_VIDEO_SIZE) {
        throw new Error(
          "Video must be 4 MB or smaller."
        );
      }

      // Verify browser compatibility
      await validateVideo(file, controller.signal);

      if (controller.signal.aborted) return;

      setVideoUrl("");

      onVideoSelect(file);
    } catch (err) {
      if (controller.signal.aborted) {
        setError(
          "Video import timed out. Please try again."
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load video."
        );
      }
    } finally {
      clearTimeout(timeout);

      controllerRef.current = null;

      setIsLoading(false);
    }
  }

  // Local video upload
  function handleVideoChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    event.target.value = "";

    void processVideo(file);
  }

  // Video URL import
  function handleUrlImport() {
    if (!videoUrl.trim() || isLoading) return;

    void processVideo(videoUrl.trim());
  }

  return (
    <div className="mt-5 w-full max-w-xl rounded-2xl border border-border bg-surface p-6">

      {/* Video upload header */}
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
            isLoading
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer hover:bg-primary/5"
          }`}
        >
          Choose video

          <input
            type="file"
            accept="video/mp4,video/webm"
            disabled={isLoading}
            onChange={handleVideoChange}
            className="sr-only"
          />
        </label>
      </div>

      {/* Divider */}
      <div className="my-5 flex items-center gap-4">
        <div className="h-px flex-1 bg-border" />

        <span className="text-xs font-medium tracking-widest text-muted">
          OR
        </span>

        <div className="h-px flex-1 bg-border" />
      </div>

      {/* Video URL form */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          handleUrlImport();
        }}
      >
        <label
          htmlFor="product-video-url"
          className="mb-2 block text-sm font-medium"
        >
          Import video from URL
        </label>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="product-video-url"
            type="url"
            value={videoUrl}
            disabled={isLoading}
            onChange={(event) => {
              setVideoUrl(event.target.value);
              setError("");
            }}
            placeholder="https://example.com/product.mp4"
            className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/10 disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={
              !videoUrl.trim() || isLoading
            }
            className="shrink-0 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLoading ? "Loading..." : "Import →"}
          </button>
        </div>

        <p className="mt-2 text-xs leading-5 text-muted">
          Use a publicly accessible direct video link.
        </p>
      </form>

      {/* File requirements */}
      <p className="mt-5 text-center text-xs text-muted">
        MP4 or WebM · Max 4 MB
      </p>

      {/* Loading indicator */}
      {isLoading && (
        <div
          role="status"
          className="mt-4 flex items-center justify-center gap-2 text-sm text-primary"
        >
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />

          Preparing your video...
        </div>
      )}

      {/* Error handling */}
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-center text-sm text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  );
}