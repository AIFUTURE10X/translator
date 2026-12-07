---
id: "T30"
title: "Exercise engine, answer matcher, Daily session composer, Weekly Rhythm/streak logic and reminder planning (pure)"
milestone: "M6"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "core"
size: "M+split"
depends_on: ["T12"]
scope_paths: ["packages/core/src/{exercises,matcher,session,rhythm,reminders}/**", "packages/core/src/rng.ts", "packages/core/src/index.ts", "packages/core/test/{exercises,matcher,session,rhythm,reminders}/**", "packages/core/test/rng.test.ts"]
acceptance_tests: ["packages/core/test/rng.test.ts", "packages/core/test/exercises/exercises.test.ts", "packages/core/test/matcher/matcher.test.ts", "packages/core/test/session/composer.test.ts", "packages/core/test/rhythm/rhythm.test.ts", "packages/core/test/reminders/reminders.test.ts"]
preinstalled_deps: []
owner_inputs: "none (matcher thresholds are config; calibrated later from T08 golden clips)"
---

# T30 · Exercise engine and Daily session

## Goal
The pure logic behind "practise": an **exercise ladder** from recognising to producing, distractors that train the hard part (**tone-minimal** for Thai), a forgiving **answer matcher** shared by typing and Say it, a **Daily session composer** that fits 2/5/10 minutes at ~80–85% predicted success, and the **Weekly Rhythm / optional streak / reminder** rules — all deterministic, seeded and testable.

