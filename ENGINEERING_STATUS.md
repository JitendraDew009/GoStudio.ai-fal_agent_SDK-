# Engineering status

Updated: 2026-12-24

## Current milestone

Milestone 2 — durable same-demo-account project recovery, hosted generation ledger, and protected fal workflow. Local implementation and mock validation are complete. Cloud provisioning and hosted verification are intentionally pending approval.

## Architecture decisions

- Keep the existing Next.js 16 / React 19 application and Vercel as the only app host.
- Keep IndexedDB as the local cache. Use one private Supabase Storage bucket for original/generated/reference images and PostgreSQL for account-scoped project metadata, object paths, and the durable generation ledger.
- Supabase is not used for Auth. Existing demo login remains server-side; the owner identifier is derived from the configured demo account. Signed URLs are temporary and never stored as database identifiers.
- Apply the additive project and approval/usage migrations only after approval. No real database, bucket, or cloud operation has been verified.
- Retain SQLite for local development/tests only. Do not depend on local filesystem persistence in Vercel functions.
- Keep fal credentials server-side and require user approval before every paid image generation. A global request limit controls count, not currency.
- Use the fal Agent SDK for optional live creative discussion, but keep final image generation on the pinned direct fal queue endpoint. The Agent is instructed not to generate media and is configured to require review; the app does not approve Agent-initiated generation. This keeps the generation path single-image, idempotent, and controllable.
- Keep the approved image-only Product Studio workflow and avoid extra hosting/services or SaaS features.

## Completed and verified

- Implemented authenticated project and asset APIs, one-bucket private storage, content-addressed uploads, account scoping, short-lived signed URLs, path-only metadata, project restore/delete, and IndexedDB cache synchronization.
- Image assets are uploaded and verified before project metadata is committed. Cloud-save errors remain visible; ordinary saves do not remove older versions. Uploads retain the 4 MB cap and request-size validation.
- Hosted project availability and paid generation fail closed unless durable Supabase project storage and ledger readiness are present.
- Final image generation remains on the direct fal queue API with explicit approval, one image, duplicate prevention, no automatic provider retry, and usage accounting. Agent chat is optional and guarded; it must not silently approve generation.
- Added mocked tests for upload-before-metadata ordering, path-only metadata, same-account project restoration including versions and chat attachments, private bucket readiness, server-only Storage credentials, signed URL normalization/rejection, generation approval, idempotency, and local ledger restart.
- Latest validation: **33 tests passed, 1 isolated PostgreSQL test skipped, 0 failed**; TypeScript, ESLint, production build, and `git diff --check` passed. Tests do not call fal or Supabase.
- No Supabase resource, Vercel variable, live fal request, push, or deployment was performed.

## Current gaps

- Supabase migrations, private bucket, server-side credentials, and exact Vercel origin/CORS settings must be configured after approval.
- No live Supabase operation, same-account fresh-browser recovery, or deployed Vercel flow has been verified. Fresh-browser recovery depends on the cloud setup.
- No live fal generation has been tested. Provider permissions, image quality, latency, and credit usage remain unverified; routine tests use mocks.
- The shared demo login is not individual identity. Projects are scoped to that configured demo account; no cross-device sync between different accounts is implemented.

## Remaining checklist

- [x] Enable hosted Agent chat behind explicit Vercel, Supabase, fal, origin, and demo-auth configuration; require Agent generation review without auto-approving it.
- [x] Keep final image generation on the already guarded direct fal queue workflow, separate from Agent chat.
- [ ] Using the user's existing Supabase project and `product-studio-media` bucket, apply only the specifically reviewed migration and run non-paid database/storage checks.
- [x] Add focused mocked tests for Agent review settings and hosted capability gates.
- [x] Run tests, TypeScript, lint, production build, and `git diff --check` locally using mocks.
- [x] Update README with accurate product, architecture, setup, environment, migration, testing, deployment, and limitation instructions.
- [ ] After approval, configure the existing Supabase project and Vercel server-only variables; do not share their values in chat.
- [ ] After approval, verify anonymous rejection, authenticated storage, health status, and same-account recovery in a fresh browser on the existing Vercel deployment.
- [ ] Obtain explicit approval for any live provider test and its request/cost scope; do not treat a request quota as a monetary cap.
- [ ] Deploy only to the existing Vercel project after setup and approval; verify the production flow without claiming untested behavior.

## Environment and deployment

- `.env.local` is ignored. Secret values are intentionally not recorded here.
- Local `npm run dev` is intended to remain offline. `npm run dev:live` explicitly enables local paid image generation when the fal key is configured.
- Vercel is the existing deployment target. The last reported hosted health was `liveGeneration: false`; the current deployed runtime was not queried in this audit.
- Required hosted settings include exact approved origin, hosted-generation and generation flags, positive global request cap, fal key, demo-auth settings, Supabase URL, and server-only secret key. Configure values directly in service dashboards only after approval, never in chat or source. No hosted value or resource has been changed for this milestone.

## Verification commands

```powershell
npm.cmd test
npx.cmd tsc --noEmit
npm.cmd run lint
npm.cmd run build
git diff --check
```
