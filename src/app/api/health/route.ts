export async function GET() {
  return Response.json({
    status: "ok",
    service: "product-studio",
  });
}