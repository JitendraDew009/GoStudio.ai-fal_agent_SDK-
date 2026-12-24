import { capabilities } from "./capabilities";
import { createFalClient } from "@fal-ai/client";

// Create a server-side fal client
export function getFalClient() {
  if (typeof window !== "undefined") {
    throw new Error("Fal client must only be used on the server.");
  }

  const apiKey = process.env.FAL_KEY;
  const access = capabilities();

  if (
    (process.env.VERCEL === "1" &&
      !access.liveGeneration &&
      !access.liveChat) ||
    process.env.STUDIO_OFFLINE !== "false" ||
    !apiKey
  ) {
    throw new Error("fal access is disabled or not configured.");
  }

  return createFalClient({
    credentials: apiKey,
  });
}

// Get the fal Agent SDK
export function getFalAgent() {
  if (!capabilities().liveChat)
    throw Error("fal Agent access is disabled.");
  return getFalClient().agent;
}
