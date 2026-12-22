import { cookies } from "next/headers";

import { AUTH_COOKIE } from "@/lib/demoAuth";

export async function POST() {
  const cookieStore = await cookies();

  cookieStore.set(AUTH_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });

  return Response.json({ success: true });
}
