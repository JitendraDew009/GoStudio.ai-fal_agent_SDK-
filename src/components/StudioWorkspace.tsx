"use client";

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

return (
    <ProductUpload
      selectedFile={selectedFile}
      previewUrl={previewUrl}
      error={error}
      onFileChange={handleFileChange}
      onRemove={handleRemove}
    />
  );
}