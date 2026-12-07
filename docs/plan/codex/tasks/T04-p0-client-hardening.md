---
id: "T04"
title: "Prototype client hardening — unlock, safe fetch, text-first voice/photo, downscale, safe storage, deck export"
milestone: "P0"
repo: "prototype — C:\\\\Projects\\\\translator (worktree from p0/base with T02 and T03 merged)"
lane: "proto-client"
size: "M"
depends_on: ["T02", "T03"]  # after T03: both touch test/translation-speed.test.cjs
scope_paths: ["public/index.html", "public/learning.js", "test/client-hardening.test.cjs", "test/helpers/translator-ui.cjs", "test/streaming-ui.test.cjs (harness wiring only)", "test/translation-speed.test.cjs (harness wiring only)"]
acceptance_tests: ["test/client-hardening.test.cjs"]
preinstalled_deps: []
owner_inputs: "none"
---

# T04 · Prototype client hardening

## Goal
Make the live prototype safe to use behind the new gate and **protect every prototype user's learning progress** before it's migrated: unlock screen, friendly errors, text-first voice/photo, client-side image downscaling, robust microphone handling, **no base64 audio in localStorage with every write guarded**, an **"Export my deck (JSON)"** button that the rebuild imports later, and a banner telling other users of the public prototype what changed.

## Prepare (orchestrator — exact commands)
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T04 -Repo C:\Projects\translator -Base p0/base -PackageManager npm
# acceptance commit: test/client-hardening.test.cjs + harness stubs in test/helpers/translator-ui.cjs (listed below)
.\codex-task.ps1 -Stage seal -TaskId T04 -Repo C:\Projects\translator
.\codex-task.ps1 -Stage run  -TaskId T04 -Repo C:\Projects\translator -PackageManager npm `
   -Spec <plan>\codex\tasks\T04-p0-client-hardening.md -Schema <plan>\codex\task-result.schema.json -VerifyCmd "npm test"
```

## Context (read first)
- `public/index.html` is a single file (~1,300 lines) with one inline IIFE script; `public/learning.js` is a UMD module (`ThaiLearning`). The vm test harness (`test/helpers/translator-ui.cjs`) regex-scrapes element `id`s from `index.html` and runs the **last inline `<script>`** in `node:vm` with a fake DOM — so keep the script inline and give new elements `id`s.
- Server contract after T02: errors are `{ok:false, error:{code, message}, requestId}`; `POST /api/unlock {code}` sets the `tl_access` cookie; codes include `UNAUTHENTICATED`, `RATE_LIMITED`, `INPUT_TOO_LARGE`, `UNSUPPORTED_MEDIA`, `UNSUPPORTED_LANGUAGE`, `INVALID_INPUT`, `CONTENT_BLOCKED`, `PROVIDER_BUSY`, `SERVICE_PAUSED`, `INTERNAL`.
- Audit findings fixed [FE][LRN]: non-JSON errors surface as raw parse errors; voice/photo block on full TTS; photos upload at full resolution (>4.5 MB Vercel limit); MediaRecorder hard-codes WebM, shows a misleading error and leaks the mic stream; **base64 WAV in localStorage overflows the quota and silently loses progress**; camera-only capture.
- Storage key today: `thai_learning_cards_v1` (JSON array of cards; cards may contain `audioBase64`).

