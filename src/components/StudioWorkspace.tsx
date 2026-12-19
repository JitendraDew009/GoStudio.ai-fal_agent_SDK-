"use client";
import StudioCanvas from "./StudioCanvas";
import { useEffect, useState, type ChangeEvent } from "react";
import ProductUpload from "./ProductUpload";

export default function StudioWorkspace() {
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

    <aside className="border-t border-border bg-surface p-8 lg:border-t-0 lg:border-l">
      <h2 className="text-xl font-semibold tracking-tight">
        Creative assistant
      </h2>

      <p className="mt-3 text-sm leading-6 text-muted">
        What would you like to create with your product?
      </p>
    </aside>
  </div>
);
}