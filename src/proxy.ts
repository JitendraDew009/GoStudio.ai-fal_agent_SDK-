import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const AUTH_COOKIE = "product-studio-auth";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/auth/")
  ) {
    return NextResponse.next();
  }

  const authConfigured =
    Boolean(process.env.DEMO_AUTH_ID) &&
    Boolean(process.env.DEMO_AUTH_PASSWORD) &&
    Boolean(process.env.DEMO_AUTH_SESSION_SECRET);

  if (!authConfigured) {
    if (process.env.NODE_ENV === "development") {
      return NextResponse.next();
    }

    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Authentication is not configured." },
        { status: 503 }
      );
    }

    return NextResponse.redirect(new URL("/login", request.url));
  }

  const cookie = request.cookies.get(AUTH_COOKIE)?.value;

  if (!cookie) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/api/:path*", "/login"],
};
