# Product Studio

Product Studio is a take-home assignment demonstrating an end-to-end product-advertising workflow: upload a product image, prepare a creative brief, approve an edit, generate and compare an image, then download it.

## What it does

- Upload JPG, PNG, or WebP images and optionally add visual references.
- Choose campaign placement and creative direction; refine the brief conversationally.
- Use the fal Agent SDK for optional live, image-aware creative discussion. Final image generation uses a pinned fal image endpoint after explicit approval.
- Use an offline local preview without contacting fal, or opt into real image generation.
- Compare originals and generated versions, review project history, and download results.
- Keep IndexedDB as a browser cache and use one private Supabase Storage bucket plus PostgreSQL for durable hosted project history and generation jobs.

## Architecture

- Next.js App Router, React, and TypeScript; Vercel is the only hosting target.
- Demo login remains server-side, using HTTP-only session cookies and environment-provided credentials. There is no Supabase Auth migration.
- Original images, generated versions, and chat reference images are saved in the existing private `product-studio-media` bucket. Project metadata, conversation/refinement history, version order, and object paths live in the `studio_projects` PostgreSQL table.
- Project records are scoped to the configured demo account by a server-derived account identifier. The Supabase secret key is used only by server routes.
- API reads issue signed image URLs valid for five minutes. Signed URLs are never stored in project metadata; only private object paths are.
- Images are uploaded before project metadata is committed. A failed cloud save stays visibly unsaved and can be retried; the local IndexedDB copy remains available as a cache.
- Supabase PostgreSQL also stores the hosted generation ledger, including approval, owner/session, request fingerprint, provider request ID, status, and request usage count. Local SQLite remains for local development only.
- fal Agent chat is optional and guarded by explicit server-side switches. It is instructed to wait for review before generation; the app does not approve Agent-initiated generation.
- Final image generation uses the direct fal queue API to request one image with provider retries disabled. It is separate from Agent chat to keep duplicate and cost controls explicit.

## Run locally

Requires Node.js 22 or newer.

```powershell
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:3000`. Local development is offline by default. Copy `.env.example` to `.env.local` and set demo login values to exercise the login flow. Never commit environment files.

`npm.cmd run dev:live` starts the separate opt-in local live-generation mode on `http://127.0.0.1:3100`. Live calls can consume fal credits; use it only when intentionally testing and approve each generation in the app.

## Existing Vercel deployment setup

Cloud resources and Vercel settings have **not** been provisioned or changed by this implementation. Before enabling hosted persistence, obtain approval, then in the intended Supabase project:

1. Apply the SQL migrations in `supabase/migrations/` in timestamp order.
2. Use the existing **private** Storage bucket named `product-studio-media`; do not create a duplicate or enable public access. No Supabase Auth or client-side service key is needed.
3. Confirm the project Data API is available to the server-side service key. Configure Storage CORS for the exact Vercel origin if required by the browser.

Set the following as server-side Vercel environment variables. Do not put secret values in source control, client variables, or chat:

- `FAL_KEY`
- `FAL_AGENT_MODE=live` and `STUDIO_ALLOW_AGENT=true` to enable live fal Agent chat.
- `FAL_GENERATION_ENABLED=true` and `FAL_DIRECT_EDIT_ENABLED=true` to enable image generation.
- `STUDIO_OFFLINE=false`, `STUDIO_ALLOW_HOSTED=true`, `STUDIO_VERCEL_LIVE=true`, and a positive `STUDIO_DAILY_LIMIT`.
- `STUDIO_ORIGIN` set to the exact HTTPS Vercel origin.
- `STUDIO_SUPABASE_URL` and `STUDIO_SUPABASE_SECRET_KEY` (server-only secret key).
- `DEMO_AUTH_ID`, `DEMO_AUTH_PASSWORD`, and a strong random `DEMO_AUTH_SESSION_SECRET`.

`/api/health` reports `projectPersistence: "supabase"` only when the project table and private bucket are available. Hosted live chat and paid generation remain unavailable until durable storage and the ledger are ready. A ready health response is not proof that a real fal generation succeeded.

## Safety and limitations

- Upload, chat/edit, generation, project, and job-status operations require the existing demo session. Generation also requires a trusted origin, explicit approval, validated input, an idempotent operation ID, and a ledger reservation.
- Product images and stored image versions are limited to 4 MB. Older objects are not removed during ordinary saves or version updates; deleting a project is an explicit action.
- The fal key and Supabase secret remain server-side. Expired or invalid Supabase credentials fail closed and surface save errors.
- The global daily limit is a request-count limit, not a dollar cap. Configure provider-side spending controls separately.
- Mock previews are labeled as mock and are not represented as AI-generated images.
- Projects sync for the configured demo account across browsers only after the user provisions the private bucket and applies the migrations. No cross-device sync, authentication platform, or extra hosting service is introduced.
- No live provider request, Supabase resource creation, Vercel configuration change, push, or deployment is performed by test/build commands.

## Verify

```powershell
npm.cmd test
npx.cmd tsc --noEmit
npm.cmd run lint
npm.cmd run build
git diff --check
```
