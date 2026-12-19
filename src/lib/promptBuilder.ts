import type {
  CreativeBrief,
  Platform,
  VisualStyle,
} from "../types/creative";

// Platform-specific creative guidance
const platformInstructions: Record<Platform, string> = {
  Instagram:
    "Create a visually engaging composition suitable for an Instagram feed with a clear focal point.",

  Website:
    "Create a polished website hero image with balanced composition and space for marketing content.",

  Marketplace:
    "Create a clean product listing image with a neutral background and clearly visible product details.",
};

// Style-specific creative guidance
const styleInstructions: Record<VisualStyle, string> = {
  Premium:
    "Use refined lighting, elegant materials, rich tones and a sophisticated composition.",

  Minimal:
    "Use a clean composition, minimal props, balanced spacing and soft lighting.",

  Lifestyle:
    "Show the product in a natural real-life setting with realistic lighting and context.",
};

// Build generation instructions
export function buildGenerationPrompt(
  brief: CreativeBrief
): string {
  if (
    !brief.prompt.trim() ||
    !brief.platform ||
    !brief.style
  ) {
    throw new Error("Creative brief is incomplete.");
  }

  const instructions = [
    "Create a professional product advertisement using the supplied product image.",

    `User request: ${brief.prompt.trim()}`,

    `Target platform: ${brief.platform}`,

    `Visual style: ${brief.style}`,

    "Prioritize the selected platform and visual style if earlier instructions conflict.",

    platformInstructions[brief.platform],

    styleInstructions[brief.style],
  ];

  if (brief.preserveProduct) {
    instructions.push(
      "Preserve the original product shape, packaging, colors, brand logo and label as faithfully as possible."
    );
  }

  instructions.push(
    "Avoid distracting elements and unnecessary text.",
    "Keep the product clearly visible."
  );

  return instructions.join("\n\n");
}