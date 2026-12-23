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

## Vercel reviewer release

1. Use the existing product-studio project in team jitendra-e9ce. Verify the candidate against local main. The previous Vercel upload did not establish a Git connection. Use the source allowlist in .vercelignore and never include environment files, local media, test output or credentials.
2. Use Next.js with Node 22.x, npm ci and npm run build. Set DEMO_AUTH_ID, DEMO_AUTH_PASSWORD and a strong random DEMO_AUTH_SESSION_SECRET as sensitive server variables for Preview and Production. Keep preview credentials distinct. Omit FAL_KEY for the offline review. Keep STUDIO_OFFLINE=true at build and runtime.
3. Verify a clean preview session through sign-in, photo upload, brief, approval, local preview, comparison, download, restore and logout. Check protected API responses and that liveChat and liveGeneration are false. Repeat on production only after the preview passes. History stays in IndexedDB per browser and origin. A reviewer needs their own photo or the sample.
4. For rollback, restore the last working Vercel deployment and its compatible configuration. Recheck authentication and health. A successful build or login page alone is insufficient.
5. For paid operation, first design a shared transactional store for session ownership, operation IDs, leases, quotas and terminal state. Local SQLite cannot coordinate Vercel instances. Require an approved budget and a private media access policy before enabling provider traffic. No external store is required for offline review.
