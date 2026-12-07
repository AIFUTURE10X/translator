---
id: "T29"
title: "Content pipeline — legacy import with fixes, Thai tone calculator, content:lint, generate/check (incl. back-translation)/judge, CSV review with a 10% second review, audio batch with per-clip native audio review, publish"
milestone: "M5"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "content (A also core)"
size: "M+split"
depends_on: ["T11.B"]  # run A; run B: T29.A + T21.B; run C: T29.B + T22
scope_paths: ["packages/content/src/**", "packages/content/sources/** (except legacy/)", "packages/content/fixtures/**", "packages/content/test/**", "packages/content/package.json (scripts only)", "packages/content/sources/legacy/** (read-only: orchestrator-provided)", "packages/core/src/tone/thai-calculator.ts", "packages/core/src/tone/thai-exceptions.ts", "packages/core/src/index.ts", "packages/core/test/tone/thai-calculator.test.ts", "packages/core/test/tone/golden-th.json (read-only: orchestrator-provided)"]
acceptance_tests: ["packages/core/test/tone/thai-calculator.test.ts", "packages/content/test/import.test.ts", "packages/content/test/lint.test.ts", "packages/content/test/generate.test.ts", "packages/content/test/review.test.ts", "packages/content/test/audio-publish.test.ts", "packages/content/test/audio-review.test.ts"]
preinstalled_deps: ["(A) yaml, csv-parse, csv-stringify, ulid", "(C) @repo/storage (workspace), aws4fetch (via @repo/storage)"]
owner_inputs: "2 Thai reviewers under contract with IP assignment (O-18); a native-reviewed 50-word tone golden list (or the provisional list below); real keys on the owner's machine for generate/judge/audio/publish (never in Codex); reviewer hours for audio review"
---

# T29 · Content pipeline

## Goal
Turn content into **data, not code**, with trust built in: the prototype's 121 phrases imported with their known problems fixed, a **rule-based Thai tone calculator** that cross-checks every LLM tone label, a strict **`content:lint`**, LLM drafting checked by **back-translation** and a **judge from a different vendor**, a **CSV review round trip** that records reviewer provenance and double-checks a **10% sample**, idempotent **audio pre-rendering** (normal + slow × 2 voices) followed by a **native per-clip audio review** (TTS can mispronounce Thai tones), and **immutable versioned packs** for offline use. No custom CMS.

