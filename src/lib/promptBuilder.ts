import { ratioFor, campaignName } from "./campaign";
import type {
  CreativeBrief,
  InstructionOverrides,
  Platform,
  VisualStyle,
} from "../types/creative";

import type { ConversationMessage } from "../types/conversation";

// Platform-specific creative guidance
const platformInstructions: Record<Platform, string> = {
  Facebook: "Create a clear Facebook campaign image with a strong focal point.",
  Instagram:
    "Create a visually engaging composition suitable for an Instagram feed or story with a clear focal point.",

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

// Extract follow-up instructions from conversation
export function extractRefinements(messages: ConversationMessage[]): string[] {
  const userMessages = messages
    .filter((message) => message.role === "user")
    .map((message) => message.content.trim())
    .filter((content) => content.length > 0);

  // First user message is already in the creative brief
  return userMessages.slice(1);
}

// Build generation instructions
export function buildGenerationPrompt(
  brief: CreativeBrief,
  refinements: string[] = [],
  mode: "create" | "edit" = "edit",
): string {
  if (!brief.prompt.trim() || !brief.platform || !brief.style) {
    throw new Error("Creative brief is incomplete.");
  }

  const validRefinements = refinements
    .map((instruction) => instruction.trim())
    .filter((instruction) => instruction.length > 0);

  const instructions = [
    mode === "create"
      ? "Create a new campaign image from the description. Do not invent product claims or extra text."
      : "Edit the supplied image. Keep the subject, framing and all details unchanged except where the user asks for changes.",

    `Original user request: ${brief.prompt.trim()}`,

    `Target platform: ${brief.platform}`,

    `Visual style: ${brief.style}`,

    "Output placement: " +
      campaignName(brief.platform, ratioFor(brief.platform, brief.ratio)),
    platformInstructions[brief.platform],

    styleInstructions[brief.style],
  ];

  // Include conversation refinements
  if (validRefinements.length > 0) {
    instructions.push("Additional user instructions in chronological order:");

    const refinementList = validRefinements
      .map((instruction, index) => `${index + 1}. ${instruction}`)
      .join("\n");

    instructions.push(refinementList);

    instructions.push(
      "Apply the latest refinements while retaining compatible earlier instructions.",
    );

    instructions.push(
      "If two refinements conflict, prioritize the most recent one.",
    );
  }

  // Preserve selected creative preferences
  instructions.push(
    "Prioritize the selected platform and visual style when other instructions conflict with them.",
  );

  // Product preservation
  if (mode === "edit" && brief.preserveProduct) {
    instructions.push(
      "Preserve the original product shape, packaging, colors, brand logo and label as faithfully as possible.",
    );

    instructions.push(
      "Do not replace the product or invent branding, labels or product claims.",
    );
  }

  // General quality instructions
  instructions.push(
    "Avoid distracting elements and unnecessary text.",
    "Keep the product clearly visible.",
    "Maintain a clear visual hierarchy.",
    "Use realistic lighting and consistent shadows.",
  );

  return instructions.join("\n\n");
}

export function buildDraftGenerationPrompt(
  brief: CreativeBrief,
  refinements: string[],
  overrides?: InstructionOverrides | null,
): string {
  return buildGenerationPrompt(
    overrides ? { ...brief, prompt: overrides.originalPrompt } : brief,
    overrides?.refinements ?? refinements,
  );
}

export function removeInstructionRefinement(
  refinements: string[],
  index: number,
): string[] {
  return refinements.filter((_, itemIndex) => itemIndex !== index);
}
