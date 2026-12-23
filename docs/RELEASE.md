# Product Studio pilot release

> Historical release measurements. The photo-only requirement below predates Create from text. See the [current handoff](HANDOFF.md) for current behavior and deployment status.

The current release is a single-host, login-protected image editor. It defaults to offline operation. Earlier audit and submission notes are historical. Video is excluded, projects stay in IndexedDB, and new projects require a photo. Text-only generation, user registration, tenant isolation, billing and cloud sync remain separate work.

## What was measured

The standalone Next.js build ran on Node 22.23.5 on Windows. Health reported both live capabilities off. The browser used temporary demo credentials, local fixtures and loopback, with external requests blocked.

| Local check | Result |
| --- | --- |
| Build, TypeScript, lint and offline tests | Passed, 16 tests |
| Brief and mock validation with one reference for all 12 placements | 12/12, median 24 ms, max 49 ms on the final run |
| Warm studio reload, desktop 1440 × 900 | 17 ms to first byte, 156 ms to first content |
| Warm studio reload, mobile viewport 390 × 844 | 17 ms to first byte, 128 ms to first content |
| Sample click to visible editor | 145 ms |
| Additional layouts | 1024 × 576, 768 × 1024, 360 × 720 |
| Negative checks | Missing login, missing approval, mismatched type, raw video, bad placement, oversized upload, fourth reference, overlong combined prompt rejected |
| Conversation | V3 and Original sent distinct files with the same attachment. Website and Minimal superseded Instagram and Premium. Changing source or size invalidated approval. Banner persisted on reopen. |
| Export | Full unchanged sample downloaded. Previewed fit and crop. Verified all 12 requested canvas dimensions with drawing and encoding stubbed. No new output image created. |

These single-machine observations do not establish internet latency, real device performance, concurrent capacity, encoded PNG quality or provider output. No paid calls were made. The standalone Node build was tested. The Linux container recipe needs a Docker host for validation.

## Campaign controls

Choose the campaign size in the composer. The choice applies to the next edit and defaults the export dialog. Source switches between the original and the selected version. Export photo works on uploads. Download V opens the selected version. Fit keeps all pixels visible on white. Crop uses the center and may cut off packaging. The full unchanged download preserves the source format.

| Placement | Available ratios |
| --- | --- |
| Instagram | Feed 4:5, Square 1:1, Story 9:16 |
| Facebook | Feed 1:1, Portrait 4:5, Landscape 16:9, Story 9:16 |
| Website | Wallpaper 16:9, Banner 21:9, Mobile 9:16 |
| Marketplace | Listing 1:1, Portrait 4:5 |

PNG output sizes are 1080 × 1350, 1080 × 1080, 1080 × 1920, 1920 × 1080 and 2520 × 1080 respectively for 4:5, 1:1, 9:16, 16:9 and 21:9. The provider plan requests one 1K image with the selected ratio. Export resizing cannot recover missing detail. Validate actual provider support before promising any placement.

## Rollout in order

1. Select a hosting project, cost ceiling and HTTPS hostname. Use one Linux Node server with a local persistent disk. Keep the source archive private. The Dockerfile builds from the lockfile and excludes local credentials. The build needs registry and font access. Set the working directory to the archive root. Use the platform PORT and check /login. The authenticated /api/health endpoint reports capabilities at request time.
2. Configure DEMO_AUTH_ID, DEMO_AUTH_PASSWORD and a random DEMO_AUTH_SESSION_SECRET through the host secret manager. Keep STUDIO_OFFLINE=true, FAL_AGENT_MODE=mock, STUDIO_ALLOW_AGENT=false, STUDIO_ALLOW_HOSTED=false and both FAL generation switches false. Omit the provider key. Use HTTPS for secure cookies. Keep the app behind limited pilot access. At the reverse proxy enforce request size limits allowing a 4 MB product and up to three 1.5 MB references plus multipart overhead, request rate limits, trusted forwarding headers and timeouts.
3. Mount a writable disk at /data for the non-root node user. SQLite requires local locking and one consistent database across restarts. Never use ephemeral or separately replicated disks for paid operations. Node 22 labels built-in SQLite experimental. Test volume persistence by restarting the staging instance with a dummy ledger entry. Back up before rollout. Do not mix newer jobs with old file locks. Reconcile any prior paid work before switching versions.
4. Run the protected offline pilot first. Repeat sign-in, upload, reference, preference correction, review, resize, download and reopen on desktop and physical mobile. Test the actual PNG output with an approved fixture. Check that login survives refresh and logout blocks API calls. Track errors and latency without logging prompts, file contents, cookies or keys.
5. Before any paid pilot agree on provider budget and the allowed request count. Restrict access. Hosted direct editing requires STUDIO_OFFLINE=false, STUDIO_ALLOW_HOSTED=true, STUDIO_ORIGIN matching the exact HTTPS origin without a trailing slash, STUDIO_DATA_DIR on the mounted disk, a positive integer STUDIO_DAILY_LIMIT, FAL_KEY, FAL_GENERATION_ENABLED=true and FAL_DIRECT_EDIT_ENABLED=true. The limit is global over a rolling 24 hours, not a dollar cap. Set provider spending limits independently. Live Agent chat remains development-only and separately gated by STUDIO_ALLOW_AGENT and FAL_AGENT_MODE. Production uses local brief preparation.
6. With explicit authorization verify one live edit, review label accuracy, reference fidelity, image dimensions, provider usage and download. Confirm only one charge and one version after refresh. Extend checks to remaining placements within budget. Stop tracking only stops local polling. For unknown submissions inspect provider history before reconciling. Never erase an unresolved ledger to force a retry. Terminal jobs release owner capacity. A confirmed failure still counts toward the conservative daily limit.
7. Before public paid access add individual identities, tenant-scoped project storage, quotas, abuse controls, privacy and deletion policies, reconciliation for unknown jobs, operational alerts and load testing. Monitor real-user p75 LCP, INP and CLS by device. Suggested targets are 2.5 s, 200 ms and 0.1 respectively. Measure queue wait and provider time separately from app latency.
8. Roll back by disabling new requests and preserving the ledger and previous release. Verify the health flags and reconcile pending provider jobs before restarting paid access. Disabling live access also stops remote status lookup.
