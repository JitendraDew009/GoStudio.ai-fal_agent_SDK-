import { getFalClient } from "@/lib/falClient";

const allowedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const maxImageSize = 10 * 1024 * 1024;

export type UploadedProductImage = {
  url: string;
  name: string;
  type: string;
  size: number;
};

// Validate product image before uploading
function validateProductImage(file: File): void {
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("A valid product image is required.");
  }

  if (!allowedImageTypes.includes(file.type)) {
    throw new Error(
      "Only JPG, PNG and WebP images are allowed."
    );
  }

  if (file.size > maxImageSize) {
    throw new Error(
      "Image must be 10 MB or smaller."
    );
  }
}

// Upload product image to fal storage
export async function uploadProductImage(
  file: File
): Promise<UploadedProductImage> {
  validateProductImage(file);

  const client = getFalClient();

  const imageUrl = await client.storage.upload(file);

  if (!imageUrl || typeof imageUrl !== "string") {
    throw new Error("Image upload failed.");
  }

  const parsedUrl = new URL(imageUrl);

  if (parsedUrl.protocol !== "https:") {
    throw new Error("Invalid image URL received.");
  }

  return {
    url: imageUrl,
    name: file.name,
    type: file.type,
    size: file.size,
  };
}