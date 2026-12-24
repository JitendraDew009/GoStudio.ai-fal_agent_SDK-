import type { getFalAgent } from "./falClient";

type Agent = ReturnType<typeof getFalAgent>;
type AgentRequest = Parameters<Agent["run"]>[0];
type AgentMessage = Extract<AgentRequest["input"], unknown[]>[number];

export function buildFalChatRequest(
  conversation: string,
  content: AgentMessage["content"],
): AgentRequest {
  return {
    conversation,
    input: [{ role: "user", content }],
    fal: {
      generation_settings_overrides: {
        reviewBeforeGenerating: true,
      },
    },
  };
}