## Depends on
T02 merged (server contract) and T03 merged (T03's acceptance commit may edit `test/translation-speed.test.cjs`; running T04 after it avoids a conflict in that file).

## Scope (build exactly this)
1. **`apiFetch`**: check `res.ok` and `content-type`; parse JSON only when it is JSON; otherwise synthesise a code from the status (413 → `INPUT_TOO_LARGE`, 429 → `RATE_LIMITED`, 5xx → `PROVIDER_BUSY`, other → `INTERNAL`); map codes to fixed friendly English messages (never display server-provided text or `Unexpected token …`); 30 s timeout combined with the user's abort signal — use `AbortSignal.any` when it exists, otherwise a **manual combine** (a new `AbortController` aborted by either signal; Safari before 17.4 lacks `AbortSignal.any`); stop overwriting the global abort controller for background calls like `loadLanguages`.
2. **Unlock panel** (`id="unlockPanel"`, input `id="unlockCode"`, button `id="unlockBtn"`, message `id="unlockMsg"`): shown when any call returns `UNAUTHENTICATED`; submitting POSTs `/api/unlock`; on success hides the panel and retries the original request once; on failure shows "That code didn't work." In file mode (`location.protocol === 'file:'`), gated calls show "This app now needs the web address; open it from the link." instead of the panel.
2b. **Change banner** (`id="changeBanner"`, dismissible, dismissal remembered via `safeStorage`) in the Learn view: "Translation now needs an access code while we build the new app. Your phrases are safe on this device — **Export my deck** works without a code." with a button that triggers Export.
3. **Inline errors**: render errors in the result area with an error style and a **Retry** button (`id="retryBtn"`); remove `alert()` for errors (keep `confirm()` only for destructive Reset).
4. **Text-first voice and photo**: voice, photo and "What is this?" requests send `tts=false`; after the text shows, audio uses the same streamed Play path as text translation (respecting auto-play).
5. **Photo**: remove `capture` from the file inputs (camera **or** gallery); `downscaleImage(file, { maxEdge: 1600, quality: 0.8 })` via `createImageBitmap` + canvas `toBlob('image/jpeg', 0.8)`; pure helper `fitWithin(w, h, maxEdge)` returning integer dimensions preserving aspect ratio; if the browser can't decode the image and it's >4 MB, show the `INPUT_TOO_LARGE` message without uploading. Send the blob's real type.
6. **Microphone**: choose the first supported of `audio/webm;codecs=opus`, `audio/mp4`, `audio/ogg;codecs=opus` via `MediaRecorder.isTypeSupported` (fallback: no mimeType option); send `Content-Type` = the recorder's actual `mimeType`; **stop all tracks** on success, error and cancel; distinct messages: `NotAllowedError` → "Microphone permission was denied.", `NotFoundError` → "No microphone was found.", insecure context → "Voice needs a secure (https) connection.", unsupported recorder → "Voice recording isn't supported in this browser."; 60 s maximum recording.
7. **Safe storage** (`learning.js` + page script): a `safeStorage` helper wrapping every `localStorage` `getItem/setItem/removeItem` in `try/catch` (reads return `null` on failure). `saveLearningCards` **strips `audioBase64` (and any other audio payload) from every card before persisting**; on load, strip audio from existing records and re-save once (migration that frees quota). On a write failure show a non-blocking toast (`id="toast"`) "Couldn't save on this device. Use Export to back up." and keep in-memory state consistent. Keep session audio in an in-memory `Map` (card id → object URL) only.
8. **Export my deck**: a button in the Learn view (`id="exportDeckBtn"`) that downloads `learning-cards-YYYY-MM-DD.json` with `{ "format": "translator-deck-export", "version": 1, "exportedAt": ISO, "storageKey": "thai_learning_cards_v1", "cards": [ …cards without audio… ] }`. Expose a pure `buildDeckExport(cards, now)` in `learning.js` for tests.

## Out of scope
Server changes; new features; styling overhaul; the Stop-button replay bug (fixed in the rebuild, U14); service worker changes.

## Files and directories
Modify `public/index.html`, `public/learning.js`. The acceptance commit (orchestrator) adds `test/client-hardening.test.cjs` and the harness stubs in `test/helpers/translator-ui.cjs`: `createImageBitmap`, canvas `toBlob`, `MediaRecorder.isTypeSupported`, a quota-limited `localStorage`, fetch responses with headers/status, **`AbortSignal` (with and without `.any`/`.timeout`), `URL.createObjectURL`/`revokeObjectURL`, `Blob`, and a download-anchor `click()` recorder**. You may extend the harness further only with stubs (never assertions); existing UI tests may only change harness wiring.

## Acceptance criteria
- [ ] All existing tests pass.
- [ ] A 502 with an HTML body shows the friendly `PROVIDER_BUSY` message; the page never shows "Unexpected token".
- [ ] A server `{ok:false, error:{code:'RATE_LIMITED', message:'<anything>'}}` shows the client's own RATE_LIMITED text, not the server's message.
- [ ] `UNAUTHENTICATED` → unlock panel visible; successful unlock → the original request is retried exactly once and its result renders.
- [ ] Voice, photo and identify requests include `tts=false`; the result text renders before any `/api/translate/tts` call.
- [ ] `fitWithin(4032, 3024, 1600)` → `{ width: 1600, height: 1200 }`; `fitWithin(800, 600, 1600)` → unchanged; photo upload sends the downscaled blob (asserted via the stubbed canvas) with `image/jpeg`.
- [ ] With `isTypeSupported` false for WebM and true for `audio/mp4`, the recorder uses `audio/mp4` and the upload `Content-Type` is `audio/mp4`; on `NotAllowedError` the permission message shows and every stub track's `stop()` was called.
- [ ] With a fake localStorage limited to 1 MB, saving 200 cards (each given a 100 KB `audioBase64`) never throws; the stored JSON contains no `audioBase64`; progress fields persist.
- [ ] When `setItem` throws, the toast appears and the in-memory card list is unchanged.
- [ ] Loading legacy data with `audioBase64` strips it and re-saves once.
- [ ] `buildDeckExport(cards, now)` round-trips: `JSON.parse` → same card count and ids, no audio fields, `format`/`version`/`storageKey` present; clicking Export creates an object URL and clicks a download anchor (harness recorder) **without any network request**.
- [ ] With `AbortSignal.any` removed from the harness, a timed-out request still aborts (manual combine).
- [ ] The change banner shows in the Learn view, its Export button works, and dismissal persists.

## Verification commands
```powershell
npm test
```

## Owner inputs needed
None. After deploy (O-07) the owner **clicks "Export my deck" and keeps the file** — the rebuild imports it (T31.B1). Other prototype users are guided the same way by the banner, and later by the sunset release (T41).

## Pitfalls
- The harness runs the **last** inline script; don't move code into external files.
- `createImageBitmap` may not exist in some browsers — guard it.
- Don't store object URLs across reloads; revoke them on Clear.
- The Export must work even if localStorage is unavailable (use in-memory cards).

## Report
Final message: JSON per the result schema (`task_id: "T04"`).