## Prepare (orchestrator)
- **Scaffold** `packages/content/{package.json (@repo/content; bin/scripts for every content:* command), tsconfig.json}`; commit `packages/content/sources/legacy/packs.json` (the 8 legacy packs extracted from the prototype's `learning.js` — `thaiText, meaningText, phonetic, tag`, pack order kept), read-only.
- **Tone golden list:** `packages/core/test/tone/golden-th.json` — the native-reviewed 50-word list. **If reviewers (O-18) are not contracted by the time run A starts**, the orchestrator authors a **provisional** 50-word list from published tone-rule references, every entry marked `"provisional": true`; T23 proceeds on it; it is replaced by the reviewed list before any `verified` pack is published (lint enforces it).
- Run C: add `"@repo/storage": "workspace:*"` to the content package (the encoder and R2 adapter come with it).

## Context (read first)
- Plan `04-architecture.md` §7 (pipeline diagram, known fixes §7.2, content budget §7.3, readiness checklist §7.4), §8 (audio key, MP3, CDN), §4.2 (Item fields, verification states, `audio_verified`), `03-experience-design.md` §10.1 (`th-tmr`), `AGENTS.md` §8 (content rules); D16, D19, D35; ADR 0007 (TTS output rights — the pipeline records provider/model per clip so rights can be traced).
- `@repo/core`: `Item`/`Concept`/`ReleaseManifest`, `th-tmr` helpers, `speechText`, `dedupeKeyFor`; `@repo/ai`: ports + fakes (`Enricher`, `Translator`, `ContentJudge`, `SpeechSynth`); `@repo/storage`: `ObjectStore`, `AudioEncoder`, `audioKey` (run C).

## Depends on
Run A: T11.B. Run B: T29.A and T21.B. Run C: T29.B and T22 (`@repo/storage`).

## Run A — sources, legacy import, tone calculator, lint (unblocks T23)
1. **Thai tone calculator** `packages/core/src/tone/thai-calculator.ts`: `thaiTone(syllable): ThaiTone | null` from consonant class (low/mid/high incl. ห-นำ and อ-นำ clusters), live/dead syllable, vowel length, tone marks (่ ้ ๊ ๋); `thai-exceptions.ts` for documented irregulars (comment + source each).
2. **Source format** (`packages/content/sources/`): `concepts/*.yaml`, `items/th/*.yaml` (`id`, `concept_id`, `text`, `variants[{form, text}]`, `romanization {th-tmr}`, `syllables[{text, rom, tone}]`, `tokens[]`, notes, `verification`, `reviewer_id?`, `reviewed_at?`, `second_reviewer_id?`, `qa{flags[]}`), `packs/th/*.yaml` (`id`, `title{en,th}`, `level`, `item_ids[]`, `verified`), `minimal-pairs/th.yaml` (≥40 sets; **every Codex-authored set carries `verification: 'auto'` and `needs_review: true`** until a reviewer confirms it), `reviewers.yaml` (`id`, `name`, `ip_assignment_signed`, `signed_at`).
3. **`content:import-legacy`**: `legacy/packs.json` → concepts + Thai items (ULIDs **generated once and committed** as `sources/id-map.json`), pack order preserved; fixes: removes "ฉันชื่อฟิล / My name is Phil" (adds a `my_name_is` template concept flagged for authoring); splits every "ครับ/ค่ะ" into base text + `khrap`/`kha` variants; flags "มีการจอง" → prefer "จองไว้แล้ว"; flags formal "กรุณา" (ขอ…/ช่วย…หน่อย); marks every romanization `needs_review`.
4. **`content:lint`** (CI-safe): schema-valid; ULIDs unique; **no "/"** in any text or variant; no personal names; Thai syllables have a tone and a consistent `th-tmr` diacritic; **calculator agreement** (mismatch = error unless `qa.acceptedMismatch` with a reviewer note); items in `verified: true` packs are `native_verified` with `reviewer_id` + `reviewed_at`, the reviewer has `ip_assignment_signed: true`, **no open `review_disagreement` flag**, and **every audio clip is `audio_verified`**; **no `verified` pack may be published while `golden-th.json` contains `provisional` entries**; published items have audio refs for normal + slow × 2 voices; minimal-pair sets differ **only in tone**; glosses exist for `en`.
**Acceptance (A)** — `thai-calculator.test.ts` (100% agreement with `golden-th.json`, exceptions ≤5% and documented; unit cases per rule branch), `import.test.ts` (121 phrases → concepts + items; no "/"; Phil removed; variants split; flags present; re-running produces **identical IDs**), `lint.test.ts` (each rule has a failing and a passing fixture; committed sources pass with `needs_review` items and no verified pack yet).

## Run B — generate, check, judge, review
5. Concept lists (English glosses, authored order, ≥25 each) for **Partner & Family / Meeting the family, Condo & landlord, Immigration & 90-day report, Pharmacy & clinic, Grab & directions**.
6. **`content:generate --lang th --pack <id>`**: `Translator` + `Enricher` (fakes in tests; real on the owner's machine) → drafts with variants per form, `th-tmr`, syllables/tones, tokens, notes, glosses; `verification: 'auto'`.
7. **`content:check`**: calculator vs LLM tone labels; Thai script present; particle vs form consistency; length sanity; **back-translation agreement** — the Thai item is translated back to English by a **different model/vendor than the generator** and scored with chrF against `gloss_en` (+ judge adequacy); below the threshold in `content.config.json` → flag `back_translation_low`.
8. **`content:judge`**: `ContentJudge` scores → flags; **refuses to run if the judge's provider equals the generator's provider**.
9. **`content:review:export --pack <id>`** → CSV (id, gloss, text, variant_khrap, variant_kha, romanization, tones, usage_note, culture_note, flags, status, corrections…, reviewer_id, reviewed_at, **second_review**); a deterministic **10% sample** (hash of id) is marked `second_review: true` and exported again for the second reviewer; **`content:review:import <csv>`** applies corrections, sets `native_verified` + provenance for `status=verified|fixed`, records `second_reviewer_id` for sampled rows, and on any disagreement between the two reviewers sets flag **`review_disagreement`** (blocks publish until resolved); keeps `rejected` out of packs; **refuses** rows whose reviewer lacks a signed IP assignment; IDs preserved.
**Acceptance (B)** — `generate.test.ts` (fakes produce drafts with flags; a fake back-translation below threshold flags the item; same-vendor judge refused), `review.test.ts` (round trip sets provenance; 10% sample selected deterministically; a disagreement blocks publish; reviewer without IP assignment refused; IDs unchanged).

## Run C — audio, audio review, publish
10. **`content:audio --lang th [--pack]`**: for each item variant × 2 voices (registry `female-1`/`male-1`) × styles `normal`/`slow` (slow = TTS pace prompt from registry params, never playbackRate): compute `audioKey`; skip if the object exists; else synth → encode MP3 (`@repo/storage`) → put; record `audio-manifest/th.json` (per clip: key, provider, model, voice, style, duration, `audio_verified: false`); **idempotent**. Batch API where the provider supports it (verify; ~50% cheaper).
11. **Audio review:** `content:audio:review:export --pack <id>` → CSV with one row per clip and a 7-day presigned listen URL; the native reviewer marks `ok` or `bad` + reason (`wrong_tone`, `mispronounced`, `unnatural`, `slow_not_slow`); `content:audio:review:import <csv>` sets `audio_verified: true` + reviewer + date for `ok`; for `bad`, writes an entry in `sources/audio-overrides.yaml` (pinned alternative: other voice, seed or style prompt variant) and **re-renders only that clip** on the next `content:audio`, which resets it to unverified. `content:audio:rerender <itemId> [--reason]` does the same for a user `bad_audio` report (used by the admin CLI, T40).
12. **`content:publish --lang th --version <semver>`**: immutable pack JSON (`packs/th/<version>/<packId>.json`) + `manifest.json` (sha256 checksums, audio list) → `ObjectStore` → `content_releases` row (Drizzle; PGlite in tests); **refuses** unverified items or un-`audio_verified` clips in verified packs; Tier-B/auto content never enters verified packs.
13. **Fixture packs** `packages/content/fixtures/packs/th/0.0.0-fixture/*` generated with fakes (clips marked verified in the fixture only), used by app e2e tests.
**Acceptance (C)** — `audio-publish.test.ts` (first run uploads N objects to the memory store; second run uploads **0**; slow and normal keys differ; manifest checksums verify; an unverified item **or** clip in a verified pack → refused; a `content_releases` row inserted), `audio-review.test.ts` (export lists every clip with a presigned URL; import marks ok clips verified; a bad clip gets an override and only that clip re-renders; `rerender` resets verification).

## Out of scope
Scene content (T34.A authors drafts; publish includes `scenes/` if present), English starter content (below the cut line; same pipeline later), the app's pack UI (T31).

## Verification commands
```powershell
pnpm --filter @repo/core test -- tone
pnpm --filter @repo/content test
pnpm content:lint
pnpm verify:task T29.A   # / T29.B / T29.C
```

## Owner inputs needed
Reviewers contracted (IP assignment first) and listed in `reviewers.yaml`; native-reviewed tone golden list (replaces the provisional one); review rounds on exported CSVs (B3), **including the audio review sheets (~2–3 h per 100 items × 4 clips)**; running `content:generate/check/judge/audio/publish` with real keys on the owner's machine (Claude can drive it there). **If absent:** Codex proceeds with fakes and fixture packs; nothing is published as verified.

## Pitfalls
- Never derive IDs from text; commit the ID map.
- The calculator takes **syllables provided by enrichment**; it doesn't segment text.
- Slow audio must be a separate rendition with its own key.

## Split plan
- **T29.A** items 1–4 (lanes content + core). Acceptance: `thai-calculator.test.ts`, `import.test.ts`, `lint.test.ts`.
- **T29.B** items 5–9. Acceptance: `generate.test.ts`, `review.test.ts`.
- **T29.C** items 10–13. Acceptance: `audio-publish.test.ts`, `audio-review.test.ts`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T29.A"`, `"T29.B"` or `"T29.C"`).
