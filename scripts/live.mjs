import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
if (!process.env.FAL_KEY || process.env.VERCEL) {
  throw Error("Local live mode requires a fal key and a local server.");
}
// Only the image approval flow can spend credits. Keep chat planning local.
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const server = spawn(
  process.execPath,
  [next, "dev", "-H", "127.0.0.1", "-p", "3100"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      NODE_USE_SYSTEM_CA: "1",
      NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS: "1",
      STUDIO_LOCAL_LIVE: "1",
      STUDIO_OFFLINE: "false",
      FAL_GENERATION_ENABLED: "true",
      FAL_DIRECT_EDIT_ENABLED: "true",
      STUDIO_ALLOW_AGENT: "false",
      STUDIO_DAILY_LIMIT: process.env.STUDIO_DAILY_LIMIT ?? "2",
    },
  },
);
server.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
