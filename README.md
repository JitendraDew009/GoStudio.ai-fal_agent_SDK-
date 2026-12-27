# Product Studio

Product Studio helps sellers turn a product photo or a written idea into campaign imagery they can refine, compare, and download.

## Problem and solution

Small sellers need campaign imagery without a lengthy design process. Switching between a generator, an editor, and file storage makes it harder to preserve product details and track revisions. Product Studio keeps the brief, approved generation, and version review together so sellers can refine a result and export the version they prefer.

## What we built

| Feature | Why it matters |
| --- | --- |
| Photo upload, text prompts, and visual references | Start from an existing product or describe a new concept. Reuse logos and reference images from the Library. |
| Creative assistant and campaign sizes | Turn a plain-language idea into a brief and choose the placement, aspect ratio, and style before spending credits. |
| Approved generation and refinement | Generate one image at a time with fal Nano Banana 2.1 and refine the selected version. |
| Side-by-side comparison, slider, and version history | Check how the product changed, revisit earlier edits, and download the selected result. |
| Autosave and responsive workspace | Continue work on desktop or mobile, with browser caching and optional hosted project recovery. |

## Screenshots

[![Desktop workspace comparing an original product photo with a labeled local preview](docs/assets/workspace-desktop.png)](docs/screenshots/01-desktop.md)

[Open slideshow](docs/screenshots/01-desktop.md) · [Next screenshot →](docs/screenshots/02-mobile.md)

The gallery starts with desktop and mobile browser captures, followed by the design concepts.

## Architecture and system design

[![System architecture and request flow from the browser through Next.js, fal, and Supabase](docs/assets/architecture-system-design.png)](docs/assets/architecture-system-design.png)

Next.js server routes check the session, approval, and request limit before submitting to the pinned fal image queue. The fal Agent SDK can assist with the brief when enabled. Supabase PostgreSQL tracks hosted jobs and project metadata, and one private bucket stores originals, references, and generated versions. IndexedDB caches projects in the browser, and SQLite tracks local generation jobs.

## Run locally

Use Node.js 22. Copy [.env.example](.env.example) to `.env.local` and configure the demo login.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) for the offline workflow. For approved live image testing, run `npm run dev:live` and open [127.0.0.1:3100](http://127.0.0.1:3100).

## Existing Vercel deployment setup

1. Use the existing Vercel project with Next.js and Node 22. Apply the [Supabase migrations](supabase/migrations/) in order and verify the private `product-studio-media` bucket.
2. Configure the demo session, exact HTTPS origin, and server-only Supabase credentials. Use the variable checklist in [.env.example](.env.example). Keep generation disabled until storage and sign-in are verified. Set `STUDIO_VERCEL_LIVE=false` to disable hosted submissions on the next deployment.
3. Check authenticated `/api/health`, then verify sign-in, project restore, and the approved workflow on the deployed URL before advertising hosted availability.

## Safety and limitations

- Paid requests require explicit approval, an authenticated session, and a durable job reservation. Deduplication and one active job per owner prevent overlapping submissions. The rolling global limit counts requests, while an uncertain submission stays locked for review.
- Project access is scoped to the configured demo account. Hosted restore issues short-lived signed URLs from the private bucket.
- Offline previews are labeled. Hosted Supabase recovery and live generation remain pending end-to-end verification.

## Verify

```sh
npm test
npx tsc --noEmit
npm run lint
npm run build
```

Routine checks use fixtures or mocks. In the browser, sign in, upload a photo, prepare and approve a brief, try the local preview, then compare, download, and reopen the project.

## Future scope

- Verify hosted sign-in, fresh-browser project restore, and one approved generation and refinement on Vercel.
- Measure product and label fidelity, latency, and per-image cost across representative products.
- Improve recovery for interrupted jobs and add reusable brand kits and campaign presets.
