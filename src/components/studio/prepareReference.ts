import { MAX_REFERENCE_BYTES } from "@/lib/references";

function waitForMedia(video: HTMLVideoElement, event: string) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => finish(false), 15000);
    function finish(ok: boolean) {
      clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onseeked = null;
      video.onerror = null;
      if (ok) resolve();
      else
        reject(
          new Error(
            "Cannot read this video. Try an MP4 or WebM supported by your browser.",
          ),
        );
    }
    if (event === "loadedmetadata") video.onloadedmetadata = () => finish(true);
    else video.onseeked = () => finish(true);
    video.onerror = () => finish(false);
  });
}

// Keep the original clip on the device. The image editor needs stills.
export async function prepareReference(file: File) {
  const clip = ["video/mp4", "video/webm", "video/quicktime"].includes(
    file.type,
  );
  if (
    !clip &&
    !["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(
      file.type,
    )
  )
    throw new Error("Use PNG, JPEG, WebP, SVG, MP4, MOV or WebM.");
  if (!file.size || file.size > (clip ? 100 : 12) * 1_000_000)
    throw new Error(
      "Choose a nonempty image up to 12 MB or video up to 100 MB.",
    );
  const url = URL.createObjectURL(file);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  try {
    if (!context) throw new Error("Preview is unavailable in this browser.");
    if (clip) {
      const video = document.createElement("video");
      video.muted = true;
      video.preload = "auto";
      const loaded = waitForMedia(video, "loadedmetadata");
      video.src = url;
      await loaded;
      if (
        !Number.isFinite(video.duration) ||
        !video.duration ||
        !video.videoWidth
      )
        throw new Error("Choose a playable video.");
      const scale = Math.min(560 / video.videoWidth, 740 / video.videoHeight);
      const width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.width = 3 * width;
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      for (const [index, time] of [0.15, 0.5, 0.85].entries()) {
        const ready = waitForMedia(video, "seeked");
        video.currentTime = time * video.duration;
        await ready;
        context.drawImage(video, index * width, 0, width, canvas.height);
      }
    } else {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (!image.naturalWidth || !image.naturalHeight)
        throw new Error("Choose a valid image.");
      if (file.type !== "image/svg+xml" && file.size <= MAX_REFERENCE_BYTES)
        return file;
      const scale = 1280 / Math.max(image.naturalWidth, image.naturalHeight);
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
    }
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.9),
    );
    if (!blob || blob.size > MAX_REFERENCE_BYTES)
      throw new Error("Choose a smaller reference.");
    return new File([blob], file.name + (clip ? ".frames" : "") + ".webp", {
      type: blob.type,
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
