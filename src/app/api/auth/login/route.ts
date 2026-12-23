import { getOrCreateGenerationSession } from "@/lib/generationSession";
import { cookies } from "next/headers";

import {
  AUTH_COOKIE,
  AUTH_DURATION_SECONDS,
  createAuthCookieValue,
  verifyDemoCredentials,
} from "@/lib/demoAuth";

// Only failed credentials in production count toward the temporary limit.
const failures = new Map<string, { count: number; resetAt: number }>();

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const loginId = typeof body?.loginId === "string" ? body.loginId.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!loginId || !password) {
    return Response.json(
      { error: "Login ID and password are required." },
      { status: 400 },
    );
  }

  if (
    !process.env.DEMO_AUTH_ID ||
    !process.env.DEMO_AUTH_PASSWORD ||
    !process.env.DEMO_AUTH_SESSION_SECRET
  ) {
    return Response.json(
      { error: "Authentication is not configured." },
      { status: 503 },
    );
  }

  const ip =
    process.env.NODE_ENV === "production"
      ? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        "unknown"
      : null;
  const now = Date.now();
  const failure = ip ? failures.get(ip) : undefined;
  if (failure && failure.resetAt > now && failure.count >= 5) {
    return Response.json(
      { error: "Too many failed sign-ins. Please try again later." },
      { status: 429 },
    );
  }

  if (!verifyDemoCredentials(loginId, password)) {
    if (ip) {
      if (failure && failure.resetAt > now) failure.count += 1;
      else failures.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    }
    return Response.json(
      { error: "Invalid login ID or password." },
      { status: 401 },
    );
  }

  if (ip) failures.delete(ip);
  await getOrCreateGenerationSession();
  const cookieStore = await cookies();

  cookieStore.set(AUTH_COOKIE, createAuthCookieValue(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: AUTH_DURATION_SECONDS,
  });

  return Response.json({ success: true });
}
