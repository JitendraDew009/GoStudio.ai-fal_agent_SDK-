import {
  getGenerationSession,
} from "@/lib/generationSession";

import {
  canAccessGeneration,
} from "@/lib/generationTracker";

export async function GET(request: Request) {
  // Development-only verification
  if (process.env.NODE_ENV !== "development") {
    return Response.json(
      { error: "Unavailable." },
      { status: 404 }
    );
  }

  const url = new URL(request.url);

  const requestId = url.searchParams
    .get("requestId")
    ?.trim();

  if (!requestId) {
    return Response.json(
      { error: "Request ID is required." },
      { status: 400 }
    );
  }

  const ownerId = await getGenerationSession();

  if (
    !ownerId ||
    !canAccessGeneration(requestId, ownerId)
  ) {
    return Response.json(
      {
        success: false,
        authorized: false,
      },
      { status: 403 }
    );
  }

  return Response.json(
    {
      success: true,
      authorized: true,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}