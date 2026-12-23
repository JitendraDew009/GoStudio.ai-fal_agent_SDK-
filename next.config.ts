import { randomUUID } from "node:crypto";
import type { NextConfig } from "next";

// The dev server and its workers share a run ID. A fresh npm run dev
// starts with a fresh login, even if the browser retained the last cookie.
if (process.env.NODE_ENV === "development") {
  process.env.STUDIO_DEV_RUN_ID ??= randomUUID();
}

const nextConfig: NextConfig = {
  ...(process.env.NODE_ENV === "development" &&
  process.env.STUDIO_LOCAL_LIVE === "1"
    ? { distDir: ".next/live" }
    : {}),
  env: { NEXT_PUBLIC_STUDIO_VERCEL: process.env.VERCEL === "1" ? "1" : "0" },
  ...(process.env.VERCEL !== "1" && process.env.STUDIO_PACKAGE === "true"
    ? { output: "standalone" as const }
    : {}),
  poweredByHeader: false,
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
