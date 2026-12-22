import ReferencePreview from "./ReferencePreview";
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
        <ReferencePreview key={index} file={file} />
      ))}
    </div>
  );
}