## Prepare (orchestrator)
No new deps. Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T30.A -Repo C:\Projects\sayloop -Base main
.\codex-task.ps1 -Stage prepare -TaskId T30.B -Repo C:\Projects\sayloop -Base main
```

## Context (read first)
- Plan `03-experience-design.md` §4.3 (Daily session), §4.4 (Say it states), §7 (gamification rules), `04-architecture.md` §4.3 (cards/logs/daily_activity); research [LS]: production decays fastest; feedback doubles recall benefit; micro-sessions 2–7 min.
- `@repo/core`: FSRS wrapper and queue (T12), `Item` with syllables/tokens, language registry (tone systems), plans; minimal pairs data format from T29 (`{ sets: [{ items: [text…] }] }`).
- Pure functions: inject `now`, `timeZone`, and a seeded RNG (`createRng(seed)` — you create it in `src/rng.ts`: a small deterministic PRNG such as mulberry32 with `next()`, `int(n)`, `shuffle(arr)`).
- Accessibility: learners may turn off **audio** (`audioAllowed: false`, "can't listen now") as well as the microphone (`micAllowed: false`); every exercise must have a path for each.

## Depends on
T12.

## Scope (build exactly this)
0. **`rng.ts`** — `createRng(seed)` (deterministic; same seed → same sequence; `shuffle` never mutates its input).
1. **Exercises** `exercises/`: types `listen_pick_meaning`, `script_pick_meaning`, `meaning_pick_script`, `tile_build`, `typed_answer`, `say_it`, `self_recall`, `tone_round`; `buildExercise(item, skill, ctx)` → spec `{ type, prompt, options?, answer, audio?, hintable }`; `nextExerciseType(card, skill, { micAllowed, audioAllowed, tonal })` progressing recognise → produce (production types unlocked once recognition stability ≥ 2 days); every type has a **non-voice alternative** (`say_it` → `typed_answer` or `tile_build` when mic not allowed) and a **non-audio alternative** (`listen_pick_meaning` → `script_pick_meaning`, `tone_round` skipped when `audioAllowed: false`).
2. **Distractors**: same category, different concept, never equal to the answer after normalisation, no duplicates; for tonal languages include ≥1 **tone-minimal** distractor when the pool or minimal-pair data has one; tile builder uses stored `tokens` (never `Intl.Segmenter`) and a seeded shuffle that differs from the answer order when there are ≥2 tokens.
3. **Matcher** `matcher/`: `normalizeAnswer(text, lang, { romanization })` (NFC; strip punctuation and zero-width; Latin lowercase; Thai: remove spaces and optional polite particles ครับ/ค่ะ/คะ/นะ at the end; romanization: optional diacritic-insensitive mode); `similarity(a, b)` = 1 − CER; `matchTyped(input, expected[], lang)` → `correct | close | wrong` (close: similarity ≥ 0.8); `matchSpoken(transcript, targets[], lang, thresholds)` → `understood | close | not_yet` (defaults `understood ≥ 0.85`, `close ≥ 0.6`, from config).
4. **Grading** glue: `gradeExercise(spec, response, latencyMs, hints, override)` → `{ correct, rating }` via `ratingFromExercise` (T12); override caps at Hard.
5. **Session composer** `session/`: `composeSession({ cards, items, logsToday, now, timeZone, minutes: 2|5|10, newLimit, rng, micAllowed, audioAllowed, tonal })` → ordered slots: overdue/due reviews first (most overdue first), capped new items in authored order, **1 tone slot** if tonal and audio allowed, **1 speaking slot** if mic allowed; per-type time estimates; stop when the budget is filled; prefer a mix predicted (FSRS retrievability) to average **0.8–0.85** success; interleave types; `summarizeSession(logs, cardsBefore, cardsAfter, now)` → `{ strengthened, reviewed, accuracy, forecastNextWeek }`.
6. **Rhythm & streak** `rhythm/`: `weeklyRhythm(activity, { goalDays: 5, weekStartsOn, timeZone, now })` → `{ daysMet, goal, met }`; `streakState(activity, { enabled, paused, weekendMode, timeZone, now })` → `{ current, freezesBanked (earned: +1 per completed Daily session on a rhythm day, max 2), repairAvailable (one missed day repairable once, within 48 h), paused }` — **pause** freezes the streak for up to 14 days (holiday, illness) without spending freezes, and **weekend mode** makes Saturday/Sunday never break it; DST-safe local dates via `Intl`.
7. **Reminders** `reminders/`: `planReminder({ dueForecast, now, timeZone, reminderTime, quietHours, lastSentAt, templateHistory, rhythm })` → `null` or `{ at, templateKey }`; **≤1 per local day**; none in quiet hours; none if nothing is due and the rhythm goal is met; templates rotate with a repeat penalty (never one of the last 3); template keys map to **no-guilt** copy in i18n.

## Out of scope
UI (T31), Tone Duel engine (T32), server STT (T33).

## Files and directories
As in `scope_paths`.

## Acceptance criteria
- [ ] RNG: same seed → same sequence; `shuffle` is a permutation and leaves the input intact.
- [ ] Exercises: for fixture decks, each type builds a valid spec; distractors never equal the answer (property test over 500 seeded runs); Thai multiple-choice includes a tone-minimal distractor when one exists in the pool; tile order ≠ answer order for ≥2 tokens; with `micAllowed: false` no `say_it` is produced; with `audioAllowed: false` no `listen_pick_meaning` or `tone_round` is produced.
- [ ] Matcher: Thai `"สวัสดีครับ"` vs target `"สวัสดี"` (form-tolerant) → correct/understood; a one-character typo in 8 → close; diacritic-insensitive romanization mode accepts `sawatdii` for `sà-wàt-dii`; empty transcript → `not_yet`.
- [ ] Composer: 2/5/10-minute budgets land within ±20% of the target by the time estimates; new items ≤ `newLimit`; tone and speak slots present when enabled; mean predicted success of the chosen set within 0.75–0.9 on the fixture deck; deterministic for a seed.
- [ ] Rhythm/streak: week boundaries and DST (e.g. `America/New_York` March change) handled; freezes earned and capped at 2; repair works once within 48 h; a 10-day pause keeps the streak and spends no freeze, a 15-day pause ends it; weekend mode ignores Saturday/Sunday; streak disabled → no streak values surfaced.
- [ ] Reminders: never 2 in a local day; none in quiet hours; template not among the last 3; no reminder when nothing is due and rhythm met.
- [ ] `pnpm verify:task T30` passes.

## Verification commands
```powershell
pnpm --filter @repo/core test -- exercises matcher session rhythm reminders
pnpm verify:task T30
```

## Owner inputs needed
None.

## Pitfalls
- No `Math.random()` — only the seeded RNG.
- Keep time estimates in one config object so the UI and tests agree.
- Thai particle tolerance must not accept a different word that merely ends like a particle — only strip at the end, and only the listed particles.

## Split plan
- **T30.A** items 0–4 (rng, exercises, distractors, matcher, grading). Acceptance: `rng.test.ts`, `exercises.test.ts`, `matcher.test.ts`.
- **T30.B** items 5–7 (composer, summary, rhythm/streak, reminders). Acceptance: `composer.test.ts`, `rhythm.test.ts`, `reminders.test.ts`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T30.A"` / `"T30.B"`).
