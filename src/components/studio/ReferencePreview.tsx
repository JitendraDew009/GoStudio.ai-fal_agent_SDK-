import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import ZoomSurface from "./ZoomSurface";
import Icon from "../ui/Icon";

function Viewer({ file, close }: { file: File; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    photo.current!.src = url;
    dialog.current!.showModal();
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <dialog
      ref={dialog}
      onClose={close}
      aria-label="Reference preview"
      className="reference-viewer m-auto rounded-2xl border border-border bg-sidebar text-foreground backdrop:bg-black/80"
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current.close();
      }}
    >
      <div className="flex items-center gap-2 p-3">
        <span className="min-w-0 flex-1 truncate font-medium">{file.name}</span>
        <button
          type="button"
          aria-label="Zoom out"
          disabled={zoom <= 0.75}
          onClick={() => setZoom(Math.max(0.75, zoom - 0.25))}
        >
          −
        </button>
        <button
          type="button"
          aria-label="Fit reference"
          onClick={() => setZoom(1)}
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          aria-label="Zoom in"
          disabled={zoom >= 4}
          onClick={() => setZoom(Math.min(4, zoom + 0.25))}
        >
          +
        </button>
        <button
          type="button"
          aria-label="Close preview"
          onClick={() => dialog.current?.close()}
        >
          <Icon name="plus" className="rotate-45" />
        </button>
      </div>
      <ZoomSurface
        className="relative min-h-0 flex-1 overflow-hidden bg-background"
        zoom={zoom}
        onZoom={setZoom}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={photo}
          className="h-full w-full object-contain"
          alt={file.name}
        />
      </ZoomSurface>
    </dialog>
  );
}

export default function ReferencePreview({
  file,
  compact = false,
}: {
  file: File;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const thumbnail = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    thumbnail.current!.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <>
      <button
        type="button"
        aria-label={"Preview " + file.name}
        onClick={() => setOpen(true)}
        className="min-w-0 w-full overflow-hidden rounded-xl! border border-black/10 bg-black/10 text-left"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={thumbnail}
          alt={file.name}
          className={(compact ? "h-14" : "h-24") + " w-full object-contain"}
        />
        <span className="block truncate px-2 py-1 text-xs">
          {file.name.endsWith(".frames.webp") ? "3 frames" : file.name}
        </span>
      </button>
      {open &&
        createPortal(
          <Viewer file={file} close={() => setOpen(false)} />,
          document.body,
        )}
    </>
  );
}
