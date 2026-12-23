import { randomUUID } from "node:crypto";
import type { NextConfig } from "next";

// The dev server and its workers share a run ID. A fresh npm run dev
// starts with a fresh login, even if the browser retained the last cookie.
if (process.env.NODE_ENV === "development") {
  process.env.STUDIO_DEV_RUN_ID ??= randomUUID();
}

const nextConfig: NextConfig = {
  ...(process.env.STUDIO_PACKAGE === "true"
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
