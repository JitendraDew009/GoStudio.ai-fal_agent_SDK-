import { connection } from "next/server";
import { HostedGenerationLedger } from "@/lib/generationLedger";
import { hostedLedgerConfig } from "@/lib/hostedLedgerConfig";
import { capabilities } from "@/lib/capabilities";
export async function GET() {
  await connection();
  const {
    liveChat,
    offlinePreview,
    liveGeneration: configured,
  } = capabilities();
  let liveGeneration = configured;
  if (liveGeneration && process.env.VERCEL === "1") {
    const config = hostedLedgerConfig();
    liveGeneration =
      !!config &&
      (await new HostedGenerationLedger(config).ready().catch(() => false));
  }
  return Response.json(
    {
      status: "ok",
      service: "product-studio",
      liveChat,
      liveGeneration,
      offlinePreview,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
