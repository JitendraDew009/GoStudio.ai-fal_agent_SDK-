import type { getFalAgent } from "./falClient";

// Infer request type from installed SDK
type FalAgent = ReturnType<typeof getFalAgent>;

type FalAgentRequest = Parameters<
  FalAgent["responses"]["create"]
>[0];

// Supported generation inputs
export type GenerationRequestInput = {
  conversationId: string;
  prompt: string;
  mediaUrl: string;
  mediaType: "image" | "video";
  mimeType: string;
};

// Validate media URL
function validateMediaUrl(value: string): void {
  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password
    ) {
      throw new Error();
    }
  } catch {
    throw new Error(
      "A valid HTTPS media URL is required."
    );
  }
}

// Build Agent generation request
export function buildFalGenerationRequest(
  input: GenerationRequestInput
): FalAgentRequest {
  const conversationId = input.conversationId.trim();
  const prompt = input.prompt.trim();

  if (!conversationId) {
    throw new Error("Conversation ID is required.");
  }

  if (!prompt) {
    throw new Error("Generation prompt is required.");
  }

  validateMediaUrl(input.mediaUrl);

  // Image generation request
  if (input.mediaType === "image") {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(input.mimeType)) {
      throw new Error("Unsupported image format.");
    }

    return {
      conversation: conversationId,

      // Request review before generation
      fal: {
        generation_settings_overrides: {
          reviewBeforeGenerating: true,
        },
      },

      input: [
        {
          role: "user",

          content: [
            {
              type: "input_text",
              text: prompt,
            },
            {
              type: "input_image",
              image_url: input.mediaUrl,
            },
          ],
        },
      ],
    };
  }

  // Video editing request
  if (input.mediaType === "video") {
    const allowedTypes = [
      "video/mp4",
      "video/webm",
    ];

    if (!allowedTypes.includes(input.mimeType)) {
      throw new Error("Unsupported video format.");
    }

    return {
      conversation: conversationId,

      // Request review before generation
      fal: {
        generation_settings_overrides: {
          reviewBeforeGenerating: true,
        },
      },

      input: [
        {
          role: "user",

          content: [
            {
              type: "input_text",
              text: prompt,
            },
            {
              type: "input_file",
              file_url: input.mediaUrl,
              mime_type: input.mimeType,
            },
          ],
        },
      ],
    };
  }

  throw new Error("Unsupported media type.");
}