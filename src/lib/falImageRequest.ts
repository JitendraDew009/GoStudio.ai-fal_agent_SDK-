import type { Platform } from "@/types/creative";

import {
  DEFAULT_IMAGE_EDIT_MODEL,
  validateImageEditModel,
} from "./falModelPolicy";

// Supported aspect ratios
const aspectRatios = {
  Instagram: "4:5",
  Website: "16:9",
  Marketplace: "1:1",
} as const satisfies Record<Platform, string>;

export type ImageEditRequestInput = {
  prompt: string;
  imageUrl: string;
  platform: Platform;
  approved: boolean;
};

// Build a controlled image editing request
export function buildImageEditRequest(
  input: ImageEditRequestInput
) {
  if (input.approved !== true) {
    throw new Error("Generation approval is required.");
  }

  const prompt = input.prompt.trim();

  if (!prompt || prompt.length > 10000) {
    throw new Error("Invalid generation prompt.");
  }

  if (!Object.hasOwn(aspectRatios, input.platform)) {
    throw new Error("Unsupported platform.");
  }

  // Validate image URL
  const url = new URL(input.imageUrl);

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password
  ) {
    throw new Error("Invalid image URL.");
  }

  // Restrict execution to the configured endpoint
  const endpoint = validateImageEditModel(
    DEFAULT_IMAGE_EDIT_MODEL
  );

  if (endpoint !== "google/nano-banana-2.1/edit") {
    throw new Error("Unexpected generation model.");
  }

  return {
    endpoint,

    input: {
      prompt,

      image_urls: [url.href],

      num_images: 1,

      aspect_ratio: aspectRatios[input.platform],

      resolution: "1K" as const,

      output_format: "png" as const,

      limit_generations: true,

      enable_web_search: false,

      thinking_level: "minimal" as const,
    },
  };
}