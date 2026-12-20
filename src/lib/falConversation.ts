import { getFalAgent } from "@/lib/falClient";

// Create a new fal conversation
export async function createFalConversation(
  title: string
) {
  const agent = getFalAgent();

  const conversation = await agent.conversations.create({
    title: title.trim().slice(0, 120) || "New project",
  });

  return {
    id: conversation.id,
    title: conversation.title,
  };
}

// Retrieve an existing fal conversation
export async function getFalConversation(
  conversationId: string
) {
  const agent = getFalAgent();

  return agent.conversations.retrieve(conversationId);
}