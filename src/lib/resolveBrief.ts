import type { ConversationMessage } from "@/types/conversation";
import type { CreativeBrief } from "@/types/creative";
export function resolveBrief(
  briefState: CreativeBrief,
  messages: ConversationMessage[],
) {
  const conversationText = messages
    .filter((item) => item.role === "user")
    .map((item) => item.content)
    .join("\n")
    .toLowerCase();

  const brief: CreativeBrief = {
    ...briefState,
    platform: conversationText.includes("instagram")
      ? "Instagram"
      : conversationText.includes("marketplace")
        ? "Marketplace"
        : conversationText.includes("website")
          ? "Website"
          : briefState.platform,
    style: conversationText.includes("premium")
      ? "Premium"
      : conversationText.includes("lifestyle")
        ? "Lifestyle"
        : conversationText.includes("minimal")
          ? "Minimal"
          : briefState.style,
  };

  return brief;
}
