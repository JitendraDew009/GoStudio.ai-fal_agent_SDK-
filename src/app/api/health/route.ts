import { connection } from "next/server";
import { capabilities } from "@/lib/capabilities";
export async function GET() {
  await connection();
  const { liveChat, liveGeneration } = capabilities();
  return Response.json(
    { status: "ok", service: "product-studio", liveChat, liveGeneration },
    { headers: { "Cache-Control": "no-store" } },
  );
}
