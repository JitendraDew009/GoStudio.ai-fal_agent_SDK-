"use client";

import Image from "next/image";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";

import { importImageFromUrl } from "@/lib/imageUrl";

type ProductUploadProps = {
  selectedFile: File | null;
  previewUrl: string | null;
  error: string;
  onFileChange: (
    event: ChangeEvent<HTMLInputElement>
  ) => void;
  onUrlImport: (file: File) => void;
  onRemove: () => void;
};

export default function ProductUpload({
  selectedFile,
  previewUrl,
  error,
  onFileChange,
  onUrlImport,
  onRemove,
}: ProductUploadProps) {
  const [imageUrl, setImageUrl] = useState("");

  const [isImporting, setIsImporting] =
    useState(false);

  const [urlError, setUrlError] = useState("");

  const controllerRef =
    useRef<AbortController | null>(null);

  // Cancel pending imports when component unmounts
  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  // Import product from URL
  async function handleImport() {
    if (!imageUrl.trim() || isImporting) return;

    setUrlError("");
    setIsImporting(true);

    const controller = new AbortController();

    controllerRef.current = controller;

    const timeout = setTimeout(() => {
      controller.abort();
    }, 15000);

    try {
      const file = await importImageFromUrl(
        imageUrl,
        controller.signal
      );

      if (controller.signal.aborted) return;

      setImageUrl("");

      onUrlImport(file);
    } catch (err) {
      if (controller.signal.aborted) {
        setUrlError(
          "Image import timed out. Please try again."
        );
      } else {
        setUrlError(
          err instanceof Error
            ? err.message
            : "Unable to import the image."
        );
      }
    } finally {
      clearTimeout(timeout);

      controllerRef.current = null;

      setIsImporting(false);
    }
  }

  return (
    <div className="mt-10 w-full max-w-xl rounded-2xl border-2 border-dashed border-border bg-surface p-6 text-center sm:p-8">

      {/* Image preview */}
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
          {/* Upload icon */}
          <div
            aria-hidden="true"
            className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-3xl text-primary"
          >
            ↑
          </div>

          <h2 className="text-xl font-semibold">
            Add a product photo
          </h2>

          <p className="mt-2 text-sm text-muted">
            Upload a product photo or import one
            from a direct image URL.
          </p>
        </>
      )}

      {/* Local file upload */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
        <label
          className={`rounded-xl bg-primary px-6 py-3 text-sm font-medium text-white transition focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-4 ${
            isImporting
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer hover:opacity-90"
          }`}
        >
          {selectedFile
            ? "Change photo"
            : "Choose photo"}

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={isImporting}
            onChange={(event) => {
              setUrlError("");
              onFileChange(event);
            }}
            className="sr-only"
          />
        </label>

        {selectedFile && (
          <button
            type="button"
            onClick={onRemove}
            disabled={isImporting}
            className="rounded-xl border border-border px-6 py-3 text-sm font-medium transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
          >
            Remove
          </button>
        )}
      </div>

      {/* Divider */}
      <div className="my-6 flex items-center gap-4">
        <div className="h-px flex-1 bg-border" />

        <span className="text-xs font-medium tracking-widest text-muted">
          OR
        </span>

        <div className="h-px flex-1 bg-border" />
      </div>

      {/* URL input */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void handleImport();
        }}
        className="text-left"
      >
        <label
          htmlFor="product-image-url"
          className="mb-2 block text-sm font-medium"
        >
          Import from URL
        </label>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="product-image-url"
            type="url"
            value={imageUrl}
            disabled={isImporting}
            onChange={(event) => {
              setImageUrl(event.target.value);
              setUrlError("");
            }}
            placeholder="https://example.com/product.jpg"
            className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/10 disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={
              !imageUrl.trim() || isImporting
            }
            className="shrink-0 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isImporting
              ? "Importing..."
              : "Import →"}
          </button>
        </div>

        <p className="mt-2 text-xs leading-5 text-muted">
          Use a publicly accessible direct image link.
        </p>
      </form>

      {/* Upload guidelines */}
      <p className="mt-6 text-xs text-muted">
        JPG, PNG or WebP · Max 4 MB
      </p>

      {/* Loading indicator */}
      {isImporting && (
        <div
          role="status"
          className="mt-4 flex items-center justify-center gap-2 text-sm text-primary"
        >
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />

          Importing your product photo...
        </div>
      )}

      {/* Error handling */}
      {(urlError || error) && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600"
        >
          {urlError || error}
        </div>
      )}
    </div>
  );
}