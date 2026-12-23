# Product Studio backend and AI audit

> Historical audit. The current pilot includes SQLite job tracking and a separate text-only path. See the [current handoff](HANDOFF.md) before planning work.

Reviewed application revision `7b200bb`. No runtime changes. Tests used the local production build on loopback with temporary demo credentials, mock chat, an empty provider key and both direct generation switches off. The browser allowed only local assets, login and chat. HTTP tests posted only mock validation requests to generation. No preview was rendered by the generator. Polling tests replaced fetch entirely and reused an existing WebP. No provider requests or external uploads were made.

## Observed behavior

| Check | Result |
| --- | --- |
| Authentication | Signed-out health, chat, generation, status, verify and agent requests returned 401. Login succeeded, logout restored 401 for chat, and signing in again worked. Authenticated health reported liveGeneration false. |
| Chat | Zero, one and three valid references returned 200 with matching metadata. Four references, missing product and invalid file header returned 400. Mock replies are keyword-based and do no visual analysis. |
| Browser follow-up | Open the sample with V3 selected. Attach coffee.webp and send “Switch to Minimal for Website and use this color palette”. Chat received azeel.webp (original) and coffee.webp. Review changes retained Instagram and Premium. The new instruction and reference survived reload and reopening. |
| Brief | Supported choices returned ready. Invalid style returned 400. A 9,500-character request with Instagram, Premium and preservation enabled became 10,279 characters and failed generation validation with 400. Chat separately accepted 10,001 characters. |
| Mock generation validation | Approved valid request returned ready and an empty generatedMedia array. Missing approval, missing media, four references and an oversized prompt returned 400. A 4,000,001-byte file returned 413. |
| Inconsistent validation | Mock generation accepted an unknown platform and an MP4-labelled dummy file. Chat and mock generation accepted JPEG bytes labelled PNG. Reference validation is stricter. |
| Production boundaries | Authenticated status returned 403. Agent and verify stubs returned 404. Active chat is POST /api/chat. The stubs do not measure provider connectivity. |
| Offline tests | 13 tests passed. New coverage checks three platform crops, job ownership and mock isolation, queue through download using an existing fixture, terminal failure and cancellation. Run `npm test`. These tests do not contact fal. |

## Integration map

- ChatPanel sends the original and active attachments. In development, chat can call the fal Agent SDK with text, the product and additional images, and reuse a conversation ID. No separate Anthropic client or explicit Claude selection was found. The account's available models and billing cannot be inferred from source.
- ClarificationPanel builds final instructions locally from the initial brief plus user refinements. Assistant replies are not automatically converted into edit instructions. The latest sent user message supplies edit references. Unsent attachment changes need a message.
- LiveGenerationButton sends a separate direct request. The active builder targets google/nano-banana-2.1/edit, one 1K PNG, product first and up to three references. Instagram uses 4:5, Website 16:9 and Marketplace 1:1. These are configured values, not provider compatibility guarantees. Product preservation is a prompt instruction.
- The chat and generation APIs require a product file. The model allowlist alone does not implement text-to-image. Treat a text-only entry point as a separate scope decision.
- Jobs are tracked in process memory. The browser remembers pending IDs in session storage. Projects and downloaded blobs are browser-local. Production live chat, generation and polling are blocked. Development image submission also checks the local port 3000 origin.

## Fix order and acceptance checks

### 1. Protect approval and recovery before paid testing

- [Generation route](../src/app/api/generate/route.ts) and [tracker](../src/lib/generationTracker.ts) count every tracked fal job for an hour, including completed and failed jobs. Status never transitions the tracker to a terminal state. The check happens before asynchronous upload, and registration happens after submission. Independent submissions can overlap. Capacity errors after provider acceptance can lose tracking. Reserve owner capacity atomically before uploads, then release it on known terminal states while retaining result access.
- [Reservation](../src/lib/generationGuard.ts) writes a create-only lock before upload without saving the provider request ID. [Client](../src/components/LiveGenerationButton.tsx) keeps operation IDs after errors. A failed upload can leave the same operation permanently blocked. A lost submission response cannot be reconciled from a lock alone. Persist operation state and request mapping. Distinguish safe pre-submit failures from uncertain submissions. Resume known jobs, never automatically resubmit uncertain ones. Test double-click, parallel tabs, upload failure, lost response, restart and a second edit after completion using fake provider responses.
- [Chat](../src/app/api/chat/route.ts) uses FAL_AGENT_MODE independently of the direct-edit flags. [Health](../src/app/api/health/route.ts) reports only direct editing. A false liveGeneration flag alone does not establish offline chat. Make both capabilities explicit, enforce a single offline override, bind agent conversations to their owner and confirm tool restrictions before enabling Agent calls. The code asks the Agent to avoid generation in text. No explicit tool policy is passed in this call. Handle pendingInputs in the UI or fail closed.
- [Approval](../src/components/GenerationApproval.tsx) compares prompt and file only. Bind approval to an immutable snapshot including ordered references, source version and output settings. Require fresh review after any change.

### 2. Make edits match user intent

- [Brief resolution](../src/lib/resolveBrief.ts) searches the entire transcript in a fixed priority order. Prefer the latest explicit selection or change, allow manual corrections, and ask when ambiguous. Verify the sample follow-up above yields Website, Minimal and 16:9.
- [Chat](../src/components/ChatPanel.tsx) and [submission](../src/components/LiveGenerationButton.tsx) use selectedFile even while viewing a later version. Offer an explicit Original or selected-version source. Show the exact source and references at approval. Verify chat and submission receive the same bytes after reopening.
- Validate the composed prompt length before showing ready, including refinements and reference instructions. Give actionable feedback without dropping text.

### 3. Align mock and live validation

- Mock uses falRequestBuilder and a placeholder URL. Direct editing uses falImageRequest. Mock does not exercise the actual crop, reference order or edit payload. Pass platform from GenerationApproval and share a pure edit planner using offline fixture URLs. Keep mock validation free of remote calls.
- Enforce matching image signatures and MIME types consistently. Remove legacy video acceptance in image-only submission. Retain compatibility with saved projects separately.
- Confirm downloaded file extensions follow the returned MIME type. generationResultApi accepts JPEG and WebP but names all downloads PNG.

## What remains unverified

Provider credentials, model access, actual image understanding, logo fidelity, output quality, remote cancellation, billing, real queue behavior and hosting were outside this audit. Stop tracking cancels local polling only. The next milestone can be completed using offline fixtures before considering a separately authorized live test.
