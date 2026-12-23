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
    const scale = Math.min(
      1,
      1280 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    for (const factor of [1, 0.8, 0.6, 0.4, 0.25]) {
      canvas.width = Math.max(
        1,
        Math.round(image.naturalWidth * scale * factor),
      );
      canvas.height = Math.max(
        1,
        Math.round(image.naturalHeight * scale * factor),
      );
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.9),
      );
      if (blob && blob.size <= limit)
        return new File([blob], file.name + ".webp", { type: blob.type });
    }
    throw new Error("Choose a smaller photo or fewer references.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Allow room for the multipart envelope and the complete brief on Vercel.
export function uploadBudgets(sizes: number[], limit = 4000000) {
  const total = sizes.reduce((a, b) => a + b, 0);
  if (total <= limit) return sizes;
  return sizes.map((size) => Math.floor((limit * size) / total));
}
export async function addPhotos(
  form: FormData,
  key: "image" | "media",
  source: File,
  references: File[],
) {
  const files = [source, ...references];
  const budgets = uploadBudgets(files.map((f) => f.size));
  for (const [index, file] of files.entries()) {
    const copy =
      file.size >
      (process.env.NEXT_PUBLIC_STUDIO_VERCEL === "1"
        ? budgets[index]
        : 4_000_000)
        ? await prepareReference(
            file,
            process.env.NEXT_PUBLIC_STUDIO_VERCEL === "1"
              ? budgets[index]
              : 4_000_000,
          )
        : file;
    form.append(index ? "reference" : key, copy);
  }
}
