import type {
  GeneratedMedia,
  GenerationState,
} from "../types/generation";

// Events that can update generation state
export type GenerationAction =
  | { type: "PREPARE" }
  | { type: "READY"; prompt: string }
  | { type: "START"; requestId: string }
  | { type: "SUCCESS"; media: GeneratedMedia[] }
  | { type: "FAIL"; error: string }
  | { type: "RESET" };

// Generation state transition logic
export function generationReducer(
  state: GenerationState,
  action: GenerationAction
): GenerationState {
  switch (action.type) {
    case "PREPARE":
      if (state.status === "generating") return state;

      return {
        status: "preparing",
      };

    case "READY":
      if (state.status !== "preparing") return state;

      return {
        status: "ready",
        prompt: action.prompt,
      };

    case "START":
      if (state.status !== "ready") return state;

      return {
        status: "generating",
        prompt: state.prompt,
        requestId: action.requestId,
      };

    case "SUCCESS":
      if (state.status !== "generating") return state;

      if (action.media.length === 0) {
        return {
          status: "failed",
          error: "No media was returned.",
        };
      }

      return {
        status: "completed",
        prompt: state.prompt,
        media: action.media,
      };

    case "FAIL":
      if (
        state.status !== "preparing" &&
        state.status !== "generating"
      ) {
        return state;
      }

      return {
        status: "failed",
        error: action.error,
      };

    case "RESET":
      return {
        status: "idle",
      };

    default:
      return state;
  }
}