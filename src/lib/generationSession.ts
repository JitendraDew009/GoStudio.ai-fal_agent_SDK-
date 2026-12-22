import { cookies } from "next/headers";

import {
  createGenerationOwner,
} from "./generationTracker";

const SESSION_COOKIE = "product-studio-session";

const SESSION_DURATION = 60 * 60;

// Validate session identifier
function isValidSessionId(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

// Get existing session or create a new one
export async function getOrCreateGenerationSession(): Promise<string> {
  const cookieStore = await cookies();

  const existingSession =
    cookieStore.get(SESSION_COOKIE)?.value;

  if (
    existingSession &&
    isValidSessionId(existingSession)
  ) {
    return existingSession;
  }

  const ownerId = createGenerationOwner();

  cookieStore.set(SESSION_COOKIE, ownerId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DURATION,
  });

  return ownerId;
}

// Retrieve existing session without creating one
export async function getGenerationSession(): Promise<
  string | null
> {
  const cookieStore = await cookies();

  const ownerId =
    cookieStore.get(SESSION_COOKIE)?.value;

  if (!ownerId || !isValidSessionId(ownerId)) {
    return null;
  }

  return ownerId;
}
