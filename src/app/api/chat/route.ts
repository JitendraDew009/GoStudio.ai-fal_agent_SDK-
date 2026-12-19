import type {
  CreativeBrief,
  Platform,
  VisualStyle,
} from "@/types/creative";

import { isBriefComplete } from "@/lib/clarification";
import { buildGenerationPrompt } from "@/lib/promptBuilder";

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

  // Validate request type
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

  // Validate product image
  if (!(image instanceof File) || image.size === 0) {
    return Response.json(
      { error: "Product image is required" },
      { status: 400 }
    );
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  if (!allowedTypes.includes(image.type)) {
    return Response.json(
      { error: "Only JPG, PNG and WebP images are allowed" },
      { status: 400 }
    );
  }

  const maxSize = 10 * 1024 * 1024;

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

  // Handle initial chat
  if (action === "chat") {
    return Response.json({
      role: "assistant",
      message: `Received ${image.name}. Let's refine your creative preferences.`,
      image: imageInfo,
      mock: true,
    });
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
      { error: "Invalid product preservation preference" },
      { status: 400 }
    );
  }

  // Build creative brief
  const brief: CreativeBrief = {
    prompt: message.trim(),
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

  // Build final generation prompt
  const generationPrompt = buildGenerationPrompt(brief);

  // Return prepared generation instructions
  return Response.json({
    role: "assistant",
    message: `Your ${brief.style} advertisement brief for ${brief.platform} is ready.`,
    brief,
    generationPrompt,
    image: imageInfo,
    status: "ready",
    mock: true,
  });
}