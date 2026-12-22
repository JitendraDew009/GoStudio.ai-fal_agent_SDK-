import { readReferences, referenceInstruction } from "@/lib/references";
import type { CreativeBrief, Platform, VisualStyle } from "@/types/creative";

import { isBriefComplete } from "@/lib/clarification";
import { buildGenerationPrompt } from "@/lib/promptBuilder";
import { getFalAgent } from "@/lib/falClient";
import { createFalConversation } from "@/lib/falConversation";
import { uploadProductImage } from "@/lib/falStorage";
import { requireDemoAuth } from "@/lib/demoAuth";

const platforms: Platform[] = ["Instagram", "Website", "Marketplace"];

const styles: VisualStyle[] = ["Premium", "Minimal", "Lifestyle"];

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

const maxSize = 4_000_000;

async function isValidImageContent(
  image: File
): Promise<boolean> {
  const bytes = new Uint8Array(
    await image.slice(0, 12).arrayBuffer()
  );

  const jpeg =
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;

  const png =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;

  const webp =
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";

  return jpeg || png || webp;
}

export async function POST(request: Request) {
  if (!(await requireDemoAuth())) {
    return Response.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }
  let formData: FormData;

  // Read form data
  try {
    formData = await request.formData();
  } catch {
    return Response.json(
      { error: "Unable to read form data" },
      { status: 400 },
    );
  }

  const message = formData.get("message");
  const image = formData.get("image");
  const action = formData.get("action") ?? "chat";

  // Validate action
  if (action !== "chat" && action !== "brief") {
    return Response.json({ error: "Invalid request type" }, { status: 400 });
  }

  // Validate message
  if (typeof message !== "string" || !message.trim()) {
    return Response.json({ error: "Message is required" }, { status: 400 });
  }

  const trimmedMessage = message.trim();

  // Validate product image
  if (!(image instanceof File) || image.size === 0) {
    return Response.json(
      { error: "Product image is required" },
      { status: 400 },
    );
  }

  if (!allowedTypes.includes(image.type)) {
    return Response.json(
      {
        error: "Only JPG, PNG and WebP images are allowed",
      },
      { status: 400 },
    );
  }

  if (image.size > maxSize) {
    return Response.json(
      { error: "Image must be 4 MB or smaller" },
      { status: 400 },
    );
  }

  if (!(await isValidImageContent(image))) {
    return Response.json(
      { error: "The uploaded image content is invalid" },
      { status: 400 },
    );
  }

  // Image metadata
  const references=await readReferences(formData);
  if(!references) return Response.json({error:"Invalid visual references."},{status:400});

  const imageInfo = {
    name: image.name,
    type: image.type,
    size: image.size,
  };

  // Handle chat requests
  if (action === "chat") {
    const isLiveMode = process.env.FAL_AGENT_MODE === "live";

    // Mock mode
    if (!isLiveMode) {
      const isFollowUp = formData.get("isFollowUp") === "true";
      const lowerMessage = trimmedMessage.toLowerCase();

      let assistantMessage: string;

      if (
        lowerMessage.includes("instagram") ||
        lowerMessage.includes("website") ||
        lowerMessage.includes("marketplace")
      ) {
        assistantMessage =
          "Your target platform is noted. " +
          "Choose a Premium, Minimal or Lifestyle visual style before confirming the brief.";
      } else if (
        lowerMessage.includes("premium") ||
        lowerMessage.includes("minimal") ||
        lowerMessage.includes("lifestyle")
      ) {
        assistantMessage =
          "Your visual style is noted. " +
          "Confirm your creative brief, then review the instructions before approval.";
      } else if (isFollowUp) {
        assistantMessage =
          `I've added your refinement: "${trimmedMessage}"\n\n` +
          "Review the updated creative instructions before approving your next preview.";
      } else {
        assistantMessage =
          `I've received ${image.name}. ` +
          "Let's choose your target platform and visual style to prepare your advertisement.";
      }

      return Response.json({
        role: "assistant",
        message: assistantMessage + (references.length ? " Mock mode received " + references.length + (references.length === 1 ? " reference." : " references.") + " Visual analysis is off." : ""),
        image: imageInfo,
        references: references.map(({name,type,size})=>({name,type,size})),
        provider: "mock",
        mock: true,
      });
    }
    // Development-only live access
    if (process.env.NODE_ENV !== "development") {
      return Response.json(
        {
          error: "Live Agent access is unavailable.",
        },
        { status: 403 },
      );
    }

    // Read existing conversation ID
    const existingConversationId = formData.get("conversationId");

    if (
      existingConversationId !== null &&
      (typeof existingConversationId !== "string" ||
        !existingConversationId.trim() ||
        existingConversationId.length > 128)
    ) {
      return Response.json(
        { error: "Invalid conversation ID" },
        { status: 400 },
      );
    }

    let conversationId: string | undefined;

    try {
      // Initialize fal Agent
      const agent = getFalAgent();

      // Create or reuse conversation
      const conversation = existingConversationId
        ? await agent.conversations.retrieve(existingConversationId.trim())
        : await createFalConversation(trimmedMessage);

      conversationId = conversation.id;

      // Upload product image
      const uploadedImage = await uploadProductImage(image, conversation.id);

      const visualInputs=await Promise.all(references.map(async file=>({
        type:"input_image" as const,
        image_url:(await uploadProductImage(file,conversation.id)).url
      })));
      // Prepare creative instructions
      const instructions = [
        "You are a creative advertising assistant.",
        "Analyze the supplied product image.",
        ...(references.length?[referenceInstruction]:[]),
        "Identify visible product characteristics.",
        "Suggest a suitable advertising direction.",
        "Preserve the original product identity.",
        "Do not invent product claims.",
        "Do not generate images, videos or audio.",
        "Do not execute generation models.",
        "Keep your response concise.",
        "",
        `User request: ${trimmedMessage}`,
      ].join("\n");

      // Send image and message to fal Agent
      const response = await agent.run(
        {
          conversation: conversation.id,
          input: [
            {
              role: "user",
              content: [
                {
                  type: "input_text",
                  text: instructions,
                },
                {
                  type: "input_image",
                  image_url: uploadedImage.url,
                },
                ...visualInputs,
              ],
            },
          ],
        },
        {
          timeoutMs: 60000,
        },
      );

      // Handle agent failure
      if (response.error) {
        return Response.json(
          {
            error: "The creative assistant could not respond.",
            conversationId: conversation.id,
            responseId: response.id,
          },
          { status: 502 },
        );
      }

      // Handle pending questions and approvals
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

      // Extract assistant response
      const assistantText = response.output_text?.trim();

      if (!assistantText) {
        return Response.json(
          {
            error: "The assistant returned no text.",
            conversationId: conversation.id,
            responseId: response.id,
          },
          { status: 502 },
        );
      }

      // Successful live response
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
          error: "Unable to process the request. Please try again.",
          conversationId,
        },
        { status: 502 },
      );
    }
  }

  // Read creative preferences
  const platform = formData.get("platform");
  const style = formData.get("style");
  const preserveProduct = formData.get("preserveProduct");

  const validPlatform = platforms.find((item) => item === platform);

  const validStyle = styles.find((item) => item === style);

  // Validate platform and style
  if (!validPlatform || !validStyle) {
    return Response.json(
      {
        error: "Invalid platform or visual style",
      },
      { status: 400 },
    );
  }

  // Validate preservation preference
  if (preserveProduct !== "true" && preserveProduct !== "false") {
    return Response.json(
      {
        error: "Invalid product preservation preference",
      },
      { status: 400 },
    );
  }

  // Create creative brief
  const brief: CreativeBrief = {
    prompt: trimmedMessage,
    platform: validPlatform,
    style: validStyle,
    preserveProduct: preserveProduct === "true",
  };

  if (!isBriefComplete(brief)) {
    return Response.json(
      { error: "Creative brief is incomplete" },
      { status: 400 },
    );
  }

  // Build final generation prompt
  const generationPrompt = buildGenerationPrompt(brief);

  // Return prepared creative instructions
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
