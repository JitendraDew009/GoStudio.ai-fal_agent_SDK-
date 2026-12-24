# Product Studio | Start here

**Latest reviewer checkpoint — main at e085cfb.** Vercel only. The earlier M1–M9 roadmap is deferred. Resume by checking the protected [preview](https://product-studio-3v9s457lb-jitendra-e9ce.vercel.app) in an authorized browser. Preview login variables were created as sensitive values. Keep protection on. Automated access via a shareable URL was rejected. Do not promote before verifying the hosted login, offline workflow, download, restore and logout. Production credentials and a fresh production deployment are still pending. Keep paid calls disabled.

The local Vercel build passed 24 tests, TypeScript, lint and build. Isolated Chrome exercised sign-in, product upload, two references, brief, approval, local preview, comparison, a 1,169,429-byte download, mobile layout, project restore and logout. Invalid requests returned 400, 413, 403 and 401 as expected. Read-only fal Agent SDK list and retrieve succeeded. No Agent run, paid generation or hosted inference was tested.

**Previous checkpoint** — Local pilot at code commit `21b25b2` on `main`. Last verified live state was a local server with real image generation enabled and local chat planning. No paid image was requested. This is not ready for public multi-user use.

**Context for the next chat** — The owner is Jitendra. This Next.js project began as the GoStudio take-home and is becoming an image-only campaign editor. Preserve the working take-home and the approved UI. Desktop comes first, with a usable mobile experience. The owner wants ₹0 infrastructure spending, short chats, verified changes and incremental local Git commits. This is a summary of repository evidence and reported checks, not access to previous chats. Check actual files and Git state before changing anything.

## Boundaries

- No push, redeployment, production changes, paid services, new subscriptions or real generation without fresh, scoped authorization. A live key check does not authorize a charge. Keep automatic generation and automatic retries off. No video. Use already installed tools unless the owner changes this constraint.
- Never print secret values, request keys in chat, upload local environment files or copy local credentials to hosting. Avoid sending private images to providers without explicit permission. Keep test fixtures separate from real projects. Do not reset the working tree or close someone else's server.
- Read root AGENTS.md and the relevant installed Next.js guide under `node_modules/next/dist/docs/` before coding. Use PowerShell, Node 22.23.5 as last tested, npm, Next.js 16.5.3, React 19.3.1, TypeScript, Tailwind, IndexedDB and Node SQLite. No dependency changes needed for the local pilot.
- The last code checkpoint was 12 local commits ahead of the cached origin/main at `3274f18`, before these handoff docs. This is not a fresh remote check. Never deploy origin/main or either old ZIP assuming it contains the latest code.

## Run and verify

From `D:\All Coding Stuff\GoStudio.ai\product-studio` run only what the selected milestone needs.

| Purpose | Command or location |
| --- | --- |
| Establish current state | `git status --short --branch` and `git log -6 --oneline` |
| Normal local mode | `npm.cmd run dev` at http://localhost:3000. Defaults offline. Check capabilities before testing. |
| Separate live image test | `npm.cmd run dev:live` at http://127.0.0.1:3100. Use that exact origin. No need to start this for offline tests. |
| Regression | `npm.cmd test`, `npm.cmd run lint`, `.\node_modules\.bin\tsc.cmd --noEmit`, `npm.cmd run build`, `git diff --check` |
| Production build | Keep STUDIO_OFFLINE true. Google fonts may need network access. The last Windows build used NODE_USE_SYSTEM_CA=1 and NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1. Keep TLS verification on. |

The two ports are separate browser origins. A project or login on one may be absent on the other. Check whether the servers are still running. A fresh dev run invalidates dev login sessions. Use the existing local login. Production still limits failed sign-ins. Profile setup is not account registration. After login inspect GET /api/health. Last live check returned liveGeneration true and liveChat false. If it differs, stop before any paid action. Never run an unfamiliar generation script as a smoke test.

## Current workflows and code map

1. **Entry and branding.** Signed-out root redirects to login. /welcome is the public showcase with examples and a fixed-image comparison reveal. Login has manual controls and a five-second rotating carousel. Keep the approved PS logo, sidebar states, symmetric gear, light/dark/system appearance, reduced motion and explanatory copy. Avoid emojis. See src/app, src/components/layout and src/components/ui.
2. **Start a project.** StudioWorkspace offers Upload photo and Create from text. Upload accepts JPG, PNG or WebP up to 4 MB, with drop, picker, URL and sample options. TextStart saves a browser-local draft, accepts a description, style and placement, shows the full instructions and asks for review. The first real result should become both the project source and V1. That last transition has not been observed with a paid result.
3. **Editor.** Original, Generated, Compare, side-by-side shared and independent zoom, slider zoom, pan, pinch, wheel, fit and auto-hiding controls. Local undo/redo, project naming and renaming, autosave status, retry, project previews, open/delete and in-app new-project confirmation. Distinguish Back to start from removing an attachment. Mobile Studio, Chat, Library and Projects remain important.
4. **Assistant.** Expandable composer, attachment previews in messages, Library upload and reuse, drag to prompt or tap to attach. Up to three references, 1.5 MB each after preparation. Send a message to apply reference changes. Selecting a source controls which image goes first. Approval should invalidate after changing the source, references, instructions or placement. The live launcher keeps chat planning local. No separate Claude API integration was verified.
5. **Campaigns.** Instagram Feed 4:5, Square 1:1, Story 9:16. Facebook Feed 1:1, Portrait 4:5, Landscape 16:9, Story 9:16. Website Wallpaper 16:9, Banner 21:9, Mobile 9:16. Marketplace Listing 1:1 and Portrait 4:5. Styles are Premium, Minimal and Lifestyle. Original download, fit and center crop are available. Export targets are 1080×1350, 1080×1080, 1080×1920, 1920×1080 and 2520×1080 by ratio. A resized export does not establish actual provider resolution.
6. **Generation.** TextStart → LiveGenerationButton → generationApi → POST /api/generate → falImageRequest and falImageExecution → /api/generate/status → generationResultApi. Explicit text mode omits media and references and targets google/nano-banana-2.1. Edits target google/nano-banana-2.1/edit. Both request one 1K PNG. Poll the shared base queue. ChatPanel and ClarificationPanel handle photo edits. See src/lib/campaign.ts, promptBuilder.ts, resolveBrief.ts and references.ts. The combined instruction limit is 10,000 characters.
7. **Consistency.** PreviewContext records per-version message IDs and brief. versionContext.ts selects the branch plus uncommitted follow-ups. ChatPanel and useAutosave use that context. Legacy projects without metadata fall back to the transcript. The first text result may appear twice as Original and V1. Verify that switching versions, undo, changing to Original, reloading and replacing references do not mix branches. Product identity, logo and label preservation depend on model output.
8. **Persistence and spending.** IndexedDB stores projects and images, localStorage holds pending operation IDs and the text draft. Browser storage is local and not user-isolated cloud storage. JobLedger uses STUDIO_DATA_DIR or the user's .product-studio directory. SQLite keeps leases, operation fingerprints, owner sessions and request IDs. The live launcher defaults to two submissions per rolling 24 hours across the ledger, subject to STUDIO_DAILY_LIMIT. This is not a currency cap. Definite rejections release the lease. A timeout with unknown submission status stays locked. Stopping polling does not cancel remote work. Never delete the ledger to bypass a limit. Recovery of uncertain submissions needs further work.

## Evidence and limits

| Check | Last observed result |
| --- | --- |
| Latest code | 22/22 offline tests, lint and production build including TypeScript passed. Tests cover auth lifecycle, models, campaign settings, approvals, references, malformed inputs, jobs, polling, budgets, text mode and branching. |
| Actual API authentication | Read-only existing-job status returned HTTP 200. The app's own fal SDK also read the status. No new generation, image download from that job or credit spend. This does not prove a positive balance, submission permission or output quality. |
| Local live launcher | Login, authenticated health and workspace returned 200 on port 3100. Real image generation enabled, agent chat off. No live submission. |
| Browser rehearsal | Isolated local production build with test credentials. Text-only Website 21:9 validation returned the text endpoint, null media and zero references. Desktop 1280×800 and mobile 390×844 screenshots exposed a clipped action. Compact review fixed it. Mobile width measured 390. Browser checks stopped before generation. |
| Earlier checks | 12/12 placement validations in two local runs. Standalone median 24 ms, maximum 49 ms. Vercel-configured local run median 60 ms, maximum 201 ms. Earlier sample opens, source switching, approval reset, unchanged download, small screens and fit/crop were checked. Export dimensions used stubbed drawing and encoding. These are neither hosted performance benchmarks nor a complete retest of the latest code. |
| Still unverified | Paid text → V1 → edit → branch → download, generated file quality and dimensions, exact logo/text fidelity, real-world costs, provider failures, device testing, sustained load, cloud recovery, cross-user isolation and Linux container execution. |

Local screenshots under test-output are not tracked. Look for text-home.png, text-review.png and text-mobile.png. The original design references are the user's 11 ChatGPT PNGs on D: from Dec 22, 2026, plus product.jpg and the supplied advertisement.png. Do not assume another machine has these assets. Older notes in RELEASE.md, BACKEND_AI_AUDIT.md, FINAL_REPORT.md and UI_REDESIGN_STATUS.md describe earlier milestones. Current code wins on conflicts.

## Deployment history and decision

An earlier login-protected build at `c188e47` was deployed to Vercel Hobby, project product-studio, team jitendra-e9ce. The deployment reported READY and https://product-studio-eight-sepia.vercel.app/login returned 200. Hosted login setup was blocked when automatic approval review rejected transmitting generated credentials. A working hosted sign-in was never verified. No subsequent code was deployed. Vercel live AI is deliberately blocked because the current job store needs persistent disk. Do not just remove the guard.

The owner selected Vercel only for a reviewer release. Preserve the local packaging workflow. No paid resources or generation without explicit approval.

## Next sessions

Use [CHAT_PROMPTS.md](./CHAT_PROMPTS.md). Start with M1. Keep real tests separate from no-spend work. Before a public launch, replace shared demo auth, isolate projects per account, protect media and API access, add enforceable quotas, handle interrupted jobs, test recovery and measure performance. Retain the pilot until migrations and rollback are tested.

### Session log

- Baseline `e085cfb` plus in-progress hosted implementation — Added Supabase PostgreSQL ledger adapter and migration, hosted fail-closed capability checks, status-route origin protection, and local ledger quota hardening. Added 27 automated tests (26 passing, 1 skipped awaiting an isolated PostgreSQL database). TypeScript, ESLint and the Next.js production build pass. Desktop 1280×800 and mobile 390×844 login screenshots showed no horizontal overflow; no paid fal request or live hosted database test was performed. Remaining: create a Supabase project manually, apply the migration, add Vercel secrets, enable the SQL kill-switch only after authorization, and optionally run the isolated PostgreSQL contract test.

- Baseline `21b25b2` — Core text and photo workflows implemented locally. 22 tests passed. M1 next. No current authorization to spend, push or deploy.
- Append one short line per chat with the code commit, checks, limits, any provider spend or deployment, unresolved defects and next prompt. Update the top checkpoint if the next milestone changes.
