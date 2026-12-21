import { getFalClient } from "@/lib/falClient";

const allowedVideoTypes = [
  "video/mp4",
  "video/webm",
];

const maxVideoSize = 4_000_000;

export type UploadedProductVideo = {
  url: string;
  name: string;
  type: string;
  size: number;
};

// Validate video before uploading
export function validateProductVideo(
  file: File
): void {
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("A valid video is required.");
  }

  if (!allowedVideoTypes.includes(file.type)) {
    throw new Error(
      "Only MP4 and WebM videos are allowed."
    );
  }

  if (file.size > maxVideoSize) {
    throw new Error(
      "Video must be 4 MB or smaller."
    );
  }
}

// Upload video to fal storage
export async function uploadProductVideo(
  file: File
): Promise<UploadedProductVideo> {
  validateProductVideo(file);

  // Prevent accidental uploads in mock mode
  if (process.env.FAL_AGENT_MODE !== "live") {
    throw new Error(
      "Video upload is disabled in mock mode."
    );
  }

  const client = getFalClient();

  const videoUrl = await client.storage.upload(file);

  if (!videoUrl || typeof videoUrl !== "string") {
    throw new Error("Video upload failed.");
  }

  const parsedUrl = new URL(videoUrl);

  if (
    parsedUrl.protocol !== "https:" ||
    parsedUrl.username ||
    parsedUrl.password
  ) {
    throw new Error("Invalid video URL received.");
  }

  return {
    url: videoUrl,
    name: file.name,
    type: file.type,
    size: file.size,
  };
}