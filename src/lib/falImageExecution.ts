import { getFalClient } from "./falClient";

import {
  buildImageEditRequest,
  type ImageEditRequestInput,
} from "./falImageRequest";

const IMAGE_EDIT_ENDPOINT = "google/nano-banana-2.1/edit";

export class SubmissionRejected extends Error {}

// Validate direct image generation permissions
export function validateImageExecutionPermission(approved: boolean): void {
  if (typeof window !== "undefined") {
    throw new Error("Server-side execution required.");
  }

  if (approved !== true) {
    throw new Error("Generation approval is required.");
  }

  if (
    process.env.VERCEL === "1" ||
    process.env.STUDIO_OFFLINE !== "false" ||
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
export async function submitImageEdit(input: ImageEditRequestInput) {
  validateImageExecutionPermission(input.approved);

  const request = buildImageEditRequest(input);

  if (
    request.endpoint !== IMAGE_EDIT_ENDPOINT &&
    request.endpoint !== "google/nano-banana-2.1"
  ) {
    throw new Error("Unauthorized generation model.");
  }

  const response = await fetch(`https://queue.fal.run/${request.endpoint}`, {
    method: "POST",

    headers: {
      Authorization: `Key ${process.env.FAL_KEY}`,
      "Content-Type": "application/json",
      "X-Fal-No-Retry": "1",
    },

    body: JSON.stringify(request.input),

    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    if ([401, 403].includes(response.status))
      throw new SubmissionRejected(
        "fal denied access. Check the API key and model permissions.",
      );
    if (response.status === 402)
      throw new SubmissionRejected(
        "fal declined the request. Check your available credits.",
      );
    if (response.status === 429)
      throw new SubmissionRejected(
        "fal is limiting requests. Wait before trying again.",
      );
    if ([400, 422].includes(response.status))
      throw new SubmissionRejected(
        "fal rejected the image instructions. Review the prompt and campaign format.",
      );
    throw new Error(`Image submission failed: ${response.status}`);
  }

  const result = await response.json();

  if (typeof result.request_id !== "string" || !result.request_id.trim()) {
    throw new Error("Generation request ID is missing.");
  }

  return {
    requestId: result.request_id as string,
    endpoint: request.endpoint,
    provider: "fal" as const,
  };
}

// Both routes share the same queue namespace. Poll the base model.
const QUEUE = "google/nano-banana-2.1";
export async function getImageEditStatus(requestId: string) {
  const id = requestId.trim();

  if (!id) {
    throw new Error("Request ID is required.");
  }

  const client = getFalClient();

  return client.queue.status(QUEUE, {
    requestId: id,
  });
}

// Retrieve completed generation
export async function getImageEditResult(requestId: string) {
  const id = requestId.trim();

  if (!id) {
    throw new Error("Request ID is required.");
  }

  const client = getFalClient();

  const result = await client.queue.result(QUEUE, {
    requestId: id,
  });

  return result.data;
}
