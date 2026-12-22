import { useEffect, useRef } from "react";

function SentImage({ file }: { file: File }) {
  const thumbnail = useRef<HTMLImageElement>(null);
  const anchor = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const link = anchor.current;
    const image = thumbnail.current;
    if (!link || !image) return;
    const url = URL.createObjectURL(file);
    link.href = url;
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <a
      ref={anchor}
      target="_blank"
      rel="noopener noreferrer"
      title={"View " + file.name}
      className="min-w-0 overflow-hidden rounded-xl border border-black/10 bg-black/10 focus-visible:ring-2"
    >
      {/* Local object URLs are released with each thumbnail. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={thumbnail}
        alt={file.name}
        className="h-24 w-full object-contain"
      />
      <span className="block truncate px-2 py-1 text-xs">
        {file.name.endsWith(".frames.webp") ? "Video · 3 frames" : file.name}
      </span>
    </a>
  );
}

export default function MessageReferences({ files }: { files?: File[] }) {
  if (!files?.length) return null;
  return (
    <div
      role="group"
      aria-label="Sent references"
      className="mb-2 grid gap-2"
      style={{
        gridTemplateColumns: "repeat(" + files.length + ",minmax(0,1fr))",
        width: files.length === 1 ? "min(100%, 168px)" : "100%",
      }}
    >
      {files.map((file, index) => (
        <SentImage key={index} file={file} />
      ))}
    </div>
  );
}
