import { hostedLedgerConfig } from "./hostedLedgerConfig";

function httpsOrigin(value: string | undefined) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.origin === value;
  } catch {
    return false;
  }
}
export function capabilities() {
  const dev = process.env.NODE_ENV === "development";
  const vercel = process.env.VERCEL === "1";
  const online =
    process.env.STUDIO_OFFLINE === "false" && Boolean(process.env.FAL_KEY);
  const origin = process.env.STUDIO_ORIGIN;
  const limit = Number(process.env.STUDIO_DAILY_LIMIT ?? (dev ? 5 : 0));
  const hosted =
    httpsOrigin(origin) && process.env.STUDIO_ALLOW_HOSTED === "true";
  const hostedReady =
    hosted &&
    (vercel
      ? process.env.STUDIO_VERCEL_LIVE === "true" &&
        !!hostedLedgerConfig() &&
        Boolean(
          process.env.DEMO_AUTH_ID &&
          process.env.DEMO_AUTH_PASSWORD &&
          process.env.DEMO_AUTH_SESSION_SECRET,
        )
      : Boolean(process.env.STUDIO_DATA_DIR));
  const agentAllowed =
    online &&
    process.env.FAL_AGENT_MODE === "live" &&
    process.env.STUDIO_ALLOW_AGENT === "true";
  return {
    limit,
    offlinePreview: process.env.STUDIO_OFFLINE !== "false",
    liveChat:
      agentAllowed && (vercel ? hostedReady : dev || hostedReady),
    liveGeneration:
      online &&
      (vercel ? hostedReady : dev || hostedReady) &&
      Number.isSafeInteger(limit) &&
      limit > 0 &&
      process.env.FAL_GENERATION_ENABLED === "true" &&
      process.env.FAL_DIRECT_EDIT_ENABLED === "true",
  };
}
export function trustedOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (process.env.VERCEL === "1")
    return (
      !!origin &&
      origin === process.env.STUDIO_ORIGIN &&
      httpsOrigin(origin) &&
      (request.headers.get("host") ?? new URL(request.url).host) ===
        new URL(origin).host
    );
  if (
    process.env.NODE_ENV === "development" &&
    process.env.STUDIO_LOCAL_LIVE === "1"
  )
    return origin === "http://127.0.0.1:3100";
  return process.env.NODE_ENV === "development"
    ? ["http://localhost:3000", "http://127.0.0.1:3000"].includes(origin ?? "")
    : !!origin && origin === process.env.STUDIO_ORIGIN;
}
