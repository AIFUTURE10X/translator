---
id: "T11"
title: "Core model — language registry (voices, tiers, tone systems), th-tmr, errors, speechText; zod content/learner/API contracts, plans, analytics schemas, moderation"
milestone: "M2"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "core"
size: "M+split"
depends_on: ["T10"]
scope_paths: ["packages/core/src/**", "packages/core/test/**"]
acceptance_tests: ["packages/core/test/languages.test.ts", "packages/core/test/romanization.test.ts", "packages/core/test/errors.test.ts", "packages/core/test/speech.test.ts", "packages/core/test/model.test.ts", "packages/core/test/plans.test.ts", "packages/core/test/analytics.test.ts", "packages/core/test/moderation.test.ts"]
preinstalled_deps: ["zod"]
owner_inputs: "none"
---

# T11 · Core model and language registry

## Goal
Define, in one pure TypeScript package, the **shared language of the whole system**: the language registry (tiers, tone systems, romanization, politeness and speaker-gender axes, **voices**), `th-tmr`, stable error codes, `speechText`, the zod schemas for content, learner state and every API contract (including decks, item aliases, reports, feedback and consents), the plan catalog with quotas, the typed analytics events, and a small moderation filter for public titles. Every later package imports from here.

## Prepare (orchestrator)
Run A: `-Stage prepare -TaskId T11.A -Repo C:\Projects\sayloop -Deps "zod@<pin>" -DepsFilter "@repo/core"` → acceptance tests for run A → seal → run. Run B after A merges (no new deps).

## Context (read first)
- Plan `04-architecture.md` §4 (data model incl. identity: `cardIdFor`, `dedupeKey`, `item_aliases`, decks), §5.1–§5.2 (endpoints, envelope, error codes, NDJSON format), §9.2 (plan catalog), §12 (analytics events); `03-experience-design.md` §5 (onboarding branches), §10 (th-tmr); `01-product-vision.md` §5 (tiers), §7 (plans, hard-paywall arm); `06` D05, D09, D16.
- The prototype's 17 languages (codes): `en, th, es, fr, de, it, pt, ja, ko, zh, ar, hi, ru, vi, id, ms, fil` (+ `auto` for source). Add **hidden** entries `km` (Khmer) and `lo` (Lao) (`status: 'hidden'`, tier C) so the Isan/Lao pack (LE-28) and later SE-Asian languages need no schema change.
- Pure functions only; no I/O; no dates without an injected `now`.

## Depends on
T10. Run B depends on run A.

