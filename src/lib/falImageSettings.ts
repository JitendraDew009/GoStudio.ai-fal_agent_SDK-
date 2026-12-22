import type { Platform } from "@/types/creative";

import {
  DEFAULT_IMAGE_EDIT_MODEL,
  validateImageEditModel,
} from "./falModelPolicy";

import type { getFalAgent } from "./falClient";

// Infer installed SDK types
type FalAgent = ReturnType<typeof getFalAgent>;

type FalAgentRequest = Parameters<
  FalAgent["responses"]["create"]
>[0];

type GenerationOverrides = NonNullable<
  NonNullable<
    FalAgentRequest["fal"]
  >["generation_settings_overrides"]
>;

type GenerationGroups = NonNullable<
  GenerationOverrides["groups"]
>;

type GenerationGroup = NonNullable<
  GenerationGroups[keyof GenerationGroups]
>;

// Platform-specific aspect ratios
const aspectRatios: Record<Platform, string> = {
  Instagram: "4:5",
  Website: "16:9",
  Marketplace: "1:1",
};

// Build model-specific image editing fields
export function buildImageEditSettings(
  platform: Platform
): GenerationGroup {
  const model = validateImageEditModel(
    DEFAULT_IMAGE_EDIT_MODEL
  );

  if (!Object.hasOwn(aspectRatios, platform)) {
    throw new Error("Unsupported platform.");
  }

  // These settings are specific to Nano Banana Edit
  if (model !== "google/nano-banana-2.1/edit") {
    throw new Error(
      "Image settings are unavailable for this model."
    );
  }

  return {
    model,

    fields: {
      num_images: {
        value: 1,
        sourceEndpointId: model,
        label: "Number of Images",
      },

      aspect_ratio: {
        value: aspectRatios[platform],
        sourceEndpointId: model,
        label: "Aspect Ratio",
      },

      resolution: {
        value: "1K",
        sourceEndpointId: model,
        label: "Resolution",
      },

      output_format: {
        value: "png",
        sourceEndpointId: model,
        label: "Output Format",
      },

      limit_generations: {
        value: true,
        sourceEndpointId: model,
        label: "Limit Generations",
      },

      enable_web_search: {
        value: false,
        sourceEndpointId: model,
        label: "Enable Web Search",
      },

      thinking_level: {
        value: "minimal",
        sourceEndpointId: model,
        label: "Thinking Level",
      },
    },
  };
}