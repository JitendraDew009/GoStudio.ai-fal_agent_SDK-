export function capabilities() {
  const dev = process.env.NODE_ENV === "development";
  const online =
    process.env.VERCEL !== "1" &&
    process.env.STUDIO_OFFLINE === "false" &&
    Boolean(process.env.FAL_KEY);
  const origin = process.env.STUDIO_ORIGIN;
  const limit = Number(process.env.STUDIO_DAILY_LIMIT ?? (dev ? 5 : 0));
  const hosted = Boolean(
    origin?.startsWith("https://") &&
    process.env.STUDIO_DATA_DIR &&
    process.env.STUDIO_ALLOW_HOSTED === "true",
  );
  return {
    limit,
    liveChat:
      online &&
      dev &&
      process.env.FAL_AGENT_MODE === "live" &&
      process.env.STUDIO_ALLOW_AGENT === "true",
    liveGeneration:
      online &&
      (dev || hosted) &&
      Number.isSafeInteger(limit) &&
      limit > 0 &&
      process.env.FAL_GENERATION_ENABLED === "true" &&
      process.env.FAL_DIRECT_EDIT_ENABLED === "true",
  };
}
export function trustedOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (
    process.env.NODE_ENV === "development" &&
    process.env.STUDIO_LOCAL_LIVE === "1"
  )
    return origin === "http://127.0.0.1:3100";
  return process.env.NODE_ENV === "development"
    ? ["http://localhost:3000", "http://127.0.0.1:3000"].includes(origin ?? "")
    : !!origin && origin === process.env.STUDIO_ORIGIN;
}