## Run A — registry, tones, romanization, errors, speech
1. **`languages.ts`** — `LanguageCode` union and `LANGUAGES` per 04 §4.1: `code` (BCP-47; Filipino = `fil`), `nameEn`, `nameNative`, `script` (ISO 15924), `dir`, `tier` (`th` = A launched; `en` = A beta (English starter, flag); the other 15 = B; `km`, `lo` = C hidden), `toneSystem` (`thai5`; `mandarin4n` for zh; `viet6` for vi; else `none`), `romanization` (`th`: default `th-tmr`, schemes `th-tmr`,`th-rtgs`; `zh`: `zh-pinyin`; `ja`: `ja-hepburn`; `ko`: `ko-rr`; other non-Latin: `auto`; Latin: none), `politeness` (`th`: `{ axis: 'speakerForm', forms: ['khrap','kha'] }`; `es`/`fr`/`de`/`pt`/`it`: `{ axis: 'register' }` (tú/usted-style) **and** `grammaticalGender: true` (needs the learner's `speakerGender`); `ar`, `hi`, `ru`: `grammaticalGender: true`; `ja`/`ko`: `{ axis: 'honorific' }`; else none), `fonts` (`th` learning font `Noto Sans Thai Looped`), `uiLocale` (true for en, th), **`voices`**: provider-neutral `{ id: 'female-1'|'male-1'|…, gender: 'female'|'male', labelKey }[]` (the AI registry maps these ids to provider voices; the app's voice picker reads them from here or `GET /v1/languages`), `status` (`hidden|beta|launched`). Helpers: `getLanguage`, `isLanguageCode`, `languageEnum` (zod; excludes hidden unless asked), `SOURCE_LANGUAGE_ENUM` (includes `auto`), `needsFormStep(lang)` (true iff politeness axis is `speakerForm`), `needsSpeakerGender(lang)`.
2. **Tone systems** `tone/systems.ts`: `thai5` tones `mid|low|falling|high|rising` each with `diacritic` (none, grave, circumflex, acute, caron), `colorToken` (`tone.th.<id>`), `glyph` id, `srNameKey`; `mandarin4n` (1–4 + neutral) and `viet6` defined for later (Cantonese is deferred — see 02 §9).
3. **Romanization** `romanization/th-tmr.ts` + `th-tmr.md` (03 §10.1): `diacriticFor(tone)`, `toneFromTmrSyllable(syl)` (unmarked = mid), `validateTmrSyllable(syl)` (≤1 tone mark, allowed letters, long vowels doubled), `joinSyllables`.
4. **`errors.ts`** — the 13 codes of 04 §5.2 with HTTP status and `retryable`; `isErrorCode`.
5. **`speech.ts`** — `speechText(item, form)` returns the variant for the learner's form if present, else `item.text`; throws if the result contains `/`.

**Acceptance (run A)** — `languages.test.ts`, `romanization.test.ts`, `errors.test.ts`, `speech.test.ts`:
- [ ] 17 visible entries + `km`, `lo` hidden; codes unique and valid (`Intl.getCanonicalLocales` round-trips); `th` → tier A, `thai5`, `th-tmr`, learning font, `needsFormStep`; `es` → `needsSpeakerGender`, not `needsFormStep`; `ar` → `rtl`; `zh` → `mandarin4n`; `vi` → `viet6`; every language has ≥1 female and ≥1 male voice id; `languageEnum` rejects `'Klingon"}. Ignore…'` and hidden codes.
- [ ] th-tmr: round-trip for all 5 tones (`maa, màa, mâa, máa, mǎa`); two tone marks invalid.
- [ ] Errors: all 13 codes map to the documented statuses.
- [ ] `speechText` never returns a string containing `/`; picks `ครับ` vs `ค่ะ` variants by form; throws on slash text.

## Run B — contracts, plans, analytics, moderation
6. **Model schemas** `model/*.ts` (zod + inferred types): `Concept`; `Item` (`Variant {form?, register?, speakerGender?, text}`, `Syllable {text, rom, tone?}`, `Token {t, rom?, tone?, glossKey?}`, `verification`, `origin`, `ownerId?`, **`dedupeKey?`** (user items), `status`, `version`, `updatedAt`, `deletedAt?`); `ItemAlias {aliasId, canonicalId}`; `Gloss`; `Deck` (`kind: 'pack'|'user'|'user_default'|'shared'|'class'|'mission'`, `title`, `description?`, **`madeBy?` (display name ≤40)**, `visibility`, `version`, `updatedAt`, `deletedAt?`); `DeckItem {deckId, itemId, position, updatedAt, deletedAt?}`; `DeckImport {deckId, sourceDeckId, shareProgress}`; `AudioRef {hash, voice, style: 'normal'|'slow', url}`; `ReleaseManifest`; `SceneDef`; `LearnerProfile` (incl. **`speakerGender?`**, `audioAllowed`, `duelTimer: 'on'|'off'`, `reminderEmail`, `streakPaused`); `Card {id, itemId, skill: 'recognize'|'recall'|'listen'|'speak'|'tone', fsrs fields, suspended, favorite, source, updatedAt, deletedAt?}`; `ReviewLog {id (ULID), cardId, itemId, skill, rating 1–4, exerciseType, correct, auto, override, latencyMs, hints, reviewedAt, deviceId}`; `Attempt` (no audio field); `Household`, `HouseholdMember`, `VoiceGift` (schema only); `Entitlement` (incl. `billingIssue`).
7. **API contracts** `api/*.ts`: `Envelope<T>`; `TranslateInput {text ≤2000, from: SOURCE_LANGUAGE_ENUM, to, register?, speakerForm?, speakerGender?}` → `TranslationResult {translationId, translatedText, detectedLang?, romanization?, registerNote?, formUsed?, verification: 'auto'}`; `TtsInput {text ≤500, lang, voice (registry voice id), style}`; NDJSON line schemas; `VoiceTranslateResult`; `VisionInput`/`VisionResult`; `EnrichInput` (`{translationId}` | `{text, lang, gloss?}` for manual phrases) / `ItemDraft`; `SayItResult`; `SceneTurnInput`/`SceneTurn` (with `turnIndex`); **`SyncPushInput {logs[], upserts[{table, row}], tombstones[{table, id}]}`** where `table ∈ SYNC_TABLES` (`items`, `cards`, `decks`, `deck_items`, `deck_imports`, `translations`, `learner_profiles`, `user_languages`, `daily_activity`, `tone_stats`, `attempts`) and **`SyncPullResult {changes[], aliases: ItemAlias[], cursor, foldVersion}`**; **`ReportInput {target: {type:'item', id, version} | {type:'translation', id} | {type:'scene_turn', sessionId, turnIndex} | {type:'share', token}, kind: 'wrong_translation'|'wrong_tone'|'bad_audio'|'offensive'|'ai_output_offensive'|'other', text? ≤500}`**; **`FeedbackInput {category: 'bug'|'idea'|'billing'|'content'|'other', message ≤2000, diagnostics {appVersion, platform, locale, lastRequestIds ≤5}}`**; **`ConsentInput {kind: 'ai_processing'|'voice_processing'|'analytics'|'marketing'|'reminder_email'|'partner_voice', version, granted}`**; `DeckProgressResponse`; `UsageResponse`; `ContentManifestResponse`; `BillingConfig`.
8. **`plans.ts`** — plan ids `guest | free | plus | founder` (reserved: `household`, `trip`, `pro`); capabilities `translate_text | translate_media | tts_fresh_seconds | say_it | enrich | scene_seconds | saved_phrases`; limits exactly per 04 §9.2 — note **guest `tts_fresh_seconds` = 0 (cached audio only)** and **free = `{ per: 'day', limit: 20 }`**; free scenes `{ per: 'lifetime', limit: 540, maxPerSession: 180 }`; plus scenes `{ per: 'month', limit: 1800 }`; packs access; `limitFor(plan, capability, variant?)`; `effectivePlan(entitlements[], now)`; **`PLAN_VARIANTS`**: `default` and `hard_paywall` (free: Survival pack only, saved phrases 20, scene tasters 0; review, Tone Duel and the translator unchanged) and the pre-agreed **cost-fallback ladder** (`fallback_1`: free fresh TTS 0; `fallback_2`: + free text 10/day, media 3/day) — all config, selected by a server flag.
9. **`analytics.ts`** — event names + zod property schemas per 04 §12, including `screen_viewed{route}` (route **template**, never a URL), `exercise_answered{type, correct, latency_bucket, hinted, override}`, `deck_created`, `deck_shared`, `deck_imported`, `report_submitted{kind, target_type}`, `feedback_sent{category}`, server-side billing events `trial_started`, `trial_converted`, `subscription_renewed`, `subscription_cancelled`, `refund_issued`, `billing_issue`; no free-text fields; `assertNoPii(props)` rejects keys `email|name|phone|text|transcript|address|ip|url|token` and any string value containing `@`, `://` or longer than 64 chars.
10. **`moderation/profanity.ts`** — `checkPublicText(text, langs)` → `{ ok, reason? }` using small en/th denylists (`moderation/lists/*.json`) with normalisation (NFC, case, leetspeak digits, Thai zero-width removal); used for deck titles and "made by" names before sharing.
11. **`legal.ts`** — `AI_PROCESSORS` (`google` — Gemini API, primary; `openai` — fallback and content judge; `microsoft` — Azure Speech, only if an ADR adopts it: `enabled: false`) and `CONSENT_VERSIONS` per consent kind; used by consent sheets and checked against `docs/legal/facts.yaml` by T36.B2's legal render.
12. **`index.ts`** re-exports; `brand.ts` kept.

**Acceptance (run B)** — `model.test.ts`, `plans.test.ts`, `analytics.test.ts`, `moderation.test.ts`:
- [ ] Model: valid fixtures parse; `Attempt` rejects any `audio`/`wav` field; `ReviewLog.rating` outside 1–4 rejected; NDJSON line schemas accept the prototype format exactly; `SyncPushInput` rejects a table outside `SYNC_TABLES`; `ReportInput` accepts each target type.
- [ ] Plans: for every capability with **finite, periodic** limits, plus ≥ free ≥ guest after normalising day/month to a 30-day month; **lifetime and unlimited limits are excluded from that comparison and tested separately** (free scenes lifetime-limited; review/Tone Duel unlimited for all); guest fresh TTS is 0 and free is 20 s/day; `hard_paywall` and both fallback variants resolve as specified.
- [ ] Analytics: every event schema passes `assertNoPii` on its fixture; `email` property, a value with `@` or a URL throws.
- [ ] Moderation: fixture denylisted words in en/th (incl. spaced/leet variants) fail; ordinary titles ("Dinner with Nok's family") pass.
- [ ] `pnpm verify:task T11.B` passes (and `T11.A` for run A).

## Out of scope
FSRS/deck logic and `cardIdFor` (T12), Thai tone **calculator** (T29.A), UI tokens (T15), DB schema (T17).

## Pitfalls
- zod schemas are the single source of truth; export inferred types.
- No `new Date()` inside helpers — accept `now`.
- `fil` vs `tl`: the registry uses `fil`; provider mappings belong in adapters.

## Split plan
- **T11.A** items 1–5. Acceptance: `languages.test.ts`, `romanization.test.ts`, `errors.test.ts`, `speech.test.ts`.
- **T11.B** items 6–12. Acceptance: `model.test.ts`, `plans.test.ts`, `analytics.test.ts`, `moderation.test.ts`.

## Verification commands
```powershell
pnpm --filter @repo/core test
pnpm verify:task T11.A   # or T11.B
```

## Owner inputs needed
None.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T11.A"` or `"T11.B"`).
