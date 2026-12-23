import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const AUTH_COOKIE = "product-studio-auth";
export const AUTH_DURATION_SECONDS = 8 * 60 * 60;

function authSecret(): string {
  const secret = process.env.DEMO_AUTH_SESSION_SECRET;

  if (!secret) {
    throw new Error("Demo auth session secret is not configured.");
  }

  // Bind development cookies to this server run. Production sessions keep
  // their configured lifetime across restarts.
  return process.env.NODE_ENV === "development"
    ? secret + ":" + process.env.STUDIO_DEV_RUN_ID
    : secret;
}

export function verifyDemoCredentials(
  loginId: string,
  password: string
): boolean {
  const expectedId = process.env.DEMO_AUTH_ID;
  const expectedPassword = process.env.DEMO_AUTH_PASSWORD;

  if (!expectedId || !expectedPassword) {
    return false;
  }

  const idBuffer = Buffer.from(loginId);
  const expectedIdBuffer = Buffer.from(expectedId);
  const passwordBuffer = Buffer.from(password);
  const expectedPasswordBuffer = Buffer.from(expectedPassword);

  const idMatches =
    idBuffer.length === expectedIdBuffer.length &&
    timingSafeEqual(idBuffer, expectedIdBuffer);

  const passwordMatches =
    passwordBuffer.length === expectedPasswordBuffer.length &&
    timingSafeEqual(passwordBuffer, expectedPasswordBuffer);

  return idMatches && passwordMatches;
}

export function createAuthCookieValue(): string {
  const loginId = process.env.DEMO_AUTH_ID;

  if (!loginId) {
    throw new Error("Demo auth ID is not configured.");
  }

  const expiresAt = Date.now() + AUTH_DURATION_SECONDS * 1000;
  const payload = `${loginId}:${expiresAt}`;
  const signature = createHmac("sha256", authSecret())
    .update(payload)
    .digest("base64url");

  return `${Buffer.from(payload).toString("base64url")}.${signature}`;
}

export function verifyAuthCookieValue(value: string): boolean {
  try {
    const [encodedPayload, signature] = value.split(".");

    if (!encodedPayload || !signature) {
      return false;
    }

    const payload = Buffer.from(encodedPayload, "base64url").toString();
    const expected = createHmac("sha256", authSecret())
      .update(payload)
      .digest("base64url");

    if (
      signature.length !== expected.length ||
      !timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expected)
      )
    ) {
      return false;
    }

    const separator = payload.lastIndexOf(":");
    const expiresAt = Number(payload.slice(separator + 1));

    return (
      payload.slice(0, separator) === process.env.DEMO_AUTH_ID &&
      Number.isFinite(expiresAt) &&
      expiresAt > Date.now()
    );
  } catch {
    return false;
  }
}

export async function requireDemoAuth(): Promise<boolean> {
  const authConfigured =
    Boolean(process.env.DEMO_AUTH_ID) &&
    Boolean(process.env.DEMO_AUTH_PASSWORD) &&
    Boolean(process.env.DEMO_AUTH_SESSION_SECRET);

  if (!authConfigured) {
    return false;
  }

  const cookieStore = await cookies();
  const value = cookieStore.get(AUTH_COOKIE)?.value;

  return Boolean(value && verifyAuthCookieValue(value));
}
