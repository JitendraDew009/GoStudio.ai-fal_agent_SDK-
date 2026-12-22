import ReferencePreview from "./ReferencePreview";
function Thumbnail({
  file,
  onRemove,
  disabled,
}: {
  file: File;
  onRemove: () => void;
  disabled: boolean;
}) {
  return (
    <div className="relative w-[74px] shrink-0" title={file.name}>
      <ReferencePreview file={file} compact />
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
