import type { AgentResult } from "./falAgentService";

// Supported progress statuses
export type ProgressStatus =
  | "queued"
  | "generating"
  | "waiting_for_input"
  | "completed"
  | "incomplete"
  | "failed"
  | "cancelled"
  | "unknown";

// Generation progress information
export type GenerationProgress = {
  status: ProgressStatus;
  message: string;
  shouldPoll: boolean;
};

// Polling configuration
export type PollingOptions = {
  intervalMs?: number;
  timeoutMs?: number;
  signal?: AbortSignal;

  onProgress?: (
    progress: GenerationProgress,
    result: AgentResult
  ) => void;
};

// Convert SDK response into UI-friendly progress
export function getGenerationProgress(
  result: AgentResult
): GenerationProgress {
  if (result.status === "failed") {
    return {
      status: "failed",
      message: result.error ?? "Generation failed.",
      shouldPoll: false,
    };
  }

  if (result.status === "cancelled") {
    return {
      status: "cancelled",
      message: "Generation was cancelled.",
      shouldPoll: false,
    };
  }

  if (
    result.requiresInput ||
    result.pendingInputs.length > 0
  ) {
    return {
      status: "waiting_for_input",
      message: "Your input is required to continue.",
      shouldPoll: false,
    };
  }

  switch (result.status) {
    case "queued":
      return {
        status: "queued",
        message: "Your request is in the queue.",
        shouldPoll: true,
      };

    case "in_progress":
      return {
        status: "generating",
        message: "Creating your advertisement...",
        shouldPoll: true,
      };

    case "completed":
      return {
        status: "completed",
        message:
          result.media.length > 0
            ? "Your creative is ready."
            : "Agent finished without returning media.",
        shouldPoll: false,
      };

    case "incomplete":
      return {
        status: "incomplete",
        message: "Generation could not be completed.",
        shouldPoll: false,
      };

    default:
      return {
        status: "unknown",
        message: "Unable to determine generation status.",
        shouldPoll: false,
      };
  }
}

// Cancellable delay
function waitForNextPoll(
  duration: number,
  signal: AbortSignal
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }

    const timer = setTimeout(() => {
      signal.removeEventListener("abort", handleAbort);
      resolve();
    }, duration);

    function handleAbort() {
      clearTimeout(timer);
      signal.removeEventListener("abort", handleAbort);
      reject(signal.reason);
    }

    signal.addEventListener("abort", handleAbort, {
      once: true,
    });
  });
}

// Track an existing Agent response
export async function pollAgentResponse(
  responseId: string,
  retrieveResponse: (
    id: string,
    signal: AbortSignal
  ) => Promise<AgentResult>,
  options: PollingOptions = {}
): Promise<AgentResult> {
  const id = responseId.trim();

  if (!id) {
    throw new Error("Response ID is required.");
  }

  const intervalMs = options.intervalMs ?? 3000;
  const timeoutMs = options.timeoutMs ?? 120000;

  if (
    !Number.isFinite(intervalMs) ||
    !Number.isFinite(timeoutMs) ||
    intervalMs <= 0 ||
    timeoutMs <= 0
  ) {
    throw new Error("Invalid polling configuration.");
  }

  const controller = new AbortController();

  const signal = options.signal
    ? AbortSignal.any([
        controller.signal,
        options.signal,
      ])
    : controller.signal;

  // Stop polling after timeout
  const timeout = setTimeout(() => {
    controller.abort(
      new Error("Generation status check timed out.")
    );
  }, timeoutMs);

  let handleAbort: (() => void) | undefined;

  const aborted = new Promise<never>((_, reject) => {
    handleAbort = () => reject(signal.reason);

    signal.addEventListener("abort", handleAbort, {
      once: true,
    });
  });

  try {
    while (true) {
      signal.throwIfAborted();

      // Retrieve existing response
      const result = await Promise.race([
        retrieveResponse(id, signal),
        aborted,
      ]);

      signal.throwIfAborted();

      // Prevent response mismatch
      if (result.responseId !== id) {
        throw new Error("Unexpected response ID.");
      }

      // Calculate current progress
      const progress = getGenerationProgress(result);

      // Notify the caller
      options.onProgress?.(progress, result);

      // Stop when polling is no longer required
      if (!progress.shouldPoll) {
        return result;
      }

      // Wait before checking again
      await waitForNextPoll(intervalMs, signal);
    }
  } finally {
    // Clean up timers and event listeners
    clearTimeout(timeout);

    if (handleAbort) {
      signal.removeEventListener("abort", handleAbort);
    }
  }
}