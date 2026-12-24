import {
  getImageEditStatus,
  getImageEditResult,
} from "@/lib/falImageExecution";

import { getGenerationSession } from "@/lib/generationSession";

import { capabilities, trustedOrigin } from "@/lib/capabilities";
import { requireDemoAuth } from "@/lib/demoAuth";

type FalImageResult = {
  images?: {
    url?: string;
    content_type?: string;
    width?: number;
    height?: number;
  }[];
};

const headers = {
  "Cache-Control": "private, no-store",
};

export async function POST(request: Request) {
  if (!(await requireDemoAuth())) {
    return Response.json(
      { error: "Authentication required." },
      { status: 401, headers },
    );
  }
  if (!trustedOrigin(request)) {
    return Response.json(
      { error: "Untrusted request origin." },
      { status: 403, headers },
    );
  }
  if (!capabilities().liveGeneration) {
    return Response.json(
      { error: "Status access is unavailable." },
      { status: 403, headers },
    );
  }

  const url = new URL(request.url);

  const requestId = url.searchParams.get("requestId")?.trim();

  if (!requestId || requestId.length > 200) {
    return Response.json(
      { error: "Invalid request ID." },
      { status: 400, headers },
    );
  }

  // Verify browser session
  const ownerId = await getGenerationSession();

  if (!ownerId) {
    return Response.json(
      { error: "Session required." },
      { status: 403, headers },
    );
  }

  // Verify request ownership
  const { withGenerationLedger } = await import("@/lib/generationLedger");
  try {
    if (!(await withGenerationLedger((db) => db.owns(ownerId, requestId)))) {
      return Response.json(
        { error: "Request access denied." },
        { status: 403, headers },
      );
    }

    // Retrieve existing fal request
    const status = await getImageEditStatus(requestId);
    const statusName = String(status.status);

    if (statusName === "IN_QUEUE") {
      return Response.json(
        {
          success: true,
          requestId,
          status: "queued",
          provider: "fal",
          mock: false,
          message: "Your advertisement is in the queue.",
        },
        { headers },
      );
    }

    if (statusName === "IN_PROGRESS") {
      return Response.json(
        {
          success: true,
          requestId,
          status: "generating",
          provider: "fal",
          mock: false,
          message: "Creating your advertisement...",
        },
        { headers },
      );
    }

    if (statusName === "COMPLETED") {
      await withGenerationLedger((db) =>
        db.finish(ownerId, requestId, "completed"),
      );
      const result = (await getImageEditResult(requestId)) as FalImageResult;

      const image = result.images?.[0];

      if (!image?.url) {
        return Response.json(
          {
            error: "Generated image is unavailable.",
          },
          { status: 502, headers },
        );
      }

      const imageUrl = new URL(image.url);

      if (
        imageUrl.protocol !== "https:" ||
        imageUrl.username ||
        imageUrl.password ||
        !imageUrl.hostname.endsWith(".fal.media")
      ) {
        return Response.json(
          {
            error: "Invalid generated image URL.",
          },
          { status: 502, headers },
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
              mimeType: image.content_type ?? "image/png",
              width: image.width ?? null,
              height: image.height ?? null,
            },
          ],
        },
        { headers },
      );
    }

    if (statusName === "FAILED" || statusName === "CANCELLED") {
      await withGenerationLedger((db) =>
        db.finish(ownerId, requestId, "failed"),
      );
      return Response.json(
        { error: "Generation request ended before completion." },
        { status: 410, headers },
      );
    }

    return Response.json(
      { error: "Generation request status is unavailable." },
      { status: 502, headers },
    );
  } catch {
    return Response.json(
      {
        error: "Unable to retrieve generation status.",
      },
      { status: 502, headers },
    );
  }
}
