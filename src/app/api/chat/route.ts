import { readStudioForm } from "@/lib/studioRequest";
import { capabilities, trustedOrigin } from "@/lib/capabilities";
import { getGenerationSession } from "@/lib/generationSession";
import { createHmac } from "node:crypto";
import { platforms, ratioFor } from "@/lib/campaign";
import { finalPrompt } from "@/lib/references";
import { readReferences, referenceInstruction } from "@/lib/references";
import type { CreativeBrief, VisualStyle } from "@/types/creative";

import { isBriefComplete } from "@/lib/clarification";
import { buildGenerationPrompt } from "@/lib/promptBuilder";
import { getFalAgent } from "@/lib/falClient";
import { buildFalChatRequest } from "@/lib/falChatRequest";
import { createFalConversation } from "@/lib/falConversation";
import { uploadProductImage } from "@/lib/falStorage";
import { requireDemoAuth } from "@/lib/demoAuth";
import { projectStorageReady } from "@/lib/supabaseProjectStore";

const styles: VisualStyle[] = ["Premium", "Minimal", "Lifestyle"];

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

const maxSize = 4_000_000;

async function isValidImageContent(image: File): Promise<boolean> {
  const bytes = new Uint8Array(await image.slice(0, 12).arrayBuffer());

  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;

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

  return (
    (jpeg && image.type === "image/jpeg") ||
    (png && image.type === "image/png") ||
    (webp && image.type === "image/webp")
  );
}

export async function POST(request: Request) {
  if (!(await requireDemoAuth())) {
    return Response.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }
  let formData: FormData;

  // Read form data
  try {
    const body = await readStudioForm(request);
    if (body instanceof Response) return body;
    formData = body;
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
  if (trimmedMessage.length > 10000)
    return Response.json(
      { error: "Shorten the message to 10,000 characters." },
      { status: 400 },
    );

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
  const references = await readReferences(formData);
  if (!references)
    return Response.json(
      { error: "Invalid visual references." },
      { status: 400 },
    );

  const imageInfo = {
    name: image.name,
    type: image.type,
    size: image.size,
  };

  // Handle chat requests
  if (action === "chat") {
    const isLiveMode = capabilities().liveChat;

    // Mock mode
    if (!isLiveMode) {
      const isFollowUp = formData.get("isFollowUp") === "true";

      const platform = formData.get("platform");
      const style = formData.get("style");
      const ratio = formData.get("ratio");
      const chosen = platforms.find((p) => p === platform);
      const look = styles.find((p) => p === style);
      const assistantMessage =
        chosen && look
          ? "Review your " +
            look +
            " edit for " +
            chosen +
            " (" +
            ratioFor(chosen, typeof ratio === "string" ? ratio : null) +
            "). " +
            (isFollowUp
              ? "Your latest instructions are included."
              : "Confirm the brief when you’re ready.")
          : chosen
            ? "Choose a Premium, Minimal or Lifestyle style for " + chosen + "."
            : "Choose a platform and campaign size to prepare your edit.";
      return Response.json({
        role: "assistant",
        message:
          assistantMessage +
          (references.length
            ? " Mock mode received " +
              references.length +
              (references.length === 1 ? " reference." : " references.") +
              " Visual analysis is off."
            : ""),
        image: imageInfo,
        references: references.map(({ name, type, size }) => ({
          name,
          type,
          size,
        })),
        provider: "mock",
        mock: true,
      });
    }
    if (
      process.env.VERCEL === "1" &&
      !(await projectStorageReady())
    )
      return Response.json(
        { error: "Durable project storage is unavailable. Live chat is paused." },
        { status: 503 },
      );

    // Live Agent access is limited to the configured same-origin app.
    if (!trustedOrigin(request)) {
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
        existingConversationId.length > 256)
    ) {
      return Response.json(
        { error: "Invalid conversation ID" },
        { status: 400 },
      );
    }

    const owner = await getGenerationSession();
    if (!owner)
      return Response.json(
        { error: "Sign in again to continue." },
        { status: 401 },
      );
    const sign = (id: string) =>
      createHmac("sha256", process.env.DEMO_AUTH_SESSION_SECRET!)
        .update(JSON.stringify([owner, id]))
        .digest("base64url");
    const [remoteId, signature] = existingConversationId?.split("~") ?? [];
    if (existingConversationId && (!remoteId || signature !== sign(remoteId)))
      return Response.json(
        { error: "Session changed. Start a new conversation." },
        { status: 409 },
      );

    try {
      // Initialize fal Agent
      const agent = getFalAgent();

      // Create or reuse conversation
      const conversation = remoteId
        ? await agent.conversations.retrieve(remoteId)
        : await createFalConversation(trimmedMessage);

      const conversationId = conversation.id + "~" + sign(conversation.id);

      // Upload product image
      const uploadedImage = await uploadProductImage(image, conversation.id);

      const visualInputs = await Promise.all(
        references.map(async (file) => ({
          type: "input_image" as const,
          image_url: (await uploadProductImage(file, conversation.id)).url,
        })),
      );
      // Prepare creative instructions
      const instructions = [
        "You are a creative advertising assistant.",
        "Analyze the supplied product image.",
        ...(references.length ? [referenceInstruction] : []),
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
        buildFalChatRequest(conversation.id, [
          {
            type: "input_text",
            text: instructions,
          },
          {
            type: "input_image",
            image_url: uploadedImage.url,
          },
          ...visualInputs,
        ]),
        { timeoutMs: 50000 },
      );

      // Handle agent failure
      if (response.error) {
        return Response.json(
          {
            error: "The creative assistant could not respond.",
            conversationId,
            responseId: response.id,
          },
          { status: 502 },
        );
      }

      // Handle pending questions and approvals
      if (response.pending_inputs?.length)
        return Response.json(
          {
            error:
              "The agent requested additional input or approval. No approval was sent. Rephrase the request or use the local brief.",
          },
          { status: 409 },
        );
      // Extract assistant response
      const assistantText = response.output_text?.trim();

      if (!assistantText) {
        return Response.json(
          {
            error: "The assistant returned no text.",
            conversationId,
            responseId: response.id,
          },
          { status: 502 },
        );
      }

      // Successful live response
      return Response.json({
        role: "assistant",
        message: assistantText,
        conversationId,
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
  const ratio = formData.get("ratio");
  if (
    ratio !== null &&
    (typeof ratio !== "string" || ratioFor(validPlatform, ratio) !== ratio)
  )
    return Response.json({ error: "Unsupported ratio." }, { status: 400 });
  const brief: CreativeBrief = {
    ratio: ratioFor(validPlatform, typeof ratio === "string" ? ratio : null),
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
  const steps = formData.getAll("refinement");
  if (!steps.every((v): v is string => typeof v === "string"))
    return Response.json({ error: "Invalid refinements." }, { status: 400 });
  const generationPrompt = buildGenerationPrompt(brief, steps);
  if (finalPrompt(generationPrompt, references.length).length > 10000)
    return Response.json(
      { error: "The combined brief is too long. Shorten your instructions." },
      { status: 400 },
    );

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
