import type { AgentResult } from "./falAgentService";

export type ProgressStatus =
  | "queued"
  | "generating"
  | "waiting_for_input"
  | "completed"
  | "incomplete"
  | "failed"
  | "cancelled"
  | "unknown";

export type GenerationProgress = {
  status: ProgressStatus;
  message: string;
  shouldPoll: boolean;
};

// Convert SDK response into UI-friendly progress
export function getGenerationProgress(
  result: AgentResult
): GenerationProgress {
  // Handle failed execution
  if (result.status === "failed") {
    return {
      status: "failed",
      message: result.error ?? "Generation failed.",
      shouldPoll: false,
    };
  }

  // Handle cancellation
  if (result.status === "cancelled") {
    return {
      status: "cancelled",
      message: "Generation was cancelled.",
      shouldPoll: false,
    };
  }

  // Handle pending approvals and questions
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