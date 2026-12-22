"use client";

import Image from "next/image";
import Icon from "@/components/ui/Icon";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { importImageFromUrl } from "@/lib/imageUrl";

type ProductUploadProps = {
  selectedFile: File | null;
  previewUrl: string | null;
  error: string;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onUrlImport: (file: File) => void;
  onRemove: () => void;
  onFileSelect?: (file: File) => void;
};

export default function ProductUpload({
  selectedFile,
  previewUrl,
  error,
  onFileChange,
  onUrlImport,
  onRemove,
  onFileSelect,
}: ProductUploadProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [imageUrl, setImageUrl] = useState("");

  const [isImporting, setIsImporting] = useState(false);

  const [urlError, setUrlError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const controllerRef = useRef<AbortController | null>(null);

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
      const file = await importImageFromUrl(imageUrl, controller.signal);

      if (controller.signal.aborted) return;

      setImageUrl("");

      dialog.current?.close();
      onUrlImport(file);
    } catch (err) {
      if (controller.signal.aborted) {
        setUrlError("Image import timed out. Please try again.");
      } else {
        setUrlError(
          err instanceof Error ? err.message : "Unable to import the image.",
        );
      }
    } finally {
      clearTimeout(timeout);

      controllerRef.current = null;

      setIsImporting(false);
    }
  }

  return (
    <div
      onDragEnter={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) {
          setIsDragging(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        const file = event.dataTransfer.files?.[0];
        if (file) {
          setUrlError("");
          onFileSelect?.(file);
        }
      }}
      className={`drop-zone w-full rounded-[24px] border border-dashed p-5 text-center transition sm:p-7 ${
        isDragging ? "border-primary bg-primary/5" : "border-border bg-surface"
      }`}
    >
      {/* Image preview */}
      {previewUrl && selectedFile ? (
        <>
          <div className="relative mx-auto h-52 w-full overflow-hidden rounded-2xl bg-background sm:h-64">
            <Image
              src={previewUrl}
              alt="Selected product"
              fill
              unoptimized
              className="object-contain"
            />
          </div>

          <p className="mt-3 break-all text-xs text-muted">
            {selectedFile.name}
          </p>
        </>
      ) : (
        <>
          <div aria-hidden="true" className="photo-stack">
            <span />
            <span />
          </div>
          <Icon name="upload" size={36} className="mx-auto" />
          <h2 className="mt-2 text-lg font-semibold lg:text-2xl">
            Drop a product photo here
          </h2>
        </>
      )}

      {/* Local file upload */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
        <label
          className={`flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-10 text-lg font-semibold text-[#07120f] transition focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-4 ${
            isImporting
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer hover:opacity-90"
          }`}
        >
          <Icon name="image" size={17} />
          {selectedFile ? "Change photo" : "Choose photo"}

          <input
            ref={fileInput}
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
            className="min-h-11 rounded-xl border border-border px-5 text-sm font-medium text-danger transition hover:bg-danger/10 disabled:opacity-50"
          >
            Remove
          </button>
        )}
      </div>

      <button
        type="button"
        className="mx-auto mt-4 flex items-center gap-2 underline underline-offset-4"
        onClick={() => dialog.current?.showModal()}
      >
        <Icon name="link" />
        Import from URL
      </button>
      <dialog
        ref={dialog}
        onClose={() => controllerRef.current?.abort()}
        aria-label="Import image"
        className="m-auto w-[94%] max-w-lg rounded-2xl border border-border bg-sidebar p-6 text-foreground backdrop:bg-black/70"
      >
        <div className="mb-5 flex items-center justify-between text-xl font-semibold">
          Import image
          <button
            type="button"
            aria-label="Close import"
            onClick={() => {
              controllerRef.current?.abort();
              dialog.current?.close();
            }}
          >
            ×
          </button>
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
            Paste image URL
          </label>

          <div className="flex flex-col gap-3">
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
              disabled={!imageUrl.trim() || isImporting}
              className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary text-[#07120f] px-5 text-base font-medium transition hover:border-primary/40 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isImporting ? "Importing..." : "Import →"}
            </button>
          </div>

          <p className="mt-2 text-xs leading-5 text-muted">
            Use a publicly accessible direct image link.
          </p>
        </form>

        {urlError && (
          <p role="alert" className="mt-3 text-danger">
            {urlError}
          </p>
        )}
      </dialog>
      {/* Upload guidelines */}
      <p className="mt-4 text-sm text-muted">JPG, PNG or WebP · Max 4 MB</p>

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
      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-danger/60 bg-danger/10 p-4 text-danger"
        >
          {error}
          <button
            className="mt-3 block w-full rounded-xl border border-primary p-2 text-primary"
            onClick={() => fileInput.current?.click()}
          >
            Choose another
          </button>
        </div>
      )}
    </div>
  );
}
