---
id: "T23"
title: "Translate, voice, image (OCR/describe) and enrich endpoints with magic-byte checks, memo cache and target-side enrichment"
milestone: "M3"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "api"
size: "M"
depends_on: ["T19.B", "T21.B", "T29.A"]  # T29.A = Thai tone calculator
scope_paths: ["apps/api/src/routes/{translate,translate-voice,translate-image,enrich}.route.ts", "apps/api/src/services/{translate,enrich,media,memo}*.ts", "apps/api/src/lib/media.ts", "apps/api/test/{translate,voice,image,enrich}.test.ts", "apps/api/test/factories/translate.ts"]
acceptance_tests: ["apps/api/test/translate.test.ts", "apps/api/test/voice.test.ts", "apps/api/test/image.test.ts", "apps/api/test/enrich.test.ts"]
preinstalled_deps: []
owner_inputs: "none"
---

# T23 · Translate endpoints

## Goal
The translator side of the loop, safe by construction: text, voice and photo translation that **return text only** (audio comes from `/v1/tts`), media validated by **magic bytes**, a **memo cache** so repeated translations are free, **Tier-B** support for every registry language (labelled `auto`), and `/v1/enrich` that turns any translation into a learnable item with romanization and audio references from the **target-language side**.

## Prepare (orchestrator)
No new deps. Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T23 -Repo C:\Projects\sayloop -Base main
```

## Context (read first)
- Plan `04-architecture.md` §5.1 (endpoint shapes), §9.1 (caps), §6.2 (adapter safety), §8 item 5 (memo key), §4.2 (Item fields); `01-product-vision.md` §5 (tiers; Tier-B = `verification: 'auto'`); `03-experience-design.md` §4.2 (Catch; 51st save paywall).
- `@repo/core`: contracts, `languageEnum`, `SOURCE_LANGUAGE_ENUM`, plans; **Thai tone calculator** `thaiTone(syllable)` (from T29.A) to cross-check LLM tone labels.
- Pipeline via `aiRoute` (T19); ledger/quota rules: consume only on provider-billed calls (memo hits are free). **Consents** in each route's `meta`: `['ai_processing']` for translate, image and enrich; `['ai_processing', 'voice_processing']` for voice.
- Memo cache: `services/memo.ts` over `deps.redis` (memory fake in tests), key per 04 §8.5, 30-day TTL.
- Routes are added as `*.route.ts` files (auto-registered); test factories in `test/factories/translate.ts`. Never edit `app.ts`.

## Depends on
T19.B, T21.B, and T29.A (tone calculator).

## Scope (build exactly this)
1. `lib/media.ts`: `detectMedia(bytes)` by magic bytes (jpeg, png, webp, wav/RIFF-WAVE); `parseWavHeader` → sample rate, channels, duration.
2. `POST /v1/translate` (capability `translate_text`): body `TranslateInput` (text ≤2000; `from` may be `auto`; `to` must differ from a known `from`; `speakerForm`/`speakerGender` from the profile when absent); memo lookup (key per 04 §8.5 incl. `modelVersion` from the resolved registry row) → hit returns cached `TranslationResult` (no quota); miss → `ai.translate` → store in memo (30-day TTL) → consume 1. Every result carries a fresh `translationId` (ULID) so the client can store it in history and **report** it (`ai_output_offensive` etc.).
3. `POST /v1/translate/voice` (capability `translate_media`): raw body `audio/wav` **16 kHz mono**, ≤60 s, ≤2 MB (checked by header + magic bytes); `ai.transcribe` with the `from` hint (when not `auto`) → translate → `{ transcript, ...TranslationResult }`; **no TTS bundled**.
4. `POST /v1/translate/image?mode=ocr|describe` (capability `translate_media`): jpeg/png/webp ≤1.5 MB by magic bytes; `ai.vision` single call; `describe` answers in the learner's native language (profile `native_lang`, else `en`) and includes the target translation.
5. `POST /v1/enrich` (capability `enrich`): input `{ translation: TranslationResult & { from, to } }` or — for a **manually added phrase** (deck authoring) — `{ text, lang, gloss? }`; determines the learnable side = the learner's **target language** (profile) — for a TH→EN translation by an English-speaking learner of Thai, the Thai side; calls `ai.enrich` → `ItemDraft` (incl. `dedupeKey` from `@repo/core`); for Thai, cross-checks every syllable's tone with `thaiTone` and records mismatches in `qa.flags` (`tone_mismatch`) without failing; sets `verification: 'auto'`; enforces `saved_phrases`: **used = the user's non-deleted `items` with `origin: 'user'` + in-flight reservations**, where a reservation is a Redis counter `resv:{userId}:saved` incremented per enrich call and decremented on completion (60 s TTL, so a crashed call frees itself) → `QUOTA_EXCEEDED` with `upgrade` at the cap.
6. Output sanity is enforced in adapters; here map `ProviderError` → `PROVIDER_BUSY`/`CONTENT_BLOCKED` via the error mapper.
7. Route `meta`: auth `session`, consents as above, `factory: 'translate'`; factories in `test/factories/translate.ts`.

## Out of scope
TTS (T22), client (T26–T28), content pipeline enrichment for packs (T29.B).

## Files and directories
As in `scope_paths`.

## Acceptance criteria
- [ ] Translate: valid request → result (fake provider); memo hit on repeat → zero provider calls and quota unchanged; `to: 'Klingon"}…'` → `UNSUPPORTED_LANGUAGE` with zero provider calls; 2,001 chars → `INPUT_TOO_LARGE`; Tier-B pair (e.g. `es→ja`) works and is marked `verification: 'auto'`.
- [ ] Voice: a 16 kHz mono WAV fixture → transcript + translation, **no TTS call**; 48 kHz WAV → `UNSUPPORTED_MEDIA`; PNG bytes labelled `audio/wav` → `UNSUPPORTED_MEDIA`; 61 s → `INPUT_TOO_LARGE`; the language hint is passed when `from` is known.
- [ ] Image: PDF bytes → 415; 1.5 MB + 1 → 413; `ocr` and `describe` each make exactly **one** provider call; `describe` output language equals the profile's native language.
- [ ] Enrich (**L12 at API level**): TH→EN result for a Thai learner → item `lang: 'th'` with Thai romanization/syllables, no English romanization; tone mismatch between fake LLM and calculator → `qa.flags` contains `tone_mismatch`; 51st saved phrase for a free user → `QUOTA_EXCEEDED` with `upgrade`.
- [ ] Without `ai_processing` consent every route returns `FORBIDDEN` with zero provider calls; voice also requires `voice_processing`.
- [ ] Manual enrich `{ text: 'ขอเมนูหน่อย', lang: 'th' }` returns a Thai `ItemDraft` with a `dedupeKey`; two in-flight enrich calls at 49 saved phrases → exactly one succeeds.
- [ ] Every route appears in `ROUTE_META` and passes the authorization matrix.
- [ ] `pnpm verify:task T23` passes.

## Verification commands
```powershell
pnpm --filter @repo/api test -- translate voice image enrich
pnpm verify:task T23
```

## Owner inputs needed
None.

## Pitfalls
- Validate media from bytes; ignore client `Content-Type` except as a hint.
- The memo key must include the model version so a registry switch doesn't serve stale results.
- Never include user text in logs (log lengths only).

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T23"`).
