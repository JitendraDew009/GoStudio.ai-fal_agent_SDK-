// Leave room below the platform limit. Local editing still supports a 4 MB
// product plus three 1.5 MB references and the complete brief.
export const VERCEL_BODY_LIMIT = 4_350_000;
const tooLarge =
  "The combined upload is too large. Use smaller photos or fewer references.";

export async function postStudioForm(
  path: "/api/chat" | "/api/generate",
  form: FormData,
  signal?: AbortSignal,
) {
  const request = new Request(new URL(path, window.location.origin), {
    method: "POST",
    body: form,
    signal,
    cache: "no-store",
  });
  if (
    process.env.NEXT_PUBLIC_STUDIO_VERCEL === "1" &&
    (await request.clone().arrayBuffer()).byteLength > VERCEL_BODY_LIMIT
  )
    return Response.json({ error: tooLarge }, { status: 413 });
  // Reuse the measured encoding, including its exact multipart boundary.
  return fetch(request);
}

export async function readStudioForm(
  request: Request,
  limit = process.env.VERCEL === "1" ? VERCEL_BODY_LIMIT : 9_000_000,
): Promise<FormData | Response> {
  const reject = () => Response.json({ error: tooLarge }, { status: 413 });
  if (Number(request.headers.get("content-length")) > limit) return reject();
  if (!request.body) throw Error("Missing form");
  const reader = request.body.getReader();
  const parts: BlobPart[] = [];
  let bytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > limit) {
      await reader.cancel();
      return reject();
    }
    parts.push(value as Uint8Array<ArrayBuffer>);
  }
  const data = await new Response(new Blob(parts), {
    headers: { "Content-Type": request.headers.get("content-type") ?? "" },
  }).formData();
  if (data.getAll("image").length + data.getAll("media").length > 1)
    return Response.json(
      { error: "Choose one product photo." },
      { status: 400 },
    );
  return data;
}
