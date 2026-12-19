"use client";

import { useState, type ChangeEvent } from "react";

import ProductUpload from "./ProductUpload";
import StudioCanvas from "./StudioCanvas";
import ChatPanel from "./ChatPanel";

import { useProject } from "@/context/ProjectContext";

export default function StudioWorkspace() {
  const {
    selectedFile,
    previewUrl,
    selectProduct,
    clearProject,
  } = useProject();

  const [error, setError] = useState("");

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    event.target.value = "";

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG or WebP image.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image must be 10 MB or smaller.");
      return;
    }

    setError("");
    selectProduct(file);
  }

  function handleRemove() {
    clearProject();
    setError("");
  }

  // Upload screen
  if (!selectedFile || !previewUrl) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="text-center">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Start with your product.
          </h1>

          <p className="mt-4 text-lg text-muted">
            Turn a product photo into your next advertisement.
          </p>
        </div>

        <ProductUpload
          selectedFile={selectedFile}
          previewUrl={previewUrl}
          error={error}
          onFileChange={handleFileChange}
          onRemove={handleRemove}
        />
      </div>
    );
  }

  // Studio workspace
  return (
    <div className="grid flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col">
        <StudioCanvas
          previewUrl={previewUrl}
          fileName={selectedFile.name}
          onFileChange={handleFileChange}
          onRemove={handleRemove}
        />

        {error && (
          <p role="alert" className="px-6 pb-4 text-sm text-red-600">
            {error}
          </p>
        )}
      </div>

      <ChatPanel
        key={previewUrl}
        selectedFile={selectedFile}
      />
    </div>
  );
}