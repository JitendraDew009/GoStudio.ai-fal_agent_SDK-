# Product Studio | One milestone per chat

Open the existing repository in Codex. Paste the master prompt below with the milestone ID. You do not need to paste the conversation or all the prompts. In a plain ChatGPT chat, attach these two Markdown files and the relevant source files. A chat without workspace access cannot inspect your local machine or verify changes.

## Master prompt

```text
Continue my Product Studio / GoStudio take-home in D:\All Coding Stuff\GoStudio.ai\product-studio. Read AGENTS.md, docs/HANDOFF.md including the latest log entry, and only the requested milestone in docs/CHAT_PROMPTS.md. Check git status and recent commits. If files are unavailable, ask for them instead of guessing. Use current code as evidence. Do not restart the redesign or repeat finished work.

Execute M1 only. Work directly in the existing repo, preserve functionality, branding, local data and backend boundaries. Read the relevant installed Next.js guide before editing code. Use installed tools. Keep replies brief to conserve my usage. No video, no secret output, no image generation or credit use, no paid services, no push, no deployment or production changes without my explicit scope-specific permission in this chat. My infrastructure budget is ₹0. A previous chat's approval is not a new spending authorization.

Fix issues you find within this milestone. Run targeted tests and applicable lint, type and build checks. For UI changes, run the app, measure CSS viewport, capture desktop and mobile screenshots, inspect and iterate. Use isolated fixtures and prevent remote AI calls. Make small local commits for your changes only. Update docs/HANDOFF.md with actual results, what was simulated, unresolved risks, commit IDs, costs and next milestone. Finish with a short summary and one exact prompt for the next chat. Never label a partial check as production readiness.
```

Replace M1 with one ID below. Each section is also a standalone task prompt to append after the master prompt. The numbered order is recommended. M2 and M9 require separate decisions. If M2 is deferred, record that real output quality remains unverified and proceed to M3.

## M1 — End-to-end rehearsal with zero provider calls

Run the latest local build in an isolated browser with external provider traffic blocked. Use existing image files as deterministic provider responses, no new AI generation. Exercise both upload and text-only entry through review, approval, queue, completion, persistence, reopening and download. Verify the text request contains no image_urls. Confirm the first result becomes editable V1. Edit to V2 with a logo, return to V1 and make a different edit to V3. Assert actual source bytes, reference order, inherited instructions, ratio, approval reset and absence of V2-only details in V3. Check switching to Original, draft restore, undo/redo, cancel, refresh and double click. Check failed storage and a rejected provider request. Add repeatable regression tests. Fix failures. Record what the fixtures cannot establish. Recommend a minimal paid test with a cost estimate, without running it.

## M2 — Owner-controlled live evaluation

Start with a read-only readiness check. Verify the correct origin, model, pricing, balance if available without extra access, request limit and login. Explain what data would go to fal. Do not submit anything until I explicitly authorize the specific uploads, maximum number of images and maximum total cost in this chat. If zero spending is required or a safe cap cannot be established, stop at the checklist. Never retry an uncertain submission. Prefer me clicking the final approval myself.

With authorization, assess one text result and one follow-up edit within the approved budget. Suggested first prompt is “A cobalt-blue perfume bottle with a gold cap on black marble in warm sunlight, no lettering.” Follow-up is “Change only the background to deep green. Keep the same bottle, cap, framing and lighting.” Record status, latency, count, actual cost if observable, source lineage, resolution, download integrity and visual differences. Score subject, geometry, color, requested change and framing separately. Do not infer logo fidelity from an unbranded test. No extra generation for failures or variations without approval.

## M3 — Reliable jobs and spending controls

Review the actual submission and polling state machine, SQLite ledger, source validation and browser recovery. Test duplicate operations, parallel tabs, stale leases, server restarts, stopped tracking, uncertain submissions, provider errors, orphaned jobs, expired media and failed downloads. Add a user-visible way to resume or inspect pending work without resubmission. Make limits and failure messages accurate. Preserve fail-closed behavior. Exercise all scenarios offline and document remaining provider-specific unknowns.

## M4 — Accounts and isolation

Design the smallest safe transition from one demo login to individual accounts within the zero-cost constraint. Inspect existing authentication, local profile and browser storage. Propose the identity provider or storage decision if one is required. Do not sign up for services. Implement the approved local slice with session expiry, logout, server-side ownership checks, rate limits and isolation of drafts, projects, references, jobs and media. Preserve demo access for development. Test two users on one browser and separate browsers. Prove one cannot read or modify the other's data. Document account recovery gaps.

## M5 — Project and media persistence

Plan and implement account-scoped project persistence with the chosen local database and private storage adapter, retaining IndexedDB as appropriate. Define schema migrations, version ancestry, autosave conflicts, safe import of existing projects, deletion and retention. Never upload existing private projects automatically. Test reopen after restart, access checks, interrupted saves, storage exhaustion and backup restoration using test data. Record the remaining hosted prerequisites.

## M6 — Usage controls and safety

Add per-user and global request allowances, durable usage history, clear approval disclosures and a server-side emergency off switch. Review abuse prevention, size and decoded image limits, reference handling, URL import and privacy-safe logs. Test concurrency, failures and disabled mode. Do not add payments or charge anyone. Distinguish request limits from actual monetary caps and identify any reason a public release could cause an unexpected bill.

## M7 — Final UX, QA and evaluation

Run a full regression on the current commit. Test welcome, examples, slider, navigation, sign-in, profile, theme, reduced motion, upload, text start, Library drag/tap, long prompts, version selection, compare zoom, export, autosave, project management and destructive confirmations. Check 1440×900, 1280×800, 1024×576, 768×1024, 390×844 and 360×720 where practical. Revisit backdrop dismissal and Back/URL consistency. Inspect screenshots, keyboard access, zoom, touch and light/dark modes. Verify actual export dimensions with existing fixtures where allowed. Report reproducible timings with sample count and environment. Fix regressions and separate real-device evidence from emulation.

## M8 — Hosting decision and release rehearsal

Compare current official Vercel and Railway free terms, commercial eligibility, hard caps, data persistence, request sizes, cold starts and backups for this exact architecture. Reconcile the old Vercel pilot with local HEAD. Keep live generation blocked where durable job storage is missing. Rehearse the chosen build locally, including a restart, backup restore, secret inventory by name only, rollback plan and a go/no-go checklist. If ₹0 cannot be guaranteed, say so. No deployment, account creation or external changes.

## M9 — Authorized release only

Check the latest report, commit, host, project, environment, secret provisioning, cost limit and rollback plan. If I have not explicitly approved this exact release in the current chat, return just the missing decisions. Once authorized, release only the approved build and keep live inference disabled unless separately authorized. Verify the actual hosted URL, authenticated editor, cross-user isolation, upload, offline rehearsal, persistence after restart, error monitoring and rollback readiness. Do not publish secrets or claim launch success based only on a green build.

## When chat time is almost gone

```text
Stop adding scope. Save a compact checkpoint in docs/HANDOFF.md now. Include what changed, commit IDs, uncommitted files, tests passed/failed/skipped, screenshots, running services, provider requests or costs, blockers and the next exact action. Do not push, deploy, generate or expose secrets. Give me a one-paragraph prompt to resume in a fresh chat.
```
