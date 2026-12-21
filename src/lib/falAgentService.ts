import type { GeneratedMedia } from "@/types/generation";

// Agent-generated file
type FalArtifactFile = {
  role: string;
  url: string;
  mime_type: string;
  url_expires_at?: string | null;
};

// Agent artifact
type FalArtifact = {
  id: string;
  kind: string;
  media_type?: string;
  files?: readonly FalArtifactFile[];
};

// Agent response structure
type FalAgentResponse = {
  id: string;
  status: string;
  output_text: string;
  artifacts: readonly FalArtifact[];
  final_artifacts: readonly FalArtifact[];
  pending_inputs: readonly unknown[];
  error?: {
    message?: string;
  } | null;
};

// Application-friendly response
export type AgentResult = {
  responseId: string;
  status: string;
  message: string;
  media: GeneratedMedia[];
  requiresInput: boolean;
  pendingInputs: readonly unknown[];
  error: string | null;
};

// Validate generated media URLs
function isValidMediaUrl(value: string): boolean {
  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

// Extract generated images and videos
export function extractGeneratedMedia(
  artifacts: readonly FalArtifact[]
): GeneratedMedia[] {
  const media: GeneratedMedia[] = [];

  const processedUrls = new Set<string>();

  for (const artifact of artifacts) {
    if (artifact.kind !== "media") {
      continue;
    }

    const files = artifact.files ?? [];

    for (const [index, file] of files.entries()) {
      if (
        !isValidMediaUrl(file.url) ||
        processedUrls.has(file.url)
      ) {
        continue;
      }

      const mimeType = file.mime_type.toLowerCase();

      const type = mimeType.startsWith("image/")
        ? "image"
        : mimeType.startsWith("video/")
          ? "video"
          : null;

      if (!type) {
        continue;
      }

      if (
        artifact.media_type &&
        artifact.media_type !== type
      ) {
        continue;
      }

      processedUrls.add(file.url);

      media.push({
        id: `${artifact.id}-${index}`,
        type,
        url: file.url,
        provider: "fal",
        createdAt: new Date().toISOString(),
      });
    }
  }

  return media;
}

// Normalize the fal Agent response
export function normalizeAgentResponse(
  response: FalAgentResponse
): AgentResult {
  const artifacts =
    response.final_artifacts.length > 0
      ? response.final_artifacts
      : response.artifacts;

  const media = extractGeneratedMedia(artifacts);

  return {
    responseId: response.id,

    status: response.status,

    message: response.output_text.trim(),

    media,

    requiresInput: response.pending_inputs.length > 0,

    pendingInputs: response.pending_inputs,

    error:
      response.error?.message ??
      (response.status === "failed"
        ? "Agent execution failed."
        : null),
  };
}