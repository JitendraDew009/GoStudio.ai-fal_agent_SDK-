"use client";
import { usePreview } from "@/context/PreviewContext";
export default function SaveProjectButton() {
  const {
    autosave: { label, save },
    generatedMedia,
    pending,
  } = usePreview();
  const saved = label === "Saved";
  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={() => void save(true)}
        disabled={!!pending || saved || label === "Saving…"}
        className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-background disabled:opacity-70"
      >
        {saved
          ? "✓ Project saved"
          : label === "Saving…" || label === "Retry save"
            ? label
            : "Save project"}
      </button>
      {saved && (
        <p className="mt-2 text-center text-xs text-muted">
          Saved on this browser
          {generatedMedia.length
            ? " · " + generatedMedia.length + " versions"
            : ""}
        </p>
      )}
      {label === "Retry save" && (
        <p role="alert" className="mt-2 text-sm text-danger">
          Unable to save locally. Check available browser storage and retry.
        </p>
      )}
    </div>
  );
}
