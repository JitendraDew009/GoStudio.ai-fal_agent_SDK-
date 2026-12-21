import { buildFalGenerationRequest } from "@/lib/falRequestBuilder";

const allowedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const allowedVideoTypes = [
  "video/mp4",
  "video/webm",
];

const MAX_FILE_SIZE = 4_000_000;

const MAX_PROMPT_LENGTH = 10000;

export async function POST(request: Request) {
  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return Response.json(
      { error: "Unable to read form data." },
      { status: 400 }
    );
  }

  // Read generation request
  const prompt = formData.get("prompt");
  const media = formData.get("media");
  const approved = formData.get("approved");

  // Validate approval
  if (approved !== "true") {
    return Response.json(
      { error: "Generation approval is required." },
      { status: 400 }
    );
  }

  // Validate prompt
  if (
    typeof prompt !== "string" ||
    !prompt.trim()
  ) {
    return Response.json(
      { error: "Generation prompt is required." },
      { status: 400 }
    );
  }

  if (prompt.trim().length > MAX_PROMPT_LENGTH) {
    return Response.json(
      { error: "Generation prompt is too long." },
      { status: 400 }
    );
  }

  // Validate uploaded media
  if (!(media instanceof File) || media.size === 0) {
    return Response.json(
      { error: "A valid media file is required." },
      { status: 400 }
    );
  }

  if (media.size > MAX_FILE_SIZE) {
    return Response.json(
      { error: "File must be 4 MB or smaller." },
      { status: 413 }
    );
  }

  // Detect supported media type
  const isImage = allowedImageTypes.includes(media.type);

  const isVideo = allowedVideoTypes.includes(media.type);

  if (!isImage && !isVideo) {
    return Response.json(
      { error: "Unsupported media format." },
      { status: 415 }
    );
  }

  const mediaType = isImage ? "image" : "video";

  // Keep live execution disabled in this milestone
  if (process.env.FAL_AGENT_MODE === "live") {
    return Response.json(
      {
        error: "Live generation is not enabled yet.",
      },
      { status: 503 }
    );
  }

  try {
    const requestId = crypto.randomUUID();

    // Validate SDK request structure locally
    const preparedRequest = buildFalGenerationRequest({
      conversationId: `mock-${requestId}`,

      prompt: prompt.trim(),

      mediaUrl: "https://example.com/mock-media",

      mediaType,

      mimeType: media.type,
    });

    // Return mock generation acknowledgement
    return Response.json({
      success: true,

      requestId,

      status: "ready",

      provider: "local",

      mock: true,

      message:
        "Generation request validated successfully. No AI media has been generated.",

      media: {
        name: media.name,
        type: media.type,
        size: media.size,
        mediaType,
      },

      requestPrepared: Boolean(preparedRequest),

      generatedMedia: [],
    });
  } catch {
    return Response.json(
      {
        error: "Unable to prepare generation request.",
      },
      { status: 500 }
    );
  }
}