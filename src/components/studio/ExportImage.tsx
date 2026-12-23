"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { useProject } from "@/context/ProjectContext";
import { usePreview } from "@/context/PreviewContext";
import { resolveBrief } from "@/lib/resolveBrief";
import {
  dimensions,
  platforms,
  formats,
  ratioFor,
  campaignName,
  type Ratio,
} from "@/lib/campaign";
import type { Platform } from "@/types/creative";
import type { GeneratedMedia } from "@/types/generation";
import Icon from "../ui/Icon";

export default function ExportImage({
  url,
  media,
  version,
}: {
  url: string;
  media?: GeneratedMedia;
  version: number;
}) {
  const { current, autosave } = usePreview();
  const { selectedFile } = useProject();
  const source = version ? media?.blob : selectedFile;
  const label = version ? "Download V" + version : "Export photo";
  const brief = resolveBrief(current.briefState, current.messages);
  const dialog = useRef<HTMLDialogElement>(null);
  const [format, setFormat] = useState("Instagram/4:5");
  const [platform, ratio] = format.split("/") as [Platform, Ratio];
  const [width, height] = dimensions[ratio];
  const [crop, setCrop] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const filename =
    (autosave.title.replace(/[^\p{L}\p{N}_-]+/gu, "-") || "campaign") +
    "-" +
    (media?.provider === "mock" ? "mock-" : "") +
    (version ? "v" + version : "original");
  async function download() {
    if (!source || busy) return;
    setBusy(true);
    setError(false);
    try {
      const bitmap = await createImageBitmap(source);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      try {
        const ctx = canvas.getContext("2d");
        if (!ctx) throw Error();
        const scale = (crop ? Math.max : Math.min)(
          width / bitmap.width,
          height / bitmap.height,
        );
        const w = bitmap.width * scale,
          h = bitmap.height * scale;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(bitmap, (width - w) / 2, (height - h) / 2, w, h);
      } finally {
        bitmap.close();
      }
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((file) => (file ? resolve(file) : reject()), "image/png"),
      );
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download =
        filename + "-" + platform + "-" + width + "x" + height + ".png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      dialog.current?.close();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        onClick={() => {
          const p = brief.platform ?? media?.platform ?? "Instagram";
          setFormat(p + "/" + ratioFor(p, brief.ratio ?? media?.ratio));
          setCrop(false);
          setError(false);
          dialog.current?.showModal();
        }}
        className="export-trigger flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-semibold text-background"
      >
        <Icon name="download" />
        {label}
      </button>
      <dialog
        aria-label="Download campaign"
        ref={dialog}
        className="m-auto max-h-[92dvh] w-[min(92vw,430px)] overflow-auto rounded-3xl border border-border bg-sidebar p-5 text-foreground shadow-2xl backdrop:bg-black/65"
      >
        <div className="grid gap-4 text-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">{label}</h2>
            <button type="button" onClick={() => dialog.current?.close()}>
              Close
            </button>
          </div>
          {source && (
            <>
              <label>
                Campaign format
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-surface p-3"
                >
                  {platforms.map((p) => (
                    <optgroup key={p} label={p}>
                      {Object.keys(formats[p]).map((r) => (
                        <option key={r} value={p + "/" + r}>
                          {campaignName(p, r as Ratio)}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <div
                className="mx-auto relative overflow-hidden rounded-lg bg-white"
                style={{
                  aspectRatio: width + "/" + height,
                  width: "min(100%, " + (32 * width) / height + "dvh)",
                }}
              >
                <Image
                  alt="Export preview"
                  unoptimized
                  fill
                  src={url}
                  className={crop ? "object-cover" : "object-contain"}
                />
              </div>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-border p-1">
                {["Fit on white", "Crop to fill"].map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={crop === !!i}
                    onClick={() => setCrop(!!i)}
                    className="rounded-lg p-2 aria-pressed:bg-primary/15 aria-pressed:text-primary"
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={download}
                className="rounded-xl bg-primary p-3 font-semibold text-background"
              >
                {busy
                  ? "Preparing…"
                  : "Download PNG · " + width + " × " + height}
              </button>
              {error && (
                <p role="alert">Export failed. Save the full version below.</p>
              )}
            </>
          )}
          <a
            href={url}
            download={filename + "." + (source?.type.split("/")[1] || "png")}
            className="text-center underline"
          >
            Save full version unchanged
          </a>
        </div>
      </dialog>
    </>
  );
}
