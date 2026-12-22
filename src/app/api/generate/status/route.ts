import {
  getImageEditStatus,
  getImageEditResult,
} from "@/lib/falImageExecution";

type FalImageResult = {
  images?: {
    url?: string;
    content_type?: string;
    width?: number;
    height?: number;
  }[];
};

export async function GET(request: Request) {
  // Disable public access during development
  if (process.env.NODE_ENV !== "development") {
    return Response.json(
      { error: "Status access is unavailable." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);

  const requestId = url.searchParams
    .get("requestId")
    ?.trim();

  // Validate request ID
  if (!requestId) {
    return Response.json(
      { error: "Request ID is required." },
      { status: 400 }
    );
  }

  // Restrict access to the known test generation
  const allowedRequestId =
    process.env.FAL_TEST_REQUEST_ID;

  if (
    !allowedRequestId ||
    requestId !== allowedRequestId
  ) {
    return Response.json(
      { error: "Request access denied." },
      { status: 403 }
    );
  }

  const headers = {
    "Cache-Control": "no-store",
  };

  try {
    const status = await getImageEditStatus(requestId);

    // Queued request
    if (status.status === "IN_QUEUE") {
      return Response.json(
        {
          success: true,
          requestId,
          status: "queued",
          message: "Your advertisement is in the queue.",
        },
        { headers }
      );
    }

    // Processing request
    if (status.status === "IN_PROGRESS") {
      return Response.json(
        {
          success: true,
          requestId,
          status: "generating",
          message: "Creating your advertisement...",
        },
        { headers }
      );
    }

    // Completed request
    if (status.status === "COMPLETED") {
      const result = (
        await getImageEditResult(requestId)
      ) as FalImageResult;

      const image = result.images?.[0];

      if (!image?.url) {
        return Response.json(
          {
            error: "Generated image is unavailable.",
          },
          { status: 502, headers }
        );
      }

      const imageUrl = new URL(image.url);

      if (
        imageUrl.protocol !== "https:" ||
        imageUrl.username ||
        imageUrl.password
      ) {
        return Response.json(
          {
            error: "Invalid generated image URL.",
          },
          { status: 502, headers }
        );
      }

      return Response.json(
        {
          success: true,
          requestId,
          status: "completed",
          provider: "fal",
          mock: false,

          message: "Your advertisement is ready.",

          generatedMedia: [
            {
              id: requestId,
              type: "image",
              provider: "fal",
              url: image.url,
              mimeType:
                image.content_type ?? "image/png",
              width: image.width ?? null,
              height: image.height ?? null,
            },
          ],
        },
        { headers }
      );
    }

    return Response.json(
      {
        error: "Unexpected generation status.",
      },
      { status: 502, headers }
    );
  } catch {
    return Response.json(
      {
        error: "Unable to retrieve generation status.",
      },
      { status: 502, headers }
    );
  }
}