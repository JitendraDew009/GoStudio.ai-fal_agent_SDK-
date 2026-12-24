# Architecture

The current [hosted generation design](HOSTED_GENERATION.md) adds a transactional Supabase ledger for Vercel. The local SQLite ledger and IndexedDB project storage retain their existing roles.

## Client

- React 19 client components provide the creative workspace.
- ProjectContext owns the original product file and restored project.
- PreviewContext owns generated media and preview state.
- IndexedDB stores product files, messages, briefs and generated image blobs.

## Server

- App Router route handlers validate requests and credentials.
- Mock mode creates local previews in the browser.
- fal Agent routes handle conversational continuity without executing generation.
- Direct fal queue routes handle approved image editing only.
- HTTP-only cookies protect demo sessions.

## Generation lifecycle

1. The user prepares and approves a creative brief.
2. The client submits a stable operation ID.
3. The server validates approval, media, platform and execution flags.
4. Local development reserves and tracks the operation.
5. The client polls status and downloads completed image blobs.
6. Browser storage preserves generated versions and project history.

## Deployment limitation

Local development uses SQLite. Vercel uses Supabase PostgreSQL through a service-only RPC and never falls back to filesystem or memory. Hosted live generation remains disabled until the migration, credentials and explicit kill switch are configured.
