import type {
  CreativeBrief,
  Platform,
  VisualStyle,
} from "@/types/creative";

import { isBriefComplete } from "@/lib/clarification";
import { buildGenerationPrompt } from "@/lib/promptBuilder";
import { getFalAgent } from "@/lib/falClient";
import { createFalConversation } from "@/lib/falConversation";

const platforms: Platform[] = [
  "Instagram",
  "Website",
  "Marketplace",
];

const styles: VisualStyle[] = [
  "Premium",
  "Minimal",
  "Lifestyle",
];

const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const maxSize = 10 * 1024 * 1024;

export async function POST(request: Request) {
  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return Response.json(
      { error: "Unable to read form data" },
      { status: 400 }
    );
  }

  // Read incoming request
  const message = formData.get("message");
  const image = formData.get("image");
  const action = formData.get("action") ?? "chat";

  // Validate action
  if (action !== "chat" && action !== "brief") {
    return Response.json(
      { error: "Invalid request type" },
      { status: 400 }
    );
  }

  // Validate message
  if (typeof message !== "string" || !message.trim()) {
    return Response.json(
      { error: "Message is required" },
      { status: 400 }
    );
  }

  const trimmedMessage = message.trim();

  // Validate image
  if (!(image instanceof File) || image.size === 0) {
    return Response.json(
      { error: "Product image is required" },
      { status: 400 }
    );
  }

  if (!allowedTypes.includes(image.type)) {
    return Response.json(
      {
        error: "Only JPG, PNG and WebP images are allowed",
      },
      { status: 400 }
    );
  }

  if (image.size > maxSize) {
    return Response.json(
      { error: "Image must be 10 MB or smaller" },
      { status: 400 }
    );
  }

  // Prepare image metadata
  const imageInfo = {
    name: image.name,
    type: image.type,
    size: image.size,
  };

  // Handle chat requests
  if (action === "chat") {
    const isLiveMode =
      process.env.FAL_AGENT_MODE === "live";

    // Mock development mode
    if (!isLiveMode) {
      return Response.json({
        role: "assistant",
        message: `Received ${image.name}. Let's refine your creative preferences.`,
        image: imageInfo,
        provider: "mock",
        mock: true,
      });
    }

    // Restrict live testing to local development
    if (process.env.NODE_ENV !== "development") {
      return Response.json(
        {
          error: "Live Agent access is unavailable.",
        },
        { status: 403 }
      );
    }

    // Real fal Agent integration
    try {
      const agent = getFalAgent();

      // Read existing conversation ID
const existingConversationId =
  formData.get("conversationId");

if (
  existingConversationId !== null &&
  (
    typeof existingConversationId !== "string" ||
    !existingConversationId.trim() ||
    existingConversationId.length > 128
  )
) {
  return Response.json(
    {
      error: "Invalid conversation ID",
    },
    { status: 400 }
  );
}

      // Reuse an existing conversation or create a new one
      const conversation = existingConversationId
        ? await agent.conversations.retrieve(
            existingConversationId.trim()
          )
        : await createFalConversation(trimmedMessage);

      const response = await agent.run(
        {
          conversation: conversation.id,

          input: [
            "You are a creative advertising assistant.",
            "Provide a short creative direction for the user's request.",
            "Do not generate images, videos, audio or other media.",
            "Do not execute generation models.",
            "Do not claim to have inspected the product image.",
            "Keep your response concise and helpful.",
            "",
            `User request: ${trimmedMessage}`,
          ].join("\n"),
        },
        {
          timeoutMs: 60000,
        }
      );

      // Handle agent failure
      if (response.error) {
        return Response.json(
          {
            error: "The creative assistant could not respond.",
            conversationId: conversation.id,
            responseId: response.id,
          },
          { status: 502 }
        );
      }

      // Handle pending questions or approvals
      if (response.pending_inputs?.length) {
        return Response.json({
          role: "assistant",
          message:
            response.output_text?.trim() ||
            "The assistant needs additional input.",
          conversationId: conversation.id,
          responseId: response.id,
          status: "waiting_for_input",
          pendingInputs: response.pending_inputs,
          image: imageInfo,
          provider: "fal",
          mock: false,
        });
      }

      const assistantText = response.output_text?.trim();

      if (!assistantText) {
        return Response.json(
          {
            error: "The assistant returned no text.",
            conversationId: conversation.id,
            responseId: response.id,
          },
          { status: 502 }
        );
      }

      return Response.json({
        role: "assistant",
        message: assistantText,
        conversationId: conversation.id,
        responseId: response.id,
        status: response.status,
        image: imageInfo,
        provider: "fal",
        mock: false,
      });
    } catch {
      return Response.json(
        {
          error:
            "Unable to connect to the creative assistant. Please try again.",
        },
        { status: 502 }
      );
    }
  }

  // Read creative preferences
  const platform = formData.get("platform");
  const style = formData.get("style");
  const preserveProduct = formData.get("preserveProduct");

  const validPlatform = platforms.find(
    (item) => item === platform
  );

  const validStyle = styles.find(
    (item) => item === style
  );

  // Validate creative preferences
  if (!validPlatform || !validStyle) {
    return Response.json(
      { error: "Invalid platform or visual style" },
      { status: 400 }
    );
  }

  if (
    preserveProduct !== "true" &&
    preserveProduct !== "false"
  ) {
    return Response.json(
      {
        error: "Invalid product preservation preference",
      },
      { status: 400 }
    );
  }

  // Build creative brief
  const brief: CreativeBrief = {
    prompt: trimmedMessage,
    platform: validPlatform,
    style: validStyle,
    preserveProduct: preserveProduct === "true",
  };

  if (!isBriefComplete(brief)) {
    return Response.json(
      { error: "Creative brief is incomplete" },
      { status: 400 }
    );
  }

  // Build generation instructions
  const generationPrompt = buildGenerationPrompt(brief);

  return Response.json({
    role: "assistant",
    message: `Your ${brief.style} advertisement brief for ${brief.platform} is ready.`,
    brief,
    generationPrompt,
    image: imageInfo,
    status: "ready",
    provider: "local",
    mock: true,
  });
}