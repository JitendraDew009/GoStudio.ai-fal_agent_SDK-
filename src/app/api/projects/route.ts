import { requireDemoAuth } from "@/lib/demoAuth";
import { trustedOrigin } from "@/lib/capabilities";
import {
  deleteStoredProject,
  isProjectId,
  listStoredProjects,
  projectOwnerId,
  projectStorageReady,
  saveStoredProject,
} from "@/lib/supabaseProjectStore";
import { isPersistedConversation } from "@/lib/persistedProjectValidation";

const maxMetadataBytes = 1_000_000;

async function readJson(request: Request): Promise<unknown | Response> {
  if (Number(request.headers.get("content-length")) > maxMetadataBytes)
    return Response.json({ error: "Project metadata is too large." }, { status: 413 });
  if (!request.body) return Response.json({ error: "Project data is required." }, { status: 400 });
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxMetadataBytes) {
      await reader.cancel();
      return Response.json({ error: "Project metadata is too large." }, { status: 413 });
    }
    chunks.push(value);
  }
  try {
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return Response.json({ error: "Project metadata is invalid." }, { status: 400 });
  }
}

export async function GET() {
  if (!(await requireDemoAuth()))
    return Response.json({ error: "Authentication required." }, { status: 401 });
  if (process.env.VERCEL !== "1")
    return Response.json({ mode: "local", projects: [] });
  if (!(await projectStorageReady()))
    return Response.json(
      { error: "Private project storage is unavailable." },
      { status: 503 },
    );
  try {
    const projects = await listStoredProjects(projectOwnerId());
    if (!projects.every(({ project }) => isPersistedConversation(project)))
      throw Error("Invalid saved project.");
    return Response.json(
      { mode: "supabase", projects },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Could not restore saved projects." },
      { status: 502 },
    );
  }
}

export async function PUT(request: Request) {
  if (!(await requireDemoAuth()))
    return Response.json({ error: "Authentication required." }, { status: 401 });
  if (!trustedOrigin(request))
    return Response.json({ error: "Untrusted request origin." }, { status: 403 });
  if (process.env.VERCEL !== "1")
    return Response.json({ error: "Cloud project storage is unavailable." }, { status: 503 });
  if (!(await projectStorageReady()))
    return Response.json(
      { error: "Private project storage is unavailable." },
      { status: 503 },
    );

  const data = await readJson(request);
  if (data instanceof Response) return data;
  if (!isPersistedConversation(data))
    return Response.json({ error: "Project metadata is invalid." }, { status: 400 });
  try {
    await saveStoredProject(projectOwnerId(), data);
    return Response.json({ success: true });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Could not save the project.",
      },
      { status: 502 },
    );
  }
}

export async function DELETE(request: Request) {
  if (!(await requireDemoAuth()))
    return Response.json({ error: "Authentication required." }, { status: 401 });
  if (!trustedOrigin(request))
    return Response.json({ error: "Untrusted request origin." }, { status: 403 });
  if (process.env.VERCEL !== "1")
    return Response.json({ error: "Cloud project storage is unavailable." }, { status: 503 });
  if (!(await projectStorageReady()))
    return Response.json(
      { error: "Private project storage is unavailable." },
      { status: 503 },
    );
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !isProjectId(id))
    return Response.json({ error: "Invalid project ID." }, { status: 400 });
  try {
    const deleted = await deleteStoredProject(projectOwnerId(), id);
    if (!deleted)
      return Response.json({ error: "Saved project was not found." }, { status: 404 });
    return Response.json({ success: true });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Could not delete the project.",
      },
      { status: 502 },
    );
  }
}
