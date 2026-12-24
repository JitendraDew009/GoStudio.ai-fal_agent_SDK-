# GoStudio take-home instructions

Follow the repository's [`AGENTS.md`](../AGENTS.md) for project context and the installed Next.js documentation requirements.

Keep work focused on the image-only take-home workflow and the existing Vercel deployment. Preserve the approved UI and IndexedDB cache. Use one private Supabase Storage bucket for originals and generated images, one minimal PostgreSQL project table for metadata and object paths, and PostgreSQL for the durable hosted generation ledger.

Hosted Agent chat is optional and explicitly gated. Final image generation uses the direct fal queue API to preserve one-image and no-provider-retry controls. Do not silently approve Agent-triggered generation.

Keep fal and Supabase credentials server-only. Never inspect or print secret values in tool output, commit environment files, or use provider credits during automated tests. Project metadata stores private object paths, never signed URLs. Require explicit approval before provisioning the bucket/database, paid requests, hosted secret changes, push, or deployment. A request quota is not a currency cap.

Before changes, inspect the worktree and relevant callers. After changes, run targeted tests and the applicable test, typecheck, lint, and build commands. Report exactly what was and was not verified.
