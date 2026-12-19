export async function POST(request: Request) {
  const body = await request.json();
  const message = body?.message;

  if (typeof message !== "string" || !message.trim()) {
    return Response.json(
      { error: "Message is required" },
      { status: 400 }
    );
  }

  return Response.json({
    role: "assistant",
    message: `You said: ${message.trim()}`,
    mock: true,
  });
}