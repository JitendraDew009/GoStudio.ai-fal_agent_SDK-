import { getFalClient } from "./falClient";

import {
  buildImageEditRequest,
  type ImageEditRequestInput,
} from "./falImageRequest";

import {
  validateGenerationPermission,
} from "./falGeneration";

const IMAGE_EDIT_ENDPOINT =
  "google/nano-banana-2.1/edit";

// Validate direct execution permission
function validateExecutionPermission(
  approved: boolean
): void {
  validateGenerationPermission(approved);

  if (
    process.env.FAL_DIRECT_EDIT_ENABLED !== "true"
  ) {
    throw new Error(
      "Direct image editing is disabled."
    );
  }
}

// Submit an approved image editing request
export async function submitImageEdit(
  input: ImageEditRequestInput
) {
  validateExecutionPermission(input.approved);

  const request = buildImageEditRequest(input);

  // Verify approved endpoint
  if (request.endpoint !== IMAGE_EDIT_ENDPOINT) {
    throw new Error("Unauthorized generation model.");
  }

  const client = getFalClient();

  const response = await client.queue.submit(
    IMAGE_EDIT_ENDPOINT,
    {
      input: request.input,
    }
  );

  if (!response.request_id) {
    throw new Error(
      "Generation request ID is missing."
    );
  }

  return {
    requestId: response.request_id,
    endpoint: IMAGE_EDIT_ENDPOINT,
    provider: "fal" as const,
  };
}

// Check an existing generation request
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