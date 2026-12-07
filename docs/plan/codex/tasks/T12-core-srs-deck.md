---
id: "T12"
title: "FSRS memory engine and deck logic (specs L1–L12)"
milestone: "M2"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "core"
size: "M"
depends_on: ["T11.B"]
scope_paths: ["packages/core/src/srs/**", "packages/core/src/deck/**", "packages/core/src/index.ts", "packages/core/test/srs/**", "packages/core/test/deck/**"]
acceptance_tests: ["packages/core/test/deck/deck.test.ts", "packages/core/test/deck/identity.test.ts", "packages/core/test/srs/srs.test.ts", "packages/core/test/srs/fold.property.test.ts"]
preinstalled_deps: ["ts-fsrs", "fast-check"]
owner_inputs: "none"
---

# T12 · FSRS memory engine and deck logic

## Goal
Replace the prototype's fixed interval ladder (1/3/7/14/30/60 days, lapses ignored, "mastered" only goes up) with **FSRS-6 via ts-fsrs**, as pure deterministic functions, plus the deck logic generalised from Thai-only to **any language pair**. The prototype's 18 learning tests become specs **L1–L6**; new FSRS specs **L7–L12**.

## Prepare (orchestrator)
Prototype references are committed to `main` first (`docs/reference/prototype/learning.js.txt`, `learning.test.cjs.txt`). Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T12 -Repo C:\Projects\sayloop -Base main -Deps "ts-fsrs@<pin> fast-check@<pin>" -DepsFilter "@repo/core"
```

## Context (read first)
- Plan `04-architecture.md` §4.3 (cards, review_logs), §10 (sync: logs are append-only; state = fold of logs), §15.1 (L1–L12 table); `03-experience-design.md` §4.3 (grading).
- Prototype reference (committed read-only by the orchestrator **to `main`** as `docs/reference/prototype/learning.js.txt` and `learning.test.cjs.txt` — non-test extensions, outside every test glob; never import them). Bugs to fix [LRN]: lapses don't reset progress ("5 correct, 1 miss, 1 correct" → next interval 60 days); due times are exact ms not calendar days; no daily new-card cap (121 cards due at once); pack order reversed; reverse-direction saves attach the wrong language's audio/romanization; duplicate detection by text equality.
- Style to keep: pure functions that take `now` and return new objects.

## Depends on
T11.B (schemas: `Card`, `ReviewLog`, `Item`, `ItemAlias`, `TranslationResult`, `LearnerProfile`).

## Scope (build exactly this)
1. **`srs/`**
   - `params.ts`: default FSRS parameters from ts-fsrs, `targetRetention` default 0.9 (0.8–0.95 allowed).
   - `review.ts`: `newCard(itemId, skill, now)`, `review(card, rating, now, params)` → new card (wraps ts-fsrs `repeat`/`next`).
   - `fold.ts`: `foldLogs(logs, params)` → card state per `(cardId)`: dedupe by log `id`, sort by `reviewedAt` then `id`, apply `review` sequentially. **Deterministic** regardless of input order/duplicates.
   - `mastery.ts`: `isMastered(card)` = state is Review **and** stability ≥ 21 days; can become false after a lapse.
   - `rating.ts`: `ratingFromExercise({ correct, latencyMs, hints, override, exerciseType })`: wrong → 1 (Again); `override` → at most 2 (Hard); correct with hints or latency above the exercise's slow threshold → 2; correct → 3 (Good); correct, no hints, below the fast threshold → 4 (Easy). Thresholds per exercise type in a config object.
   - `queue.ts`: `dueQueue(cards, { now, timeZone, newLimit, reviewLimit, logsToday })` — "due today" means `due` falls on or before **the end of the learner's local calendar day** (compute with `Intl.DateTimeFormat` and the IANA zone; no dependency); new cards limited to `newLimit` per local day **minus the new cards already introduced today, counted from `logsToday`** (first log of a card whose state was New before it); ordering: overdue reviews first (most overdue first), then learning/relearning, then new in authored order. Suspended and deleted cards never appear.
   - `card-id.ts`: **`cardIdFor(itemId, skill)`** = `'c_' + base32(sha256(itemId + '|' + skill)).slice(0, 26)` — deterministic, so every device of a user computes the same id for the same item and skill (04 §10 identity). Uses `node:crypto` in Node and a pure-TS SHA-256 fallback where `crypto.subtle` is async-only (keep it synchronous; a small vendored implementation is fine).
   - `session.ts`: `requeueAfterLapse(queue, cardId, gap = 3)` — an Again answer re-inserts the card after `gap` other cards within the session (relearning step).
2. **`deck/`**
   - `from-translation.ts`: `cardDraftFromTranslation(result, { sourceLang, targetLang, learnerTargetLang })` for **any pair**: the learnable text is whichever side is in the learner's target language; **audio references and romanization are taken only from that side** (L12). Returns an `ItemDraft` + skills to create.
   - `dedupe-key.ts`: `normalizeForMatch(text, lang)` (NFC, trim, collapse spaces, strip zero-width, lowercase Latin) and **`dedupeKeyFor(lang, text)`** = hex sha256 of `lang|normalizeForMatch(text)` — the natural key the server uses to merge user items created on two devices.
   - `upsert.ts`: `upsertItem(items, draft)` dedupes by `itemId` or by `dedupeKey`; merging can promote `favorite` and fill missing fields but never replaces audio/romanization from a different language; `applyAliases(items, cards, logs, aliases)` rewrites alias item ids to canonical ids and recomputes card ids with `cardIdFor` (used by the client sync engine after a pull).
   - `packs.ts`: `addPack(pack, existingCards, now)` idempotent, keyed on stable item IDs; `packSummary(pack, cards)` → `{added, total, missing}` ("Add missing N").
   - `categories.ts`: `categories(cards, packs)` with `All` first and pack categories available before any card exists; `filterByCategory(cards, category)` covers cards and due cards.
   - `sort.ts`: due sorted by due, then authored order (pack position), then createdAt.
3. **Tests** named with spec IDs:
   - **L1** card draft from a translation for any pair (en→es, th→en, ja→th…) — replaces "reject non-Thai".
   - **L2** upsert dedupes by id and normalised text; can promote to favourite.
   - **L3** due sorted by due then authored order (Survival pack starts with "Hello").
   - **L4** adding a pack twice creates no duplicates; summary reports missing N.
   - **L5** categories: All first; pack categories present before cards.
   - **L6** category filter covers cards and due cards.
   - **L7** a lapse lowers stability; `isMastered` can go from true to false.
   - **L8** with `newLimit: 10`, adding 121 new cards yields exactly 10 due today.
   - **L9** an Again answer requeues the card after 3 others in-session.
   - **L10** (property, fast-check) `foldLogs(shuffle(logs)) == foldLogs(logs)` and duplicates are ignored.
   - **L11** due dates use calendar days in the user's time zone (a card due at 23:30 Bangkok time is due "today" in Bangkok and "tomorrow" in UTC−5 appropriately; DST zone case included).
   - **L12** reverse-direction save (Thai source → English target for an English-speaking learner of Thai) attaches **Thai** romanization and audio refs only.
   - Regression: "5 correct, 1 miss, 1 correct" never schedules the next review ≥ 60 days out.
   - **Identity** (`identity.test.ts`): `cardIdFor` is stable across calls and differs per skill; `dedupeKeyFor('th', ' สวัสดี​ ')` equals `dedupeKeyFor('th', 'สวัสดี')`; `applyAliases` maps two devices' items for the same phrase to one canonical item, one card per skill, and re-points every log to the canonical card id.

## Out of scope
Exercise generation and session composition (T30); persistence (T16/T24); UI.

## Files and directories
`packages/core/src/srs/*.ts`, `packages/core/src/deck/*.ts`, exports in `packages/core/src/index.ts`, tests under `packages/core/test/{srs,deck}/`.

## Acceptance criteria
- [ ] All L1–L12 tests and the regression pass; property test runs ≥200 cases.
- [ ] No use of `Date.now()`/`new Date()` without an injected `now` inside `src/srs` or `src/deck` (lint or grep test).
- [ ] ts-fsrs is used only inside `src/srs` (other modules import our wrapper).
- [ ] `pnpm verify:task T12` passes.

## Verification commands
```powershell
pnpm --filter @repo/core test -- srs deck
pnpm verify:task T12
```

## Owner inputs needed
None.

## Pitfalls
- ts-fsrs API names differ across versions — read the installed version's types in `node_modules/ts-fsrs` and pin behaviour with tests.
- Time zones: never add 24 h to get "tomorrow" (DST); compute local dates via `Intl`.
- Folding must not depend on the device clock skew order beyond `reviewedAt` + `id` tie-break.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T12"`).
