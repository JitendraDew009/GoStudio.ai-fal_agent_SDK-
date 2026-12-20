import { createHash } from "node:crypto";

import { getFalClient } from "@/lib/falClient";

const allowedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const maxImageSize = 10 * 1024 * 1024;

// Cache for 10 minutes
const CACHE_DURATION = 10 * 60 * 1000;

const MAX_CACHE_ENTRIES = 50;

export type UploadedProductImage = {
  url: string;
  name: string;
  type: string;
  size: number;
};

type CachedImage = {
  image: UploadedProductImage;
  expiresAt: number;
};

// Temporary server-side cache
const imageCache = new Map<string, CachedImage>();

// Validate product image
function validateProductImage(file: File): void {
  if (!(file instanceof File) || file.size === 0) {
    throw new Error(
      "A valid product image is required."
    );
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

// Create a unique identifier from image contents
async function createImageKey(
  file: File,
  conversationId: string
): Promise<string> {
  const buffer = await file.arrayBuffer();

  const hash = createHash("sha256")
    .update(Buffer.from(buffer))
    .digest("hex");

  return `${conversationId}:${hash}`;
}

// Remove expired cache entries
function cleanExpiredCache(): void {
  const now = Date.now();

  for (const [key, entry] of imageCache) {
    if (entry.expiresAt <= now) {
      imageCache.delete(key);
    }
  }
}

// Upload or reuse an existing product image
export async function uploadProductImage(
  file: File,
  conversationId: string
): Promise<UploadedProductImage> {
  validateProductImage(file);

  cleanExpiredCache();

  const cacheKey = await createImageKey(
    file,
    conversationId
  );

  const cached = imageCache.get(cacheKey);

  // Reuse existing image URL
  if (cached && cached.expiresAt > Date.now()) {
    return {
      ...cached.image,
      name: file.name,
    };
  }

  // Upload new image
  const client = getFalClient();

  const imageUrl = await client.storage.upload(file);

  if (!imageUrl || typeof imageUrl !== "string") {
    throw new Error("Image upload failed.");
  }

  const parsedUrl = new URL(imageUrl);

  if (parsedUrl.protocol !== "https:") {
    throw new Error("Invalid image URL received.");
  }

  const uploadedImage: UploadedProductImage = {
    url: imageUrl,
    name: file.name,
    type: file.type,
    size: file.size,
  };

  // Limit cache size
  if (imageCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = imageCache.keys().next().value;

    if (oldestKey !== undefined) {
      imageCache.delete(oldestKey);
    }
  }

  // Store image reference
  imageCache.set(cacheKey, {
    image: uploadedImage,
    expiresAt: Date.now() + CACHE_DURATION,
  });

  return uploadedImage;
}