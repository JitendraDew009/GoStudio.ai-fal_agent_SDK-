import {
  fetchGenerationResult,
} from "./generationResultApi";

import type {
  GeneratedMedia,
} from "@/types/generation";

type ImagePollingOptions = {
  signal?: AbortSignal;

  onProgress?: (
    message: string
  ) => void;

  intervalMs?: number;
  timeoutMs?: number;
};

// Cancellable polling delay
function wait(
  duration: number,
  signal: AbortSignal
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }

    const timer = setTimeout(() => {
      signal.removeEventListener(
        "abort",
        handleAbort
      );

      resolve();
    }, duration);

    function handleAbort() {
      clearTimeout(timer);

      signal.removeEventListener(
        "abort",
        handleAbort
      );

      reject(signal.reason);
    }

    signal.addEventListener(
      "abort",
      handleAbort,
      { once: true }
    );
  });
}

// Track an existing image generation request
export async function pollImageGeneration(
  requestId: string,
  options: ImagePollingOptions = {}
): Promise<GeneratedMedia> {
  const id = requestId.trim();

  if (!id) {
    throw new Error("Request ID is required.");
  }

  const intervalMs = options.intervalMs ?? 3000;
  const timeoutMs = options.timeoutMs ?? 180000;

  if (
    !Number.isFinite(intervalMs) ||
    !Number.isFinite(timeoutMs) ||
    intervalMs <= 0 ||
    timeoutMs <= 0
  ) {
    throw new Error(
      "Invalid polling configuration."
    );
  }

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort(
      new Error(
        "Generation is taking longer than expected."
      )
    );
  }, timeoutMs);

  const signal = options.signal
    ? AbortSignal.any([
        controller.signal,
        options.signal,
      ])
    : controller.signal;

  try {
    while (true) {
      signal.throwIfAborted();

      // Retrieve existing request status
      const result = await fetchGenerationResult(
        id,
        signal
      );

      signal.throwIfAborted();

      if (result.requestId !== id) {
        throw new Error(
          "Generation request mismatch."
        );
      }

      // Waiting in queue
      if (result.status === "queued") {
        options.onProgress?.(
          "Your advertisement is in the queue..."
        );
      }

      // AI processing
      if (result.status === "generating") {
        options.onProgress?.(
          "AI is creating your advertisement..."
        );
      }

      // Completed generation
      if (result.status === "completed") {
        if (!result.media?.blob) {
          throw new Error(
            "Generated advertisement is unavailable."
          );
        }

        options.onProgress?.(
          "Your advertisement is ready."
        );

        return result.media;
      }

      await wait(intervalMs, signal);
    }
  } finally {
    clearTimeout(timeout);
  }
}