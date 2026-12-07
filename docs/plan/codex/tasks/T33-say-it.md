---
id: "T33"
title: "Say it — intelligibility verdict (Understood / Close / Not yet), \"I said it\" override, side-by-side replay, first-mic consent; audio never stored"
milestone: "M7"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "api+app"
size: "M"
depends_on: ["T27", "T21.B", "T30.B", "T18.A"]
scope_paths: ["apps/api/src/routes/say-it.route.ts", "apps/api/src/services/say-it.ts", "apps/api/test/say-it.test.ts", "apps/api/test/factories/say-it.ts", "apps/app/src/features/say-it/**", "apps/app/src/features/consent/voice*.{ts,tsx}", "apps/app/src/features/learn/slots/SayItSlot.tsx", "apps/app/src/features/translate/useVoiceTranslate.{ts,tsx} (consent call only)", "apps/app/src/platform/analytics.ts (no-op port only)", "apps/app/test/say-it/**", "apps/app/e2e/say-it.spec.ts", "packages/i18n/locales/en/sayit.json", "packages/i18n/locales/th/sayit.json"]
acceptance_tests: ["apps/api/test/say-it.test.ts", "apps/app/test/say-it/say-it-panel.test.tsx", "apps/app/test/say-it/voice-consent.test.tsx", "apps/app/e2e/say-it.spec.ts"]
preinstalled_deps: []
owner_inputs: "none (thresholds from T08 golden clips when available; defaults in config)"
---

# T33 · Say it

## Goal
Honest speaking practice that **never blocks progress**: the learner says a phrase and learns whether **a Thai speaker would understand them** — *Understood*, *Close* or *Not yet* — with their own recording replayed **side by side** with the native audio. There is **no tone score** (STT auto-corrects tone errors; Azure prosody is en-US only). An **"I said it"** override always exists. Raw audio is **never stored** on the server.

## Prepare (orchestrator)
No new deps. Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T33 -Repo C:\Projects\sayloop -Base main
```

## Context (read first)
- Plan `03-experience-design.md` §4.4 (states, copy, replay, tonal note), §1 rules 8 and 12; `04-architecture.md` §5.1 (`POST /v1/say-it`), §14 (voice data: never stored; versioned consent before first mic use); `06` D17, D20; gate GT (tone verdicts only after ≥80% native-rater agreement — **not in this task**).
- `@repo/core`: `matchSpoken`, `gradeExercise`, `ratingFromExercise` (override caps at Hard), `SayItResult`; recorder + WAV (T27); API pipeline `aiRoute` (capability `say_it`) and the generic **`requireConsent`** middleware (T18.A) — the route's `meta.consents` is `['ai_processing', 'voice_processing']` (the voice-translate route already declares the same, T23). App: the generic `ConsentSheet`/`ensureConsent` from T26 — you add only the voice-processing text variant.
- Analytics: create `apps/app/src/platform/analytics.ts` as a **no-op port** (`track(event, props)` typed by `@repo/core` analytics); T36.B2 replaces its implementation.
- North-star metric: weekly learners who **said** at least one phrase they **saved from real life** → emit `said_saved_phrase` when the verdict is Understood or Close on an item with `origin: 'user'` (override does not count).

## Depends on
T27 (recorder), T21.B (transcriber chain), T30.B (matcher/grading), T18.A (consent middleware).

## Scope (build exactly this)
1. **API** `say-it.route.ts` — `POST /v1/say-it?itemId=|&text=&lang=&form=` (session; `aiRoute({ capability: 'say_it', consents: ['ai_processing', 'voice_processing'] })`): raw `audio/wav` 16 kHz mono ≤15 s (magic bytes + header); targets = the item's text + variants for the form (+ accepted alternatives) or `text`; `ai.transcribe` with the language hint → `matchSpoken(transcript, targets, lang, thresholds)` → `{ verdict, transcript, similarity }`; insert an `attempts` row (`kind: 'say'`, transcript, verdict, scores) — **no audio anywhere**; quota consumed once per provider call.
2. (Consent enforcement is the generic middleware — nothing to build server-side.)
3. **App voice consent** `features/consent/voiceConsent.tsx`: `ensureConsent('voice_processing')` with the voice text (processors from `AI_PROCESSORS`; what's kept: transcript + verdict, never audio) → `POST /v1/consents`; wired into the recorder start path of **both** voice translate (`useVoiceTranslate`, one call only) and Say it — **before the first recording** (before `getUserMedia`/native recording is requested).
4. **`SayItPanel`** (used on card detail, result card and as the session `say_it` slot via `SayItSlot.tsx`): hold-to-record (T27 recorder) → upload → verdict UI per 03 §4.4 (copy keys, FeelEvents `correct`/`close`/`wrong`); **Native · Mine · Both** replay — "Mine" from an in-memory clip (web: object URL revoked on unmount; native: temp file deleted on unmount), never uploaded elsewhere; for tonal languages the neutral note "Tones aren't scored yet — compare with the native audio"; **"I said it"** link under any verdict → logs the review with `override: true` (rating ≤ Hard); non-voice alternative button (switch to typing); `QUOTA_EXCEEDED` → paywall placement `say_it_quota`; offline → friendly message and non-voice path.
5. **FSRS `speak` skill** updated through `gradeExercise` with latency and override; `attempt` result shown in card history.
6. Analytics events emitted through the app's analytics port (no-op until T36): `say_it_result{verdict, override}`, `said_saved_phrase`.

## Out of scope
Tone Mirror, pitch analysis, Azure scoring, "right words, check tone" state (v1.1 behind GT); scenes (T34).

## Files and directories
As in `scope_paths`.

## Acceptance criteria
- [ ] API: fake transcriber returning the target → `understood`; a partial transcript → `close`; unrelated → `not_yet`; form tolerance (`สวัสดีครับ` for target `สวัสดี` + khrap form) → `understood`.
- [ ] **No audio persisted:** during a Say it request the `ObjectStore.put` spy is never called, no DB column receives bytes (attempt row has only text/number fields), and logs contain no base64 (log capture).
- [ ] Without a granted `voice_processing` (or `ai_processing`) consent → `FORBIDDEN` for `/v1/say-it`; after granting both → allowed; revoking → forbidden again.
- [ ] App (`voice-consent.test.tsx`): the voice consent sheet appears before the recorder is started (spy order) on the first voice translate and the first Say it, and never again once granted.
- [ ] 16 s or 48 kHz WAV → `INPUT_TOO_LARGE` / `UNSUPPORTED_MEDIA`; quota exhausted → `QUOTA_EXCEEDED` before any provider call.
- [ ] Panel (jest-expo): each verdict renders its copy and FeelEvent; the tonal note shows for `th`; "I said it" logs `override: true` with rating ≤ 2; Native/Mine/Both call the controller in order; unmount revokes/deletes the local clip.
- [ ] Playwright (Chromium fake mic, fake API): first use shows the consent sheet once; verdict flow for Understood and Close; the override path; `said_saved_phrase` emitted for a user-origin item (analytics port spy).
- [ ] `pnpm verify:task T33` passes.

## Verification commands
```powershell
pnpm --filter @repo/api test -- say-it
pnpm --filter @repo/app test -- say-it
pnpm e2e:web -- say-it.spec.ts
pnpm verify:task T33
```

## Owner inputs needed
None. DC2: the owner tries 10 phrases on each device and reports whether verdicts feel fair; thresholds are config.

## Pitfalls
- Never label anything as a "score" or "%" in the UI; verdict words only.
- The consent sheet must appear before `getUserMedia`/native recording is requested.
- Keep "Mine" replay local; don't add it to the audio cache.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T33"`).
