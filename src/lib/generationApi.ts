import type { Platform } from "@/types/creative";

// Supported execution modes
export type GenerationMode = "mock" | "live";

// Generation request
export type GenerationApiInput = {
  prompt: string;
  media: File;
  references?:File[];
  approved: boolean;
  platform?: Platform;
  mode?: GenerationMode;
  operationId?: string;
  signal?: AbortSignal;
};

// Mock generation response
export type MockGenerationResponse = {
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

// Real generation response
export type LiveGenerationResponse = {
  success: true;
  requestId: string;
  status: "queued";
  provider: "fal";
  mock: false;
  message: string;
  generatedMedia: [];
};

// Combined generation response
export type GenerationApiResponse =
  | MockGenerationResponse
  | LiveGenerationResponse;

// Supported platforms
const supportedPlatforms: Platform[] = [
  "Instagram",
  "Website",
  "Marketplace",
];

// Supported image formats
const imageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

// Supported local video formats
const videoTypes = [
  "video/mp4",
  "video/webm",
];

// Submit generation request
export async function submitGenerationRequest(
  input: GenerationApiInput
): Promise<GenerationApiResponse> {
  const prompt = input.prompt.trim();

  // Default to mock mode
  const mode = input.mode ?? "mock";

  // Validate user approval
  if (input.approved !== true) {
    throw new Error(
      "Please approve generation before continuing."
    );
  }

  // Validate execution mode
  if (mode !== "mock" && mode !== "live") {
    throw new Error("Invalid generation mode.");
  }

  // Validate prompt
  if (!prompt) {
    throw new Error(
      "Generation prompt is required."
    );
  }

  if (prompt.length > 10000) {
    throw new Error(
      "Generation prompt is too long."
    );
  }

  // Validate media
  if (
    !(input.media instanceof File) ||
    input.media.size === 0
  ) {
    throw new Error(
      "A valid media file is required."
    );
  }

  // Vercel-compatible file limit
  if (input.media.size > 4_000_000) {
    throw new Error(
      "File must be 4 MB or smaller."
    );
  }

  const isImage = imageTypes.includes(
    input.media.type
  );

  const isVideo = videoTypes.includes(
    input.media.type
  );

  if (!isImage && !isVideo) {
    throw new Error("Unsupported media format.");
  }

  // Company-provided key supports image models only
  if (mode === "live" && !isImage) {
    throw new Error(
      "Live generation currently supports images only."
    );
  }

  // Require platform for live generation
  if (
    mode === "live" &&
    (
      !input.platform ||
      !supportedPlatforms.includes(input.platform)
    )
  ) {
    throw new Error(
      "Please select a valid target platform."
    );
  }
  // Require an operation ID for live generation
    if (
    mode === "live" &&
    !input.operationId?.trim()
    ) {
    throw new Error(
        "Generation operation ID is required."
    );
    }
  // Prepare multipart request
  const formData = new FormData();

  formData.append("prompt", prompt);
  formData.append("media", input.media);
  formData.append("approved", "true");
  formData.append("mode", mode);
  for(const file of input.references??[])formData.append("reference",file);
 
 // form data
  if (input.operationId) {
  formData.append(
    "operationId",
    input.operationId
  );
    }   

  if (input.platform) {
    formData.append("platform", input.platform);
  }

  let response: Response;

  try {
    response = await fetch("/api/generate", {
      method: "POST",
      body: formData,
      signal: input.signal,
      cache: "no-store",
    });
  } catch (error) {
    if (input.signal?.aborted) {
      throw error;
    }

    if (mode === "live") {
      throw new Error(
        "Submission could not be confirmed. Check existing requests before trying again."
      );
    }

    throw new Error(
      "Unable to connect to the server. Please try again."
    );
  }
  // Handle duplicate generation
    if (response.status === 409) {
    throw new Error(
        "This request was already submitted. Check your generation history before trying again."
    );
    }

  // Handle oversized uploads
  if (response.status === 413) {
    throw new Error(
      "File must be 4 MB or smaller."
    );
  }

  // Parse response
  const result = await response.json().catch(
    () => null
  );

  if (!response.ok) {
    throw new Error(
      typeof result?.error === "string"
        ? result.error
        : "Generation request failed."
    );
  }

  // Validate shared response fields
  if (
    result?.success !== true ||
    typeof result.requestId !== "string" ||
    !result.requestId.trim() ||
    typeof result.message !== "string" ||
    !Array.isArray(result.generatedMedia) ||
    result.generatedMedia.length !== 0
  ) {
    throw new Error(
      "Invalid generation response received."
    );
  }

  // Validate live response
  if (mode === "live") {
    if (
      response.status !== 202 ||
      result.status !== "queued" ||
      result.provider !== "fal" ||
      result.mock !== false
    ) {
      throw new Error(
        "Unexpected live generation response."
      );
    }

    return {
      success: true,
      requestId: result.requestId,
      status: "queued",
      provider: "fal",
      mock: false,
      message: result.message,
      generatedMedia: [],
    };
  }

  // Validate mock response
  if (
    result.status !== "ready" ||
    result.provider !== "local" ||
    result.mock !== true ||
    result.requestPrepared !== true ||
    typeof result.media?.name !== "string" ||
    typeof result.media?.type !== "string" ||
    typeof result.media?.size !== "number" ||
    !["image", "video"].includes(
      result.media?.mediaType
    )
  ) {
    throw new Error(
      "Invalid mock generation response."
    );
  }

  return {
    success: true,
    requestId: result.requestId,
    status: "ready",
    provider: "local",
    mock: true,
    message: result.message,
    media: result.media,
    requestPrepared: true,
    generatedMedia: [],
  };
}