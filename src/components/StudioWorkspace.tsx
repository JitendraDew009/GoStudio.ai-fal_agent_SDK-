"use client";

import { useState, type ChangeEvent } from "react";
import VideoChatPanel from "./VideoChatPanel";
import ProductUpload from "./ProductUpload";
import StudioCanvas from "./StudioCanvas";
import ChatPanel from "./ChatPanel";
import VideoUpload from "./VideoUpload";
import VideoCanvas from "./VideoCanvas";

import { useProject } from "@/context/ProjectContext";
import { PreviewProvider } from "@/context/PreviewContext";

const MAX_IMAGE_SIZE = 4_000_000;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export default function StudioWorkspace() {
  const {
    selectedFile,
    previewUrl,
    selectProduct,
    clearProject,
  } = useProject();

  const [error, setError] = useState("");

  // Shared image validation
  function handleProductSelection(file: File) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError(
        "Please select a JPG, PNG or WebP image."
      );
      return;
    }

    if (file.size === 0) {
      setError("Please select a valid image.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image must be 4 MB or smaller.");
      return;
    }

    setError("");

    selectProduct(file);
  }

  // Local image upload
  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    event.target.value = "";

    handleProductSelection(file);
  }

  // Image URL import
  function handleUrlImport(file: File) {
    handleProductSelection(file);
  }

  // Validated video upload
  function handleVideoSelect(file: File) {
    setError("");

    selectProduct(file);
  }

  // Clear current workspace
  function handleRemove() {
    clearProject();

    setError("");
  }

  // Initial upload screen
  if (!selectedFile || !previewUrl) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">

        <div className="text-center">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Start with your product.
          </h1>

          <p className="mt-4 text-lg text-muted">
            Bring your product photos and videos
            into one creative workspace.
          </p>
        </div>

        {/* Image upload and URL import */}
        <ProductUpload
          selectedFile={selectedFile}
          previewUrl={previewUrl}
          error={error}
          onFileChange={handleFileChange}
          onUrlImport={handleUrlImport}
          onRemove={handleRemove}
        />

        {/* Video upload */}
        <VideoUpload
          onVideoSelect={handleVideoSelect}
        />
      </div>
    );
  }

// Video workspace
if (selectedFile.type.startsWith("video/")) {
  return (
    <div
      key={previewUrl}
      className="grid min-h-0 flex-1 grid-cols-1 lg:h-[calc(100dvh-65px)] lg:flex-none lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]"
    >
      {/* Original video canvas */}
      <div className="flex min-h-0 min-w-0 flex-col lg:overflow-y-auto">
        <VideoCanvas
          file={selectedFile}
          previewUrl={previewUrl}
          onRemove={handleRemove}
        />
      </div>

      {/* Video creative assistant */}
      <VideoChatPanel
        selectedFile={selectedFile}
      />
    </div>
  );
}

  // Image workspace
  return (
    <PreviewProvider key={previewUrl}>
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:h-[calc(100dvh-65px)] lg:flex-none lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">

        {/* Creative canvas */}
        <div className="flex min-h-0 min-w-0 flex-col lg:overflow-y-auto">
          <StudioCanvas
            previewUrl={previewUrl}
            fileName={selectedFile.name}
            onFileChange={handleFileChange}
            onRemove={handleRemove}
          />

          {error && (
            <p
              role="alert"
              className="px-6 pb-4 text-sm text-red-600"
            >
              {error}
            </p>
          )}
        </div>

        {/* Creative assistant */}
        <ChatPanel
          key={previewUrl}
          selectedFile={selectedFile}
        />
      </div>
    </PreviewProvider>
  );
}