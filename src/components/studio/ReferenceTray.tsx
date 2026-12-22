import { useEffect, useRef } from "react";

function Thumbnail({
  file,
  onRemove,
  disabled,
}: {
  file: File;
  onRemove: () => void;
  disabled: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (ref.current) ref.current.style.backgroundImage = 'url("' + url + '")';
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <div className="relative w-[74px] shrink-0" title={file.name}>
      <span
        ref={ref}
        role="img"
        aria-label={file.name}
        className="block h-14 rounded-xl border border-border bg-background bg-contain bg-center bg-no-repeat"
      />
      <span className="block truncate text-xs text-muted">
        {file.name.endsWith(".frames.webp") ? "3 frames" : file.name}
      </span>
      <button
        type="button"
        disabled={disabled}
        aria-label={"Remove " + file.name}
        onClick={onRemove}
        className="absolute right-0 top-0 h-6 w-6 bg-black/80 text-white"
      >
        ×
      </button>
    </div>
  );
}
export default function ReferenceTray({
  files,
  remove,
  disabled,
}: {
  files: File[];
  remove: (index: number) => void;
  disabled: boolean;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto">
      {files.map((file, index) => (
        <Thumbnail
          key={index}
          file={file}
          disabled={disabled}
          onRemove={() => remove(index)}
        />
      ))}
    </div>
  );
}
