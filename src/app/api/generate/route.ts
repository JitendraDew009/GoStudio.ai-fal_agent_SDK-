import { readStudioForm } from "@/lib/studioRequest";
import { readReferences } from "@/lib/references";
import { createHash } from "node:crypto";
import { buildImageEditRequest } from "@/lib/falImageRequest";
import { submitImageEdit, SubmissionRejected } from "@/lib/falImageExecution";
import { capabilities, trustedOrigin } from "@/lib/capabilities";
import { isPlatform, ratioFor } from "@/lib/campaign";
import { getGenerationSession } from "@/lib/generationSession";
import { isValidOperationId } from "@/lib/generationGuard";

import { finalPrompt } from "@/lib/references";
import { uploadProductImage } from "@/lib/falStorage";

import { requireDemoAuth } from "@/lib/demoAuth";
import { projectStorageReady } from "@/lib/supabaseProjectStore";
const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];

const MAX_FILE_SIZE = 4_000_000;
const MAX_PROMPT_LENGTH = 10000;

async function isValidImageContent(media: File): Promise<boolean> {
  const bytes = new Uint8Array(await media.slice(0, 12).arrayBuffer());

  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;

  const png =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;

  const webp =
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";

  return (
    (jpeg && media.type === "image/jpeg") ||
    (png && media.type === "image/png") ||
    (webp && media.type === "image/webp")
  );
}

