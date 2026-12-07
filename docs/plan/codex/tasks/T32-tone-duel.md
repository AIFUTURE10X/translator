---
id: "T32"
title: "Tone Duel ear trainer — adaptive \"which tone?\" and \"same or different?\" rounds from the learner's deck, confusion matrix"
milestone: "M6"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "core+app"
size: "M"
depends_on: ["T31.B2"]  # session slot placeholder (T31.A) + downloaded fixture packs (T31.B2)
scope_paths: ["packages/core/src/tone-duel/**", "packages/core/src/index.ts", "packages/core/test/tone-duel/**", "apps/app/app/tone-duel.tsx", "apps/app/src/features/tone-duel/**", "apps/app/src/features/learn/slots/ToneRoundSlot.tsx", "apps/app/test/tone-duel/**", "apps/app/e2e/tone-duel.spec.ts", "packages/i18n/locales/en/tone-duel.json", "packages/i18n/locales/th/tone-duel.json"]
acceptance_tests: ["packages/core/test/tone-duel/engine.test.ts", "packages/core/test/tone-duel/simulation.test.ts", "apps/app/test/tone-duel/round.test.tsx", "apps/app/e2e/tone-duel.spec.ts"]
preinstalled_deps: []
owner_inputs: "none (curated minimal pairs come from T29 sources)"
---

# T32 · Tone Duel

## Goal
A signature feature that costs **$0 per use**: short, adaptive ear-training rounds that teach learners to **hear** Thai tones before producing them — built from **their own deck first**, with several voices, holding difficulty near **80% accuracy**, and remembering which tones they confuse.

## Prepare (orchestrator)
No new deps. Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T32 -Repo C:\Projects\sayloop -Base main
```

## Context (read first)
- Plan `03-experience-design.md` §4.5 (Tone Duel), §6.3 (FeelEvents), §6.6 (earcons single-pitch, never over speech), §8 (glyph + colour + screen-reader names); `01-product-vision.md` §4.1 (signature); research [LS]: perception training improves Thai tone discrimination; hearing precedes producing.
- `@repo/core`: tone systems (thai5 ids, glyphs), `thaiTone` calculator (T29), minimal-pairs data (`packages/content/sources/minimal-pairs/th.yaml` published in packs), items with syllables/audio refs; `@repo/ui` `ToneGlyph`, colours; audio controller (all playback through it).
- Runs fully offline on downloaded audio.

## Depends on
T31.B2 (session slots from T31.A; downloaded packs and pinned audio from T31.B2 — the offline Playwright criterion needs the download manager).

## Scope (build exactly this)
1. **Engine** `packages/core/src/tone-duel/`:
   - `buildCandidateSets(userItems, curatedSets, packItems)` → tone-minimal sets, preferring sets that include at least one of the learner's own items (from the deck), then curated;
   - round types: `which_tone` (play one syllable/word; choose among the 5 tones) and `same_different` (two clips; same tone or not);
   - **adaptive staircase** targeting ~80%: difficulty levels vary option count (2 → 3 → 5 tones), confusability (pairs the learner confuses most), and voice variety (single voice → mixed voices); 3-correct-up / 1-wrong-down rule (or equivalent) converging near 80%;
   - `recordAnswer(state, { presentedTone, chosenTone })` updates a **5×5 confusion matrix** and accuracy per tone;
   - `nextRound(state, rng)`; `summary(state)` → e.g. "you hear falling as high 40% of the time".
2. **Screen** `app/tone-duel.tsx` + `features/tone-duel/`: 30-second round timer that the learner can **extend (×2) or turn off** (profile `duelTimer`, WCAG 2.2.1 Timing Adjustable; the choice is offered on the round screen and in Comfort settings); when `audioAllowed` is false the screen explains that Tone Duel needs sound and offers to turn it on; five big answer buttons, each **colour + contour glyph + name**, accessible labels; replay button; on a miss, **both clips replay side by side** (presented vs chosen tone's example) through the controller; combo meter; FeelEvents `correct`/`wrong`; earcons only after speech ends; results screen with the confusion summary.
3. **Session slot** `ToneRoundSlot.tsx` implementing the `tone_round` slot used by the Daily session (T31).
4. **Persistence:** confusion matrix in the LocalStore `toneStats` collection (already declared by T16.B — no schema change) and synced (upsert via the outbox).

## Out of scope
Tone Mirror / pitch analysis (v1.1, gated by GT), non-Thai tone systems in the UI (engine types allow them).

## Files and directories
As in `scope_paths`.

## Acceptance criteria
- [ ] Candidate sets prefer the learner's own items (fixture deck containing ใกล้ produces the ใกล้/ไกล set first); every set's members differ only in tone (via calculator + letters-without-diacritics).
- [ ] **Simulation:** a simulated listener with per-tone true accuracies (e.g. falling/high confused) converges to 70–90% observed accuracy within 20 rounds and stays there; the confusion matrix reflects the simulated confusions.
- [ ] Round component: five options with glyph + accessible tone names; a miss triggers the side-by-side replay (controller calls in order); no earcon is requested while audio plays; with the timer off no countdown runs and the round ends only on answer; extend doubles the time.
- [ ] Playwright (fake API + fixture pack, offline after download): a round completes with **zero network requests**; the results screen shows a confusion summary.
- [ ] `pnpm verify:task T32` passes.

## Verification commands
```powershell
pnpm --filter @repo/core test -- tone-duel
pnpm --filter @repo/app test -- tone-duel
pnpm e2e:web -- tone-duel.spec.ts
pnpm verify:task T32
```

## Owner inputs needed
None. DC2 checks audio clarity and feel on devices.

## Pitfalls
- Use pre-rendered pack audio (normal style) only; never request fresh TTS in a round (keeps it $0 and offline).
- Don't show tone names only by colour; glyph + text always.
- Keep round length short (≈30 s) — it's a micro-session and a Daily session slot.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T32"`).
