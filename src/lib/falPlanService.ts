import { getFalAgent } from "./falClient";

import {
  buildImageEditPlanStep,
} from "./falModelPolicy";

// Validate resource identifiers
function validateIdentifier(
  value: string,
  name: string
): string {
  const cleaned = value.trim();

  if (!cleaned) {
    throw new Error(`${name} is required.`);
  }

  return cleaned;
}

// Retrieve an existing Agent plan
export async function getAgentPlan(
  conversationId: string,
  planId: string
) {
  const conversation = validateIdentifier(
    conversationId,
    "Conversation ID"
  );

  const id = validateIdentifier(
    planId,
    "Plan ID"
  );

  const agent = getFalAgent();

  return agent.plans.retrieve(id, {
    conversation,
  });
}

// Prepare a single-step image editing plan update
export function prepareImageEditPlan(
  conversationId: string,
  revision: number,
  instruction: string
) {
  const conversation = validateIdentifier(
    conversationId,
    "Conversation ID"
  );

  if (
    !Number.isInteger(revision) ||
    revision < 0
  ) {
    throw new Error("Invalid plan revision.");
  }

  const step = buildImageEditPlanStep(instruction);

  return {
    conversation,

    expected_revision: revision,

    steps: [step],
  };
}

// Verify compatibility with installed SDK
type FalAgent = ReturnType<typeof getFalAgent>;

type PlanUpdate = Parameters<
  FalAgent["plans"]["update"]
>[1];

export function buildValidatedPlanUpdate(
  conversationId: string,
  revision: number,
  instruction: string
): PlanUpdate {
  return prepareImageEditPlan(
    conversationId,
    revision,
    instruction
  );
}