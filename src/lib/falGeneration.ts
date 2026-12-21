import type {
  GenerationRequestInput,
} from "./falRequestBuilder";

import type {
  AgentResult,
} from "./falAgentService";

export type ExecuteGenerationInput =
  GenerationRequestInput & {
    approved: boolean;
  };

// Validate generation permissions
export function validateGenerationPermission(
  approved: boolean
): void {
  if (typeof window !== "undefined") {
    throw new Error(
      "Generation must run on the server."
    );
  }

  if (approved !== true) {
    throw new Error(
      "User approval is required before generation."
    );
  }

  if (process.env.FAL_AGENT_MODE !== "live") {
    throw new Error(
      "Live generation is disabled in mock mode."
    );
  }

  if (
    process.env.FAL_GENERATION_ENABLED !== "true"
  ) {
    throw new Error(
      "AI generation is currently disabled."
    );
  }
}

// Submit an approved generation request
export async function executeFalGeneration(
  input: ExecuteGenerationInput
): Promise<AgentResult> {
  // Check permissions before accessing the SDK
  validateGenerationPermission(input.approved);

  const { buildFalGenerationRequest } =
    await import("./falRequestBuilder");

  const { getFalAgent } =
    await import("./falClient");

  const { normalizeAgentResponse } =
    await import("./falAgentService");

  // Prepare generation request
  const request = buildFalGenerationRequest(input);

  // Initialize Agent SDK
  const agent = getFalAgent();

  // Submit request
  const response =
    await agent.responses.create(request);

  // Return normalized initial response
  return normalizeAgentResponse(response);
}