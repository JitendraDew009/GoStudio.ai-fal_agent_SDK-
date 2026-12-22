import { cookies } from "next/headers";

import {
  AUTH_COOKIE,
  AUTH_DURATION_SECONDS,
  createAuthCookieValue,
  verifyDemoCredentials,
} from "@/lib/demoAuth";

const loginAttempts = new Map<
  string,
  { count: number; resetAt: number }
>();

function isLoginRateLimited(ip: string): boolean {
  const now = Date.now();
  const record = loginAttempts.get(ip);

  if (!record || record.resetAt <= now) {
    loginAttempts.set(ip, {
      count: 1,
      resetAt: now + 15 * 60 * 1000,
    });
    return false;
  }

  if (record.count >= 5) {
    return true;
  }

  record.count += 1;
  return false;
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";

  if (isLoginRateLimited(ip)) {
    return Response.json(
      { error: "Too many login attempts. Please try again later." },
      { status: 429 }
    );
  }
  const body = await request.json().catch(() => null);
  const loginId =
    typeof body?.loginId === "string" ? body.loginId.trim() : "";
  const password =
    typeof body?.password === "string" ? body.password : "";

  if (!loginId || !password) {
    return Response.json(
      { error: "Login ID and password are required." },
      { status: 400 }
    );
  }

  if (
    !process.env.DEMO_AUTH_ID ||
    !process.env.DEMO_AUTH_PASSWORD ||
    !process.env.DEMO_AUTH_SESSION_SECRET
  ) {
    return Response.json(
      { error: "Demo authentication is not configured." },
      { status: 503 }
    );
  }

  if (!verifyDemoCredentials(loginId, password)) {
    return Response.json(
      { error: "Invalid login ID or password." },
      { status: 401 }
    );
  }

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
