import { MAX_REFERENCE_BYTES } from "@/lib/references";

export async function prepareReference(
  file: File,
  limit = MAX_REFERENCE_BYTES,
) {
  if (
    !["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(
      file.type,
    )
  )
    throw new Error("Use PNG, JPEG, WebP, or SVG.");
  if (!file.size || file.size > 12 * 1_000_000)
    throw new Error("Choose a nonempty image up to 12 MB.");
  const url = URL.createObjectURL(file);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  try {
    if (!context) throw new Error("Preview is unavailable in this browser.");
    const image = new Image();
    image.src = url;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight)
      throw new Error("Choose a valid image.");
    if (file.type !== "image/svg+xml" && file.size <= limit) return file;
    const scale = 1280 / Math.max(image.naturalWidth, image.naturalHeight);
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.9),
    );
    if (!blob || blob.size > limit)
      throw new Error("Choose a smaller reference.");
    return new File([blob], file.name + ".webp", {
      type: blob.type,
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
