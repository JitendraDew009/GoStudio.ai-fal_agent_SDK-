import type { GeneratedMedia } from "@/types/generation";

export class TerminalJobError extends Error {}
export type GenerationResult = {
  requestId: string;
  status: "queued" | "generating" | "completed";
  message: string;
  media: GeneratedMedia | null;
};

// Retrieve an existing generation
export async function fetchGenerationResult(
  requestId: string,
  signal?: AbortSignal,
): Promise<GenerationResult> {
  const id = requestId.trim();

  if (!id) {
    throw new Error("Request ID is required.");
  }

  const response = await fetch(
    `/api/generate/status?requestId=${encodeURIComponent(id)}`,
    {
      method: "POST",
      cache: "no-store",
      signal,
    },
  );

  const result = await response.json().catch(() => null);

  if (response.status === 410)
    throw new TerminalJobError(
      result?.error ?? "The job ended. Start a new edit.",
    );
  if (!response.ok || !result?.success) {
    throw new Error(result?.error ?? "Unable to retrieve generation.");
  }

  if (result.requestId !== id) {
    throw new Error("Unexpected generation response.");
  }

  // Handle pending generation
  if (result.status === "queued" || result.status === "generating") {
    return {
      requestId: id,
      status: result.status,
      message: result.message,
      media: null,
    };
  }

  // Validate real generation result
  if (
    result.status !== "completed" ||
    result.provider !== "fal" ||
    result.mock !== false
  ) {
    throw new Error("Invalid generation result.");
  }

  const image = result.generatedMedia?.[0];

  if (image?.type !== "image" || typeof image.url !== "string") {
    throw new Error("Generated image is missing.");
  }

  const imageUrl = new URL(image.url);

  if (
    imageUrl.protocol !== "https:" ||
    imageUrl.username ||
    imageUrl.password ||
    !imageUrl.hostname.endsWith(".fal.media")
  ) {
    throw new Error("Unexpected generated image URL.");
  }

  // Download image for persistent browser storage
  const imageResponse = await fetch(imageUrl.href, {
    signal,
    credentials: "omit",
  });

  if (!imageResponse.ok) {
    throw new Error("Unable to download generated image.");
  }

  const blob = await imageResponse.blob();

  if (
    blob.size === 0 ||
    !["image/png", "image/jpeg", "image/webp"].includes(blob.type)
  ) {
    throw new Error("Invalid generated image file.");
  }

  const media: GeneratedMedia = {
    id,
    type: "image",
    provider: "fal",
    blob,
    mimeType: blob.type,
    fileName: "product-studio-" + id + "." + blob.type.split("/")[1],
    createdAt: new Date().toISOString(),
  };

  return {
    requestId: id,
    status: "completed",
    message: result.message,
    media,
  };
}
