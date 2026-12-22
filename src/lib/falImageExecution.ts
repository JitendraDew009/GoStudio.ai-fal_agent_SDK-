import { getFalClient } from "./falClient";

import {
  buildImageEditRequest,
  type ImageEditRequestInput,
} from "./falImageRequest";

const IMAGE_EDIT_ENDPOINT =
  "google/nano-banana-2.1/edit";

// Validate direct image generation permissions
export function validateImageExecutionPermission(
  approved: boolean
): void {
  if (typeof window !== "undefined") {
    throw new Error("Server-side execution required.");
  }

  if (approved !== true) {
    throw new Error("Generation approval is required.");
  }

  if (
    process.env.FAL_GENERATION_ENABLED !== "true" ||
    process.env.FAL_DIRECT_EDIT_ENABLED !== "true"
  ) {
    throw new Error("Image generation is disabled.");
  }

  if (!process.env.FAL_KEY) {
    throw new Error("Missing generation credentials.");
  }
}

// Submit an approved image editing request
export async function submitImageEdit(
  input: ImageEditRequestInput
) {
  validateImageExecutionPermission(input.approved);

  const request = buildImageEditRequest(input);

  if (request.endpoint !== IMAGE_EDIT_ENDPOINT) {
    throw new Error("Unauthorized generation model.");
  }

  const response = await fetch(
    `https://queue.fal.run/${IMAGE_EDIT_ENDPOINT}`,
    {
      method: "POST",

      headers: {
        Authorization: `Key ${process.env.FAL_KEY}`,
        "Content-Type": "application/json",
        "X-Fal-No-Retry": "1",
      },

      body: JSON.stringify(request.input),

      signal: AbortSignal.timeout(30000),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Image submission failed: ${response.status}`
    );
  }

  const result = await response.json();

  if (
    typeof result.request_id !== "string" ||
    !result.request_id.trim()
  ) {
    throw new Error("Generation request ID is missing.");
  }

  return {
    requestId: result.request_id as string,
    endpoint: IMAGE_EDIT_ENDPOINT,
    provider: "fal" as const,
  };
}

// Retrieve generation status
export async function getImageEditStatus(
  requestId: string
) {
  const id = requestId.trim();

  if (!id) {
    throw new Error("Request ID is required.");
  }

  const client = getFalClient();

  return client.queue.status(
    IMAGE_EDIT_ENDPOINT,
    {
      requestId: id,
    }
  );
}

// Retrieve completed generation
export async function getImageEditResult(
  requestId: string
) {
  const id = requestId.trim();

  if (!id) {
    throw new Error("Request ID is required.");
  }

  const client = getFalClient();

  const result = await client.queue.result(
    IMAGE_EDIT_ENDPOINT,
    {
      requestId: id,
    }
  );

  return result.data;
}