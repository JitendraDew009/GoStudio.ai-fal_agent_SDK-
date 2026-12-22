export async function GET() {
  return Response.json({
    status: "ok",
    service: "product-studio",
    liveGeneration:
      process.env.NODE_ENV === "development" &&
      process.env.FAL_GENERATION_ENABLED === "true" &&
      process.env.FAL_DIRECT_EDIT_ENABLED === "true" &&
      Boolean(process.env.FAL_KEY),
  });
}