import type {
  CreativeBrief,
  ClarificationQuestion,
} from "../types/creative";

// Find the next unanswered question
export function getNextQuestion(
  brief: CreativeBrief
): ClarificationQuestion | null {
  // Check platform
  if (!brief.platform) {
    return {
      id: "platform",
      question: "Where will you use this advertisement?",
      options: [
        "Instagram",
        "Website",
        "Marketplace",
      ],
    };
  }

  // Check visual style
  if (!brief.style) {
    return {
      id: "style",
      question: "What visual style would you prefer?",
      options: [
        "Premium",
        "Minimal",
        "Lifestyle",
      ],
    };
  }

  // No more questions required
  return null;
}

// Check whether the creative brief is complete
export function isBriefComplete(
  brief: CreativeBrief
): boolean {
  return (
    brief.prompt.trim().length > 0 &&
    brief.platform !== null &&
    brief.style !== null
  );
}