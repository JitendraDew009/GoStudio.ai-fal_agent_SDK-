# Product Studio

**[Open the live Product Studio demo](https://product-studio-eight-sepia.vercel.app/welcome)**

Product Studio helps sellers turn a product photo or a written idea into campaign imagery they can refine, compare, and download.

## Problem and solution

Small sellers need campaign imagery without a lengthy design process. Switching between a generator, an editor, and file storage makes it harder to preserve product details and track revisions. Product Studio keeps the brief, approved generation, and version review together so sellers can refine a result and export the version they prefer.

## Version 1 — Image workflow

Start with a product photo or describe an image in the prompt box. Set a campaign format, approve one fal generation, then compare, refine, and download the result. Saved projects let users pick up where they left off.

| Feature | Why it matters |
| --- | --- |
| Photo upload, text prompts, and Library | Start from a product photo or a written idea. Upload multiple images to the Library, open one in the editor, or drag photos and logos into the chat composer as references. |
| Conversational assistant and campaign brief | Ask for suggestions, tell the assistant what to keep or remove, and revise the brief and references before approving a new image. |
| Approved generation and refinement | Generate one image at a time with fal Nano Banana 2.1 and refine the selected version. |
| Side-by-side comparison, slider, and version history | Check how the product changed, revisit earlier edits, and download the selected result. |
| Campaign-ready PNG downloads | Pick an Instagram, Facebook, website, or marketplace size. **Crop** automatically fills the selected frame with a centered crop. **Fit** keeps the whole image and fills any unused space with white. |
| Guided workspace and appearance | A plain-language prompt, labeled controls, and a brief review guide sellers through the workflow. Use Light or System to match your preference, or Dark for a lower-glare background when judging image color and contrast. |
| Autosave and responsive workspace | Continue work on desktop or mobile, with browser caching and optional hosted project recovery. |

Good campaign ideas take a few rounds to develop. The conversation keeps the selected image version, relevant instructions, and attached references together, so sellers can refine the direction without starting over. They can review the planned changes, revise them in chat, and approve generation when the brief is ready. This avoids spending image credits on every suggestion.

I added sized exports because I often had to reopen a downloaded image in another editor just to make it fit a different website or placement. Once you choose the size and framing, Product Studio prepares the download in one click.

## Screenshots

[![Product Studio sign-in screen with the Olive skincare campaign preview](screenshots/sign-in-olive.png)](docs/screenshots/01-sign-in.md)

[Open slideshow](docs/screenshots/01-sign-in.md) · [Next screenshot →](docs/screenshots/02-desktop.md)

The gallery opens with the sign-in screen, followed by desktop and mobile workspace captures and design concepts.

## Architecture and system design

[![Product Studio high-level architecture and low-level request flow](Product_Studio_Architecture.png)](Product_Studio_Architecture.png)

- **High-level design (HLD).** The React workspace talks to Next.js routes on Vercel. The fal Agent SDK can help shape the brief, and the pinned fal image endpoints produce the result. Supabase PostgreSQL tracks hosted jobs and project metadata, and private Storage holds the images. IndexedDB caches browser projects, and SQLite tracks local jobs.
- **Low-level design (LLD).** The server validates the session and approved request, then reserves a job under the rolling limit and submits one image to fal. The browser polls for the result, displays it for comparison, and saves it as a version. Hosted restore uses short-lived signed URLs for the saved images.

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

## Version 2 — Priorities

1. **Recover interrupted generation.** Resume tracking after a disconnect so users can retrieve a result without risking a duplicate charge.
2. **Add filters and basic edits.** Let sellers adjust brightness, contrast, color, and framing without leaving the workspace.
3. **Add brand kits and campaign presets.** Reuse logos, styling, and formats across product listings.
4. **Bring back video when model access is available.** Add text-to-video for new clips and video-to-video for refining footage sellers already have.
5. **Show costs before approval.** Give users an estimate alongside the campaign settings so they can decide whether to spend credits.
6. **Add individual accounts.** Give each seller a private workspace and project history.

## Trade-offs

- **Video moved out of Version 1.** The fal API access available for this build covered Nano Banana text-to-image and image-to-image editing. It did not include video generation. I removed the video option and used that time to finish the image workflow from prompt and approval through refinement and export.
- **One pinned model family.** Deferring a model picker kept output settings, approval, and cost controls predictable.
- **Separate brief and generation paths.** The assistant helps define the edit. The direct image queue gives the app explicit control over approval, duplicate prevention, and job tracking.
