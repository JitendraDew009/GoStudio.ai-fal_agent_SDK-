import { requireDemoAuth } from "@/lib/demoAuth";

export async function GET(request: Request) {
  if (!(await requireDemoAuth())) {
    return Response.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }
  void request;
  return Response.json(
    { error: "Unavailable." },
    { status: 404 }
  );
}