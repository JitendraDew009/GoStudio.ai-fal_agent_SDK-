export const MAX_REFERENCES = 3;
export const MAX_REFERENCE_BYTES = 1_500_000;
export const referenceInstruction =
  "The first image is the product. Use the remaining images only as visual references according to the user's request. Preserve the product identity.";

export function finalPrompt(prompt: string, count: number) {
  return (count ? referenceInstruction + "\n" : "") + prompt.trim();
}
export async function readReferences(data: FormData): Promise<File[] | null> {
  const entries = data.getAll("reference");
  if (entries.length > MAX_REFERENCES) return null;
  const files: File[] = [];
  for (const file of entries) {
    if (
      !(file instanceof File) ||
      !file.size ||
      file.size > MAX_REFERENCE_BYTES
    )
      return null;
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const header = String.fromCharCode(...bytes);
    const valid =
      (file.type === "image/jpeg" && header.startsWith("\xff\xd8\xff")) ||
      (file.type === "image/png" && header.startsWith("\x89PNG\r\n\x1a\n")) ||
      (file.type === "image/webp" &&
        header.startsWith("RIFF") &&
        header.slice(8) === "WEBP");
    if (!valid) return null;
    files.push(file);
  }
  return files;
}
