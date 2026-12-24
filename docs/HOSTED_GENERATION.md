# Hosted image generation on Vercel

Product Studio uses SQLite locally and Supabase PostgreSQL on Vercel. Supabase stores job identifiers, owner IDs, fingerprints, leases, timestamps and state. Browser projects remain in IndexedDB. Approved image inputs go to fal. Returned fal image links should be treated as bearer links and kept out of logs and shared records.

The browser checks capabilities before offering paid generation. The API checks the demo session and exact HTTPS origin, validates inputs and atomically reserves the job before talking to fal. The shared database serializes reservations across deployment instances. Each owner can have one active job. The rolling limit is global for every deployment sharing the database. Give those deployments the same limit and only enable the intended origin. The limit counts requests and does not cap currency spend. A timed-out submission with unknown provider outcome stays locked and counts against the hosted limit until reconciled. Review fal's request history before manually resolving it.

## Set up Supabase

1. Create or choose a **Supabase Free** project in your own dashboard. Reserve a separate fresh project for concurrency testing when available. The Free plan includes 500 MB of database storage, permits two active Free projects, and can pause projects after one week of inactivity. Check current limits at [Supabase pricing](https://supabase.com/pricing). Vercel Hobby applies to personal and non-commercial use. Check terms before expanding beyond the take-home at [Vercel Hobby](https://vercel.com/docs/plans/hobby).
2. Open the SQL Editor and run [202612230001_generation_jobs.sql](../supabase/migrations/202612230001_generation_jobs.sql) once. It creates the tables in a private schema and exposes one function executable only by the server role. Leave the database switch off until ready to verify.
3. From the Supabase project API settings, copy the project HTTPS URL and a dedicated **Secret** key beginning with `sb_secret_`. Paste them directly into Vercel sensitive environment variables. The secret is privileged to the Supabase project. A dedicated project limits its scope. Keep the Data API enabled and its default public schema exposed for the restricted function. [Supabase API keys](https://supabase.com/docs/guides/api/api-keys).

## Vercel variables

Set these for the intended deployment environment. Use the exact HTTPS origin without a path or trailing slash. Leave paid generation disabled on any other environment.

| Variable | Value |
| --- | --- |
| `STUDIO_OFFLINE` | `false` for live mode. `true` for explicit offline review. |
| `STUDIO_ALLOW_HOSTED` | `true` |
| `STUDIO_VERCEL_LIVE` | `true` only when enabling hosted paid generation |
| `STUDIO_ORIGIN` | The exact approved deployment origin |
| `STUDIO_DAILY_LIMIT` | `5`, or a lower positive integer for a limited test |
| `FAL_GENERATION_ENABLED` | `true` |
| `FAL_DIRECT_EDIT_ENABLED` | `true` |
| `FAL_AGENT_MODE` | `mock` |
| `STUDIO_ALLOW_AGENT` | `false` |
| `STUDIO_SUPABASE_URL` | The Supabase project HTTPS URL |
| `STUDIO_SUPABASE_SECRET_KEY` | Supabase Secret key. Sensitive, server-only. |
| `FAL_KEY` | Existing authorized fal key. Sensitive, server-only. |
| `DEMO_AUTH_ID`, `DEMO_AUTH_PASSWORD`, `DEMO_AUTH_SESSION_SECRET` | Existing hosted login configuration. Sensitive, server-only. |

Deploy the approved source revision manually to the existing Vercel project using Next.js and Node 22.x. If uploading source directly, use the app files listed in `.vercelignore`, including the lockfile. Apply the SQL separately. Scope paid configuration to one origin. Confirm that authenticated `/api/health` reports `liveGeneration: false` before opening the SQL switch.

When authorized to enable generation, run this in the SQL Editor.

```sql
update studio_private.generation_settings set enabled = true where singleton;
```

Health should then report `liveGeneration: true`, `liveChat: false`, `offlinePreview: false`. Test unauthenticated and unapproved requests first. When explicitly authorized to use credits, approve one short text-to-image request, wait for V1, download and reopen it. Send one refinement with V1 selected, approve once and confirm V2, compare and download. Check fal usage and the Studio job records. If the first request remains uncertain, stop before approving a second.

For an isolated non-billable database contract test, apply the migration and enable the database switch on a fresh test project. Provide `STUDIO_TEST_SUPABASE_URL` and `STUDIO_TEST_SUPABASE_SECRET_KEY` privately in the test shell, then run `npm test`. This test creates dummy jobs and leaves accounting records. Use a fresh isolated ledger for each run. It never calls fal.

## Emergency disable and rollback

Run this in the SQL Editor for an immediate block on new reservations and new transitions to submission across deployments sharing the project.

```sql
update studio_private.generation_settings set enabled = false where singleton;
```

Requests that already entered submission may still be accepted or charged. Reconcile them with fal. Preserve the job table and leases. For a longer shutdown set `STUDIO_VERCEL_LIVE=false` in the relevant Vercel environment and redeploy. To return to explicit offline previews, set `STUDIO_OFFLINE=true` and redeploy. If the application needs rollback, restore the previous approved Vercel deployment after disabling paid generation, then verify sign-in and capability flags. The migration is additive and the old release ignores it, so database deletion is unnecessary.
