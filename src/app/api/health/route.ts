import { connection } from "next/server";
import { HostedGenerationLedger } from "@/lib/generationLedger";
import { hostedLedgerConfig } from "@/lib/hostedLedgerConfig";
import { capabilities } from "@/lib/capabilities";
import { projectStorageReady } from "@/lib/supabaseProjectStore";
export async function GET() {
  await connection();
  const configured = capabilities();
  let liveChat = configured.liveChat;
  let liveGeneration = configured.liveGeneration;
  let projectPersistence: "local" | "supabase" | "unavailable" =
    process.env.VERCEL === "1" ? "unavailable" : "local";
  if (process.env.VERCEL === "1") {
    const config = hostedLedgerConfig();
    const [storageReady, ledgerReady] = await Promise.all([
      projectStorageReady(),
      config
        ? new HostedGenerationLedger(config).ready().catch(() => false)
        : Promise.resolve(false),
    ]);
    if (storageReady) projectPersistence = "supabase";
    liveGeneration = liveGeneration && ledgerReady && storageReady;
    liveChat = liveChat && ledgerReady && storageReady;
  }
  return Response.json(
    {
      status: "ok",
      service: "product-studio",
      liveChat,
      liveGeneration,
      offlinePreview: configured.offlinePreview,
      projectPersistence,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
