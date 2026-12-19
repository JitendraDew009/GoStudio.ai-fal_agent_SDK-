import Image from "next/image";
import type { ChangeEvent } from "react";

type StudioCanvasProps = {
  previewUrl: string;
  fileName: string;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
};

export default function StudioCanvas({
  previewUrl,
  fileName,
  onFileChange,
  onRemove,
}: StudioCanvasProps) {
  return (
    <section className="flex min-w-0 flex-1 flex-col gap-5 p-6 lg:p-10">
      <div>
        <p className="text-xs font-semibold tracking-widest text-primary uppercase">
          Original photo
        </p>
      </div>

      <div className="relative min-h-80 flex-1 overflow-hidden rounded-2xl border border-border bg-surface">
        <Image
          src={previewUrl}
          alt="Original product"
          fill
          unoptimized
          className="object-contain p-6"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="min-w-0 truncate text-sm text-muted">
          {fileName}
        </p>

        <div className="flex items-center gap-3">
          <label className="cursor-pointer rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium transition hover:bg-background focus-within:ring-2 focus-within:ring-primary">
            Change photo

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onFileChange}
              className="sr-only"
            />
          </label>

          <button
            type="button"
            onClick={onRemove}
            className="rounded-lg px-4 py-2 text-sm text-muted transition hover:bg-red-50 hover:text-red-600"
          >
            Remove
          </button>
        </div>
      </div>
    </section>
  );
}