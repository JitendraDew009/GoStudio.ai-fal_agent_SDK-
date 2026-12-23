# Product Studio

For the current local pilot, test results and remaining work, see the [project handoff](docs/HANDOFF.md) and [single-session prompts](docs/CHAT_PROMPTS.md).

Product Studio is a conversational AI creative workspace for preparing and reviewing product advertisements. It supports image upload, URL import, creative clarification, prompt refinement, mock previews, saved project history, and a guarded real fal image-generation integration.

## Key features

- JPG, PNG and WebP product upload plus image URL import
- Campaign size picker for Instagram, Facebook, Website and Marketplace
- Original and version exports with fit or crop controls
- Text-only starting point for local live testing and a conversational mock assistant
- Platform and visual-style clarification
- Refinement-aware generation prompts
- Explicit generation approval
- Local mock advertisement preview
- Offline by default with optional controlled fal editing
- Generated image history and before/after canvas
- IndexedDB project persistence
- Demo login, logout and HTTP-only session cookies

## Technology

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS
- IndexedDB with `idb`
- fal Agent and direct fal image APIs

## Local setup

```powershell
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:3000`.

Use Node 22.23 or compatible newer Node with built-in SQLite. Demo credentials are required. Configure `.env.local` using `.env.example` for a full demo-login walkthrough.

## Environment variables

- `FAL_KEY`: server-side fal credential. Never expose it to client code.
- `FAL_AGENT_MODE`: use `mock` unless live Agent testing is explicitly approved.
- `FAL_GENERATION_ENABLED`: keep `false` unless live generation is explicitly approved.
- `FAL_DIRECT_EDIT_ENABLED`: keep `false` unless direct live editing is explicitly approved.
- `DEMO_AUTH_ID`: demo login ID.
- `DEMO_AUTH_PASSWORD`: demo password.
- `DEMO_AUTH_SESSION_SECRET`: HMAC secret for the HTTP-only demo session.

## Vercel reviewer deployment

Vercel is the only deployment target. Follow the [release checklist](docs/RELEASE.md#vercel-reviewer-release). Use the existing product-studio project with the Next.js preset and Node 22.x. Configure the three DEMO_AUTH variables separately for Preview and Production as sensitive server values. Omit the provider key. The checked-in configuration forces offline mode on Vercel.

Sign in, upload a photo or explore the sample, send a brief, choose a placement and style, review and approve, then choose Try mock preview. Compare, download and reopen in the same browser. This exercises local previews. Text-only creation requires live inference and cannot produce an image on the hosted reviewer build.

The optional local command `npm run dev:live` binds to http://127.0.0.1:3100 and can consume credits after approval. The normal local command uses port 3000. The two origins have separate histories.

## Generation safety

The live integration supports only approved fal image endpoints and requires:

- Explicit user approval
- A valid target platform
- A stable operation ID
- An authorized browser session
- A server-side model allowlist
- Server-side file validation
- Duplicate submission protection

Mock previews are created locally and are never presented as AI results.

## Security limitations

The current shared demo login is for a limited pilot. Projects stay in this browser. The SQLite job ledger requires one server with a persistent local volume. Public paid access requires individual identities and per-user quotas.

## Verification

```powershell
npm.cmd test
npx.cmd tsc --noEmit
npm.cmd run lint
npm.cmd run build
```

No live fal generation request is made by these commands.

## Documentation

- Architecture: `docs/ARCHITECTURE.md`
- Testing: `docs/TESTING.md`
- Demo walkthrough: `docs/DEMO_SCRIPT.md`
- Submission checklist: `docs/SUBMISSION_CHECKLIST.md`
