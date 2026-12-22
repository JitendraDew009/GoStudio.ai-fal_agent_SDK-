import { NextResponse } from "next/server";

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

  return NextResponse.json(
    { error: "Not found." },
    { status: 404 }
  );
}