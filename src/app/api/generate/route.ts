import { readReferences } from "@/lib/references";
import { buildFalGenerationRequest } from "@/lib/falRequestBuilder";

import {
  submitImageEdit,
  validateImageExecutionPermission,
} from "@/lib/falImageExecution";

import {
  reserveGeneration,
  isValidOperationId,
} from "@/lib/generationGuard";

import {
  getOrCreateGenerationSession,
} from "@/lib/generationSession";

import {
  registerGeneration,
} from "@/lib/generationTracker";

import { uploadProductImage } from "@/lib/falStorage";

import type { Platform } from "@/types/creative";
import { requireDemoAuth } from "@/lib/demoAuth";

import {
  getTrackedGenerationCountForOwner,
} from "@/lib/generationTracker";

const allowedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const allowedVideoTypes = [
  "video/mp4",
  "video/webm",
];

const platforms: Platform[] = [
  "Instagram",
  "Website",
  "Marketplace",
];

const MAX_FILE_SIZE = 4_000_000;
const MAX_PROMPT_LENGTH = 10000;

async function isValidImageContent(
  media: File
): Promise<boolean> {
  const bytes = new Uint8Array(
    await media.slice(0, 12).arrayBuffer()
  );

  const jpeg =
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;

  const png =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;

  const webp =
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";

  return jpeg || png || webp;
}

export async function POST(request: Request) {
  if (!(await requireDemoAuth())) {
    return Response.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }
  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return Response.json(
      { error: "Unable to read form data." },
      { status: 400 }
    );
  }

  const prompt = formData.get("prompt");
  const media = formData.get("media");
  const approved = formData.get("approved");

  const mode = formData.get("mode") ?? "mock";
  const platform = formData.get("platform");
  const operationId = formData.get("operationId");

  // Validate execution mode
  if (mode !== "mock" && mode !== "live") {
    return Response.json(
      { error: "Invalid generation mode." },
      { status: 400 }
    );
  }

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

  // Validate media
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

  const isImage = allowedImageTypes.includes(
    media.type
  );

  const isVideo = allowedVideoTypes.includes(
    media.type
  );

  if (!isImage && !isVideo) {
    return Response.json(
      { error: "Unsupported media format." },
      { status: 415 }
    );
  }

  if (isImage && !(await isValidImageContent(media))) {
    return Response.json(
      { error: "The uploaded image content is invalid." },
      { status: 400 }
    );
  }

  const references=await readReferences(formData);
  if(!references) return Response.json({error:"Invalid visual references."},{status:400});

  const mediaType = isImage ? "image" : "video";

  // Mock generation
  if (mode === "mock") {
    try {
      const requestId = crypto.randomUUID();
      const ownerId =
        await getOrCreateGenerationSession();

      if (process.env.NODE_ENV === "development") {
        registerGeneration(requestId, ownerId);
      }
      const preparedRequest = buildFalGenerationRequest({
        conversationId: `mock-${requestId}`,
        prompt: prompt.trim(),
        mediaUrl: "https://example.com/mock-media",
        mediaType,
        mimeType: media.type,
      });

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

  // Block hosted live generation until authentication
  // and usage controls are implemented
  if (process.env.NODE_ENV !== "development") {
    return Response.json(
      {
        error: "Live generation is unavailable.",
      },
      { status: 403 }
    );
  }

  // Restrict development requests to the local app
  const origin = request.headers.get("origin");

  if (
    origin !== "http://localhost:3000" &&
    origin !== "http://127.0.0.1:3000"
  ) {
    return Response.json(
      { error: "Unauthorized request origin." },
      { status: 403 }
    );
  }

  // Candidate key supports image generation only
  if (!isImage) {
    return Response.json(
      {
        error: "Live video generation is unavailable.",
      },
      { status: 400 }
    );
  }

  // Validate creative platform
  const selectedPlatform = platforms.find(
    (item) => item === platform
  );

  if (!selectedPlatform) {
    return Response.json(
      { error: "Invalid target platform." },
      { status: 400 }
    );
  }

  // Check permissions before uploading any media
  try {
    validateImageExecutionPermission(true);
  } catch {
    return Response.json(
      {
        error: "Live image generation is disabled.",
      },
      { status: 403 }
    );
  }
  // Associate generation with browser session
      const ownerId =
        await getOrCreateGenerationSession();

  if (getTrackedGenerationCountForOwner(ownerId) >= 1) {
    return Response.json(
      {
        error:
          "A paid generation is already active or recently tracked. Wait before starting another.",
        code: "ACTIVE_GENERATION",
      },
      { status: 429 }
    );
  }
  // Validate live generation operation ID
if (
  typeof operationId !== "string" ||
  !isValidOperationId(operationId)
) {
  return Response.json(
    {
      error: "A valid generation operation ID is required.",
    },
    { status: 400 }
  );
}

// Prevent duplicate paid submissions
try {
  const reserved = await reserveGeneration(
    operationId
  );

  if (!reserved) {
    return Response.json(
      {
        error:
          "This generation request has already been submitted.",
        code: "DUPLICATE_GENERATION",
      },
      { status: 409 }
    );
  }
} catch {
  return Response.json(
    {
      error:
        "Unable to verify generation request safety.",
    },
    { status: 503 }
  );
}

  // Upload original product image
  let uploadedImage;
  let referenceUrls:string[];

  try {
    referenceUrls=await Promise.all(references.map(async file=>(await uploadProductImage(file,crypto.randomUUID())).url));
    uploadedImage = await uploadProductImage(
      media,
      crypto.randomUUID()
    );
  } catch {
    return Response.json(
      {
        error: "Unable to upload product image.",
      },
      { status: 502 }
    );
  }

  // Submit image generation
  try {
    const generation = await submitImageEdit({
      prompt: prompt.trim(),
      imageUrl: uploadedImage.url,
      referenceUrls,
      platform: selectedPlatform,
      approved: true,
    });

    registerGeneration(
        generation.requestId,
        ownerId,
        "fal"
      );

    return Response.json(
      {
        success: true,
        requestId: generation.requestId,
        status: "queued",
        provider: "fal",
        mock: false,

        message:
          "Your advertisement request has been submitted.",

        generatedMedia: [],
      },
      { status: 202 }
    );
  } catch {
    return Response.json(
      {
        error:
          "Generation submission could not be confirmed. Check existing requests before retrying.",
      },
      { status: 502 }
    );
  }
}