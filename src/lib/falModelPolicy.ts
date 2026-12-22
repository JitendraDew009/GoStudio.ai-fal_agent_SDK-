// Employer-approved generation models
export const ALLOWED_MODELS = [
  "fal-ai/flux/schnell",
  "fal-ai/flux/dev",
  "google/nano-banana-2.1",
  "openai/gpt-image-2",
  "google/nano-banana-2.1/edit",
  "openai/gpt-image-2/edit",
] as const;

export type AllowedModel =
  (typeof ALLOWED_MODELS)[number];

// Models approved for image editing
export const IMAGE_EDIT_MODELS = [
  "google/nano-banana-2.1/edit",
  "openai/gpt-image-2/edit",
] as const;

export type ImageEditModel =
  (typeof IMAGE_EDIT_MODELS)[number];

// Default candidate for product image editing
export const DEFAULT_IMAGE_EDIT_MODEL: ImageEditModel =
  "google/nano-banana-2.1/edit";

// Check whether a model is permitted
export function isAllowedModel(
  model: string
): model is AllowedModel {
  return ALLOWED_MODELS.some(
    (allowed) => allowed === model
  );
}

// Check whether a model supports our editing workflow
export function isImageEditModel(
  model: string
): model is ImageEditModel {
  return IMAGE_EDIT_MODELS.some(
    (allowed) => allowed === model
  );
}

// Reject unsupported image editing models
export function validateImageEditModel(
  model: string
): ImageEditModel {
  if (!isImageEditModel(model)) {
    throw new Error(
      "This image editing model is not permitted."
    );
  }

  return model;
}

// Prepare an approved image-editing plan step
export function buildImageEditPlanStep(
  instruction: string
) {
  const label = instruction.trim();

  if (!label) {
    throw new Error(
      "Image editing instructions are required."
    );
  }

  if (label.length > 500) {
    throw new Error(
      "Plan step must be 500 characters or fewer."
    );
  }

  const endpointId = validateImageEditModel(
    DEFAULT_IMAGE_EDIT_MODEL
  );

  return {
    label,

    endpoint_id: endpointId,

    model_pinned: true,

    requires_approval: true,
  };
}