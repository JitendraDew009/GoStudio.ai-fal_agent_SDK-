"use client";

import Image from "next/image";
import { useEffect, useState, type ChangeEvent } from "react";

export default function ProductUpload() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  
  useEffect(() => {
  if (!previewUrl) return;

  return () => {
    URL.revokeObjectURL(previewUrl);
    };
    }, [previewUrl]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
  const file = event.target.files?.[0];

  if (!file) return;

  event.target.value = "";

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    setError("Please select a JPG, PNG or WebP image.");
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    setError("Image must be 10 MB or smaller.");
    return;
  }

  setError("");
  setSelectedFile(file);
  setPreviewUrl(URL.createObjectURL(file));
}

function handleRemove() {
  setSelectedFile(null);
  setPreviewUrl(null);
  setError("");
}

  return (
  <div className="mt-10 w-full max-w-xl rounded-2xl border-2 border-dashed border-border bg-surface p-8 text-center">
    {previewUrl && selectedFile ? (
      <>
        <p className="mb-4 text-sm font-medium text-primary">
          Original photo
        </p>

        <div className="relative h-64 w-full overflow-hidden rounded-xl bg-background">
          <Image
            src={previewUrl}
            alt="Selected product"
            fill
            unoptimized
            className="object-contain"
          />
        </div>

        <p className="mt-4 break-all text-sm text-muted">
          {selectedFile.name}
        </p>
      </>
    ) : (
      <>
        <div
          className="mb-5 text-4xl text-primary"
          aria-hidden="true"
        >
          ↑
        </div>

        <h2 className="text-xl font-semibold">
          Add a product photo
        </h2>

        <p className="mt-2 text-sm text-muted">
          Choose a clear photo of your product.
        </p>
      </>
    )}

    <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
      <label className="cursor-pointer rounded-xl bg-primary px-6 py-3 text-sm font-medium text-white transition hover:opacity-90 focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-4">
        {selectedFile ? "Change photo" : "Choose photo"}

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="sr-only"
        />
      </label>

      {selectedFile && (
        <button
          type="button"
          onClick={handleRemove}
          className="rounded-xl border border-border px-6 py-3 text-sm font-medium transition hover:bg-red-50 hover:text-red-600"
        >
          Remove
        </button>
      )}
    </div>

    <p className="mt-4 text-xs text-muted">
      JPG, PNG or WebP · Max 10 MB
    </p>

    {error && (
      <p role="alert" className="mt-4 text-sm text-red-600">
        {error}
      </p>
    )}
  </div>
);
}