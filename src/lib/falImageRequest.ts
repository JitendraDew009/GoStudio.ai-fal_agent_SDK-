import { MAX_REFERENCES, finalPrompt } from "./references";
import type { Platform } from "@/types/creative";

import {
  DEFAULT_IMAGE_EDIT_MODEL,
  validateImageEditModel,
} from "./falModelPolicy";

import { formats, ratioFor, type Ratio } from "./campaign";
export type ImageEditRequestInput = {
  prompt: string;
  imageUrl: string | null;
  referenceUrls?: string[];
  platform: Platform;
  ratio?: Ratio;
  approved: boolean;
};

// Build a controlled image editing request
export function buildImageEditRequest(input: ImageEditRequestInput) {
  if (input.approved !== true) {
    throw new Error("Generation approval is required.");
  }

  const references = input.referenceUrls ?? [];
  if (references.length > MAX_REFERENCES)
    throw new Error("Too many references.");
  const prompt = finalPrompt(input.prompt, references.length);

  if (!input.prompt.trim() || prompt.length > 10000) {
    throw new Error("Invalid generation prompt.");
  }

  if (
    !Object.hasOwn(formats, input.platform) ||
    (input.ratio && ratioFor(input.platform, input.ratio) !== input.ratio)
  ) {
    throw new Error("Unsupported platform.");
  }

  const options = {
    prompt,
    num_images: 1,
    aspect_ratio: ratioFor(input.platform, input.ratio),
    resolution: "1K" as const,
    output_format: "png" as const,
    limit_generations: true,
    enable_web_search: false,
    thinking_level: "minimal" as const,
  };
  if (input.imageUrl === null) {
    if (references.length || prompt.length < 3)
      throw new Error("Text generation needs a description and no photos.");
    return {
      endpoint: "google/nano-banana-2.1" as const,
      input: options as typeof options & { image_urls?: never },
    };
  }

  // Validate image URL
  const url = new URL(input.imageUrl);

  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Invalid image URL.");
  }

  // Restrict execution to the configured endpoint
  const endpoint = validateImageEditModel(DEFAULT_IMAGE_EDIT_MODEL);

  if (endpoint !== "google/nano-banana-2.1/edit") {
    throw new Error("Unexpected generation model.");
  }

  return {
    endpoint,

    input: {
      ...options,
      image_urls: [
        url.href,
        ...references.map((value) => {
          const reference = new URL(value);
          if (
            reference.protocol !== "https:" ||
            reference.username ||
            reference.password
          )
            throw new Error("Invalid reference URL.");
          return reference.href;
        }),
      ],
    },
  };
}
