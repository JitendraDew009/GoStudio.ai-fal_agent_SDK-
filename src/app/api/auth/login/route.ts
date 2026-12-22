import { cookies } from "next/headers";

import {
  AUTH_COOKIE,
  AUTH_DURATION_SECONDS,
  createAuthCookieValue,
  verifyDemoCredentials,
} from "@/lib/demoAuth";

export async function POST(request: Request) {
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
