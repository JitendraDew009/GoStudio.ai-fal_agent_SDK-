// Generation API request
export type GenerationApiInput = {
  prompt: string;
  media: File;
  approved: boolean;
  signal?: AbortSignal;
};

// Generation API response
export type GenerationApiResponse = {
  success: true;
  requestId: string;
  status: "ready";
  provider: "local";
  mock: true;
  message: string;

  media: {
    name: string;
    type: string;
    size: number;
    mediaType: "image" | "video";
  };

  requestPrepared: true;
  generatedMedia: [];
};

// Submit generation request to the backend
export async function submitGenerationRequest(
  input: GenerationApiInput
): Promise<GenerationApiResponse> {
  const prompt = input.prompt.trim();

  // Validate approval
  if (!input.approved) {
    throw new Error(
      "Please approve generation before continuing."
    );
  }

  // Validate prompt
  if (!prompt) {
    throw new Error("Generation prompt is required.");
  }

  if (prompt.length > 10000) {
    throw new Error("Generation prompt is too long.");
  }

  // Validate media
  if (
    !(input.media instanceof File) ||
    input.media.size === 0
  ) {
    throw new Error("A valid media file is required.");
  }

  if (input.media.size > 4_000_000) {
    throw new Error("File must be 4 MB or smaller.");
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "video/mp4",
    "video/webm",
  ];

  if (!allowedTypes.includes(input.media.type)) {
    throw new Error("Unsupported media format.");
  }

  // Prepare multipart request
  const formData = new FormData();

  formData.append("prompt", prompt);
  formData.append("media", input.media);
  formData.append("approved", String(input.approved));

  // Submit request
  let response: Response;

  try {
    response = await fetch("/api/generate", {
      method: "POST",
      body: formData,
      signal: input.signal,
    });
  } catch (error) {
    if (input.signal?.aborted) {
      throw error;
    }

    throw new Error(
      "Unable to connect to the server. Please try again."
    );
  }

  // Handle oversized requests
  if (response.status === 413) {
    throw new Error("File must be 4 MB or smaller.");
  }

  // Parse server response
  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      typeof result?.error === "string"
        ? result.error
        : "Generation request failed."
    );
  }

  // Validate successful mock response
  if (
    result?.success !== true ||
    typeof result.requestId !== "string" ||
    !result.requestId.trim() ||
    result.status !== "ready" ||
    result.provider !== "local" ||
    result.mock !== true ||
    result.requestPrepared !== true ||
    typeof result.message !== "string" ||
    typeof result.media?.name !== "string" ||
    typeof result.media?.type !== "string" ||
    typeof result.media?.size !== "number" ||
    !["image", "video"].includes(result.media?.mediaType) ||
    !Array.isArray(result.generatedMedia) ||
    result.generatedMedia.length !== 0
  ) {
    throw new Error(
      "Invalid generation response received."
    );
  }

  return result;
}