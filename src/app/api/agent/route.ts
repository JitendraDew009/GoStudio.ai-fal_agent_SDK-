import { NextResponse } from "next/server";

import { getFalConversation } from "@/lib/falConversation";
import { requireDemoAuth } from "@/lib/demoAuth";



// Development-only SDK connectivity test
export async function GET() {
  if (!(await requireDemoAuth())) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      { error: "Not found" },
      { status: 404 }
    );
  }

  try {
    const conversation = await getFalConversation(
      "dcjn60kregjcjf05pllg"
    );

    return NextResponse.json({
      success: true,
      provider: "fal",
      conversation: {
        id: conversation.id,
        title: conversation.title,
        activeResponseIds:
          conversation.active_response_ids,
      },
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Could not connect to fal Agent.",
      },
      { status: 502 }
    );
  }
}