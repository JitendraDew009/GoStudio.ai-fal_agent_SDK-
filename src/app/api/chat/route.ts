export async function POST(request: Request) {
  try {
    // Read incoming form data
    const formData = await request.formData();

    const message = formData.get("message");
    const image = formData.get("image");

    // Validate message
    if (typeof message !== "string" || !message.trim()) {
      return Response.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    // Validate image
    if (!(image instanceof File) || image.size === 0) {
      return Response.json(
        { error: "Product image is required" },
        { status: 400 }
      );
    }

    // Allowed image formats
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    // Validate image type
    if (!allowedTypes.includes(image.type)) {
      return Response.json(
        { error: "Only JPG, PNG and WebP images are allowed" },
        { status: 400 }
      );
    }

    // Validate image size
    const maxSize = 10 * 1024 * 1024;

    if (image.size > maxSize) {
      return Response.json(
        { error: "Image must be 10 MB or smaller" },
        { status: 400 }
      );
    }

    // Return mock response
    return Response.json({
      role: "assistant",
      message: `Received ${image.name}. Your request: ${message.trim()}`,
      image: {
        name: image.name,
        type: image.type,
        size: image.size,
      },
      mock: true,
    });
  } catch {
    return Response.json(
      { error: "Unable to read the uploaded form data" },
      { status: 400 }
    );
  }
}