import { capabilities } from "./capabilities";
import { createFalClient } from "@fal-ai/client";

// Create a server-side fal client
export function getFalClient() {
  if (typeof window !== "undefined") {
    throw new Error("Fal client must only be used on the server.");
  }

  const apiKey = process.env.FAL_KEY;

  if (
    (process.env.VERCEL === "1" && !capabilities().liveGeneration) ||
    process.env.STUDIO_OFFLINE !== "false" ||
    !apiKey
  ) {
    throw new Error("FAL_KEY is missing from environment variables.");
  }

  return createFalClient({
    credentials: apiKey,
  });
}

// Get the fal Agent SDK
export function getFalAgent() {
  if (process.env.VERCEL === "1")
    throw Error("Hosted Agent access is disabled.");
  return getFalClient().agent;
}
