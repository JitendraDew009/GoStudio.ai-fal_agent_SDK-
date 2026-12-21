const MAX_IMAGE_SIZE = 4_000_000;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

// Convert a remote image into a File object
export async function importImageFromUrl(
  input: string,
  signal?: AbortSignal
): Promise<File> {
  const trimmedUrl = input.trim();

  if (!trimmedUrl) {
    throw new Error("Please enter an image URL.");
  }

  let url: URL;

  try {
    url = new URL(trimmedUrl);
  } catch {
    throw new Error("Please enter a valid URL.");
  }

  // Only allow HTTPS image URLs
  if (url.protocol !== "https:") {
    throw new Error("Only HTTPS image URLs are supported.");
  }

  if (url.username || url.password) {
    throw new Error(
      "URLs containing credentials are not supported."
    );
  }

  let response: Response;

  try {
    response = await fetch(url.href, {
      method: "GET",
      mode: "cors",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal,
    });
  } catch {
    if (signal?.aborted) {
      throw new Error("Image import was cancelled.");
    }

    throw new Error(
      "Could not access this image. Try another direct image URL or upload the file."
    );
  }

  if (!response.ok) {
    throw new Error(
      "Could not download the image from this URL."
    );
  }

  const contentType =
    response.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase() ?? "";

  // Validate image format
  if (!ALLOWED_IMAGE_TYPES.includes(contentType)) {
    await response.body?.cancel();

    throw new Error(
      "The URL must point to a JPG, PNG or WebP image."
    );
  }

  const contentLength = Number(
    response.headers.get("content-length")
  );

  if (contentLength > MAX_IMAGE_SIZE) {
    await response.body?.cancel();

    throw new Error(
      "Image must be 4 MB or smaller."
    );
  }

  if (!response.body) {
    throw new Error("Image data is unavailable.");
  }

  // Read image with a download size limit
  const reader = response.body.getReader();

  const chunks: ArrayBuffer[] = [];

  let totalSize = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalSize += value.byteLength;

      if (totalSize > MAX_IMAGE_SIZE) {
        await reader.cancel();

        throw new Error(
          "Image must be 4 MB or smaller."
        );
      }

      chunks.push(new Uint8Array(value).buffer);
    }
  } finally {
    reader.releaseLock();
  }

  if (totalSize === 0) {
    throw new Error("The image is empty.");
  }

  const blob = new Blob(chunks, {
    type: contentType,
  });

  // Verify that the browser can decode the image
  try {
    const bitmap = await createImageBitmap(blob);

    bitmap.close();
  } catch {
    throw new Error(
      "The downloaded image is invalid or corrupted."
    );
  }

  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };

  const extension = extensions[contentType];

  const fileName = `imported-product-${Date.now()}.${extension}`;

  return new File([blob], fileName, {
    type: contentType,
    lastModified: Date.now(),
  });
}