export async function POST(request: Request) {
  if (!(await requireDemoAuth())) {
    return Response.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }
  let formData: FormData;

  try {
    const body = await readStudioForm(request);
    if (body instanceof Response) return body;
    formData = body;
  } catch {
    return Response.json(
      { error: "Unable to read form data." },
      { status: 400 },
    );
  }

  const prompt = formData.get("prompt");
  const media = formData.get("media");
  const approved = formData.get("approved");

  const mode = formData.get("mode") ?? "mock";
  const platform = formData.get("platform");
  const operationId = formData.get("operationId");

  // Validate execution mode
  if (mode !== "mock" && mode !== "live") {
    return Response.json(
      { error: "Invalid generation mode." },
      { status: 400 },
    );
  }

  // Validate approval
  if (approved !== "true") {
    return Response.json(
      { error: "Generation approval is required." },
      { status: 400 },
    );
  }

  // Validate prompt
  if (typeof prompt !== "string" || !prompt.trim()) {
    return Response.json(
      { error: "Generation prompt is required." },
      { status: 400 },
    );
  }

  if (prompt.trim().length > MAX_PROMPT_LENGTH) {
    return Response.json(
      { error: "Generation prompt is too long." },
      { status: 400 },
    );
  }

  const textOnly = formData.get("kind") === "text";
  if (textOnly) {
    if (media !== null || formData.has("reference") || prompt.trim().length < 3)
      return Response.json(
        { error: "Describe your image without attachments." },
        { status: 400 },
      );
  } else {
    if (!(media instanceof File) || media.size === 0) {
      return Response.json(
        { error: "A valid media file is required." },
        { status: 400 },
      );
    }

    if (media.size > MAX_FILE_SIZE) {
      return Response.json(
        { error: "File must be 4 MB or smaller." },
        { status: 413 },
      );
    }

    const isImage = allowedImageTypes.includes(media.type);

    if (!isImage) {
      return Response.json(
        { error: "Unsupported media format." },
        { status: 415 },
      );
    }

    if (isImage && !(await isValidImageContent(media))) {
      return Response.json(
        { error: "The uploaded image content is invalid." },
        { status: 400 },
      );
    }
  }
  const files = media instanceof File ? [media] : [];

  const references = await readReferences(formData);
  if (!references)
    return Response.json(
      { error: "Invalid visual references." },
      { status: 400 },
    );

  const rawRatio = formData.get("ratio");
  if (
    !isPlatform(platform) ||
    (rawRatio !== null &&
      (typeof rawRatio !== "string" ||
        rawRatio !== ratioFor(platform, rawRatio)))
  )
    return Response.json(
      { error: "Choose a valid campaign format." },
      { status: 400 },
    );
  const ratio = ratioFor(
    platform,
    typeof rawRatio === "string" ? rawRatio : null,
  );
  if (finalPrompt(prompt, references.length).length > MAX_PROMPT_LENGTH)
    return Response.json(
      { error: "Shorten the instructions to fit the 10,000 character limit." },
      { status: 400 },
    );
  const plan = {
    textOnly,
    prompt: prompt.trim(),
    platform,
    ratio,
    approved: true,
  };
  if (mode === "mock") {
    if (!capabilities().offlinePreview)
      return Response.json(
        { error: "Mock previews are disabled in live mode." },
        { status: 403 },
      );
    const prepared = buildImageEditRequest({
      ...plan,
      imageUrl: textOnly ? null : "https://fixture.invalid/product",
      referenceUrls: references.map((_, i) => "https://fixture.invalid/" + i),
    });
    return Response.json({
      success: true,
      requestId: crypto.randomUUID(),
      status: "ready",
      provider: "local",
      mock: true,
      message: "Validated locally. No AI request sent.",
      media:
        media instanceof File
          ? {
              name: media.name,
              type: media.type,
              size: media.size,
              mediaType: "image",
            }
          : null,
      endpoint: prepared.endpoint,
      requestPrepared: true,
      ratio: prepared.input.aspect_ratio,
      referenceCount: references.length,
      generatedMedia: [],
    });
  }
  const config = capabilities();
  if (!config.liveGeneration || !trustedOrigin(request))
    return Response.json(
      { error: "Live generation unavailable." },
      { status: 403 },
    );
  if (
    process.env.VERCEL === "1" &&
    !(await projectStorageReady())
  )
    return Response.json(
      { error: "Durable project storage is unavailable. Generation is paused." },
      { status: 503 },
    );
  const { withGenerationLedger } = await import("@/lib/generationLedger");
  const owner = await getGenerationSession();
  if (!owner)
    return Response.json(
      { error: "Please sign in again to start an edit." },
      { status: 401 },
    );
  if (typeof operationId !== "string" || !isValidOperationId(operationId))
    return Response.json({ error: "Invalid operation." }, { status: 400 });
  const hash = createHash("sha256").update(JSON.stringify(plan));
  for (const file of [...files, ...references])
    hash
      .update(JSON.stringify([file.type, file.size]))
      .update(new Uint8Array(await file.arrayBuffer()));
  const fingerprint = hash.digest("hex");
  const queued = (requestId: string) =>
    Response.json(
      {
        success: true,
        requestId,
        status: "queued",
        provider: "fal",
        mock: false,
        message: "Tracking your edit.",
        generatedMedia: [],
      },
      { status: 202 },
    );
  let reserved = false;
  try {
    const reservation = await withGenerationLedger((db) =>
      db.reserve(owner, operationId, fingerprint, config.limit, approved === "true"),
    );
    if (reservation.error)
      return Response.json({ error: reservation.error }, { status: 409 });
    if (reservation.requestId) return queued(reservation.requestId);
    const lease = reservation.lease;
    if (!lease) throw Error("No lease");
    reserved = true;
    let urls: string[];
    try {
      urls = await Promise.all(
        [...files, ...references].map(
          async (file) => (await uploadProductImage(file, operationId)).url,
        ),
      );
    } catch {
      await withGenerationLedger((db) => db.abandon(lease));
      return Response.json(
        { error: "Upload failed before submission. You can retry." },
        { status: 502 },
      );
    }
    await withGenerationLedger((db) => db.submitting(lease));
    const submission = await submitImageEdit({
      ...plan,
      imageUrl: textOnly ? null : urls[0],
      referenceUrls: urls.slice(1),
    }).catch(async (error: unknown) => {
      if (!(error instanceof SubmissionRejected)) throw error;
      await withGenerationLedger((db) => db.rejected(lease));
      return Response.json({ error: error.message, code: "SUBMISSION_REJECTED" }, { status: 422 });
    });
    if (submission instanceof Response) return submission;
    const { requestId } = submission;
    await withGenerationLedger((db) => db.accept(lease, requestId));
    return queued(requestId);
  } catch {
    return Response.json(
      {
        error: reserved
          ? "Submission could not be confirmed. Check the job before starting another."
          : "Job storage unavailable. No image request was sent.",
      },
      { status: 503 },
    );
  }
}
