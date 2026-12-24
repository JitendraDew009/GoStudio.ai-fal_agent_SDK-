import { requireDemoAuth } from "@/lib/demoAuth";
import {
  isProjectId,
  projectOwnerId,
  projectStorageReady,
  storeProjectAsset,
} from "@/lib/supabaseProjectStore";
import { readStudioForm } from "@/lib/studioRequest";
import { trustedOrigin } from "@/lib/capabilities";

export async function POST(request: Request) {
  if (!(await requireDemoAuth()))
    return Response.json({ error: "Authentication required." }, { status: 401 });
  if (!trustedOrigin(request))
    return Response.json({ error: "Untrusted request origin." }, { status: 403 });
  if (!(await projectStorageReady()))
    return Response.json(
      { error: "Private project storage is unavailable." },
      { status: 503 },
    );

  let form: FormData;
  try {
    const body = await readStudioForm(request);
    if (body instanceof Response) return body;
    form = body;
  } catch {
    return Response.json({ error: "Unable to read project image." }, { status: 400 });
  }

  const projectId = form.get("projectId");
  const file = form.get("file");
  if (typeof projectId !== "string" || !isProjectId(projectId))
    return Response.json({ error: "Invalid project ID." }, { status: 400 });
  if (!(file instanceof File))
    return Response.json({ error: "A project image is required." }, { status: 400 });
  if (file.size === 0)
    return Response.json({ error: "A project image is required." }, { status: 400 });
  if (file.size > 4_000_000)
    return Response.json(
      { error: "Project images must be 4 MB or smaller." },
      { status: 413 },
    );
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    return Response.json(
      { error: "Only JPG, PNG and WebP project images are allowed." },
      { status: 415 },
    );

  try {
    const path = await storeProjectAsset(projectOwnerId(), projectId, file);
    return Response.json({ path });
  } catch (error) {
    const invalidContent =
      error instanceof Error &&
      error.message === "The project image content is invalid.";
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not save the project image.",
      },
      { status: invalidContent ? 400 : 502 },
    );
  }
}
