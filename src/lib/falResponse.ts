import { getFalAgent } from "@/lib/falClient";

import {
  normalizeAgentResponse,
  type AgentResult,
} from "@/lib/falAgentService";

// Retrieve an existing Agent response
export async function getFalResponse(
  responseId: string
): Promise<AgentResult> {
  const id = responseId.trim();

  // Validate response ID
  if (!id) {
    throw new Error("Response ID is required.");
  }

  // Get server-side Agent SDK
  const agent = getFalAgent();

  // Retrieve existing response
  const response = await agent.responses.retrieve(id);

  // Convert SDK response into application format
  return normalizeAgentResponse(response);
}