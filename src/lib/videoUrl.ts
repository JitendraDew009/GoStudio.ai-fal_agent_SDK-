const MAX_VIDEO_SIZE = 4_000_000;

const ALLOWED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
];

export async function importVideoFromUrl(
  input: string,
  signal?: AbortSignal
): Promise<File> {
  const trimmedUrl = input.trim();

  if (!trimmedUrl) {
    throw new Error("Please enter a video URL.");
  }

  let url: URL;

  try {
    url = new URL(trimmedUrl);
  } catch {
    throw new Error("Please enter a valid URL.");
  }

  // Validate URL protocol
  if (url.protocol !== "https:") {
    throw new Error(
      "Only HTTPS video URLs are supported."
    );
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
    throw new Error(
      "Unable to access this video. Try another direct URL."
    );
  }

  if (!response.ok) {
    throw new Error(
      "Could not download the video."
    );
  }

  // Validate content type
  const contentType =
    response.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase() ?? "";

  if (!ALLOWED_VIDEO_TYPES.includes(contentType)) {
    await response.body?.cancel();

    throw new Error(
      "The URL must point to an MP4 or WebM video."
    );
  }

  // Check declared file size
  const contentLength = Number(
    response.headers.get("content-length")
  );

  if (contentLength > MAX_VIDEO_SIZE) {
    await response.body?.cancel();

    throw new Error(
      "Video must be 4 MB or smaller."
    );
  }

  if (!response.body) {
    throw new Error("Video data is unavailable.");
  }

  // Download with actual size validation
  const reader = response.body.getReader();

  const chunks: ArrayBuffer[] = [];

  let totalSize = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalSize += value.byteLength;

      if (totalSize > MAX_VIDEO_SIZE) {
        await reader.cancel();

        throw new Error(
          "Video must be 4 MB or smaller."
        );
      }

      chunks.push(new Uint8Array(value).buffer);
    }
  } finally {
    reader.releaseLock();
  }

  if (totalSize === 0) {
    throw new Error("The video is empty.");
  }

  const blob = new Blob(chunks, {
    type: contentType,
  });

  const extension =
    contentType === "video/mp4" ? "mp4" : "webm";

  const fileName =
    `imported-video-${Date.now()}.${extension}`;

  return new File([blob], fileName, {
    type: contentType,
    lastModified: Date.now(),
  });
}