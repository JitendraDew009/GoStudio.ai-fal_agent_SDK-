import type {
  CreativeBrief,
  Platform,
  VisualStyle,
} from "@/types/creative";

import { isBriefComplete } from "@/lib/clarification";

// Allowed platform values
const platforms: Platform[] = [
  "Instagram",
  "Website",
  "Marketplace",
];

// Allowed visual styles
const styles: VisualStyle[] = [
  "Premium",
  "Minimal",
  "Lifestyle",
];

export async function POST(request: Request) {
  try {
    const formData = await request.formData();

    // Read incoming data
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

    // Handle completed creative brief
    if (action === "brief") {
      const platform = formData.get("platform");
      const style = formData.get("style");
      const preserveProduct = formData.get("preserveProduct");

      const validPlatform = platforms.find(
        (item) => item === platform
      );

      const validStyle = styles.find(
        (item) => item === style
      );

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

      // Build structured creative brief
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

      // Mock response for completed brief
      return Response.json({
        role: "assistant",
        message: `Your ${brief.style} advertisement brief for ${brief.platform} is ready.`,
        brief,
        image: {
          name: image.name,
          type: image.type,
          size: image.size,
        },
        mock: true,
      });
    }

    // Initial chat response
    return Response.json({
      role: "assistant",
      message: `Received ${image.name}. Let's refine your creative preferences.`,
      image: {
        name: image.name,
        type: image.type,
        size: image.size,
      },
      mock: true,
    });
  } catch {
    return Response.json(
      { error: "Unable to process request" },
      { status: 400 }
    );
  }
}