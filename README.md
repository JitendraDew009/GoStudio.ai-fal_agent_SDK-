# Product Studio

Product Studio is a conversational AI creative workspace for preparing and reviewing product advertisements. It supports image upload, URL import, local video preview, creative clarification, prompt refinement, mock previews, saved project history, and a guarded real fal image-generation integration.

## Key features

- JPG, PNG and WebP product upload plus image URL import
- Local video upload and preview
- Conversational mock creative assistant
- Platform and visual-style clarification
- Refinement-aware generation prompts
- Explicit generation approval
- Local mock advertisement preview
- Development-only fal image-generation integration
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

In local development, authentication can be bypassed only when demo credentials are not configured. Configure `.env.local` using `.env.example` for a full demo-login walkthrough.

## Environment variables

- `FAL_KEY`: server-side fal credential. Never expose it to client code.
- `FAL_AGENT_MODE`: use `mock` unless live Agent testing is explicitly approved.
- `FAL_GENERATION_ENABLED`: keep `false` unless live generation is explicitly approved.
- `FAL_DIRECT_EDIT_ENABLED`: keep `false` unless direct live editing is explicitly approved.
- `DEMO_AUTH_ID`: demo login ID.
- `DEMO_AUTH_PASSWORD`: demo password.
- `DEMO_AUTH_SESSION_SECRET`: HMAC secret for the HTTP-only demo session.

Live and status generation routes are disabled outside local development.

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

The included demo authentication is suitable for an assignment demo, not enterprise identity management. Production operation locking and generation tracking are currently local-development mechanisms and must be replaced with durable server-side storage before hosted paid generation is enabled.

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
