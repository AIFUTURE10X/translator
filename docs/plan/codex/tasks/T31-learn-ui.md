---
id: "T31"
title: "Learn UI — Daily session, exercises, summary, target-language switcher; pack upgrade + prototype import; packs catalogue and offline downloads; decks (create, author, edit, reorder, share, import, progress), card detail with report/suspend/delete"
milestone: "M6"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "app (B1 also core)"
size: "M+split"
depends_on: ["T30.B", "T28.B", "T25", "T29.C", "T24.A2"]
scope_paths: ["apps/app/app/(tabs)/learn.tsx", "apps/app/app/{review,deck,card,share,import}/**", "apps/app/src/features/{learn,packs,deck,share,import}/**", "apps/app/test/{learn,packs,deck,import}/**", "apps/app/e2e/{session,offline-session,decks,share,import}.spec.ts", "apps/api/test/e2e-seeds/{packs,decks}.ts", "packages/core/src/import/**", "packages/core/src/packs/**", "packages/core/test/{import,packs}/**", "packages/i18n/locales/en/{learn,packs,deck,share,import}.json", "packages/i18n/locales/th/{learn,packs,deck,share,import}.json"]
acceptance_tests: ["apps/app/test/learn/session-screen.test.tsx", "apps/app/e2e/session.spec.ts", "packages/core/test/packs/upgrade.test.ts", "packages/core/test/import/prototype-import.test.ts", "apps/app/e2e/import.spec.ts", "apps/app/test/packs/download-manager.test.ts", "apps/app/e2e/offline-session.spec.ts", "apps/app/test/deck/deck-management.test.tsx", "apps/app/e2e/decks.spec.ts", "apps/app/e2e/share.spec.ts"]
preinstalled_deps: ["expo-document-picker (B1)"]
owner_inputs: "the owner's P0 \"Export my deck\" JSON (optional; a fixture is used in tests)"
---

# T31 · Learn UI

## Goal
The daily habit screen and everything around it: one **Start** button that runs a 2/5/10-minute session of mixed exercises with instant feedback and **zero waits** (prefetched audio), a satisfying summary, packs that download for **offline** use and upgrade without losing progress, the **import of prototype progress**, and **decks the learner owns and can teach with**: create, add phrases (caught or typed in), edit, reorder, suspend or delete cards (with Undo), share by link with "made by" attribution, revoke, and — if recipients opt in — see their progress.

## Prepare (orchestrator)
Runs are sequential in the app lane. Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T31.A -Repo C:\Projects\sayloop -Base main
.\codex-task.ps1 -Stage prepare -TaskId T31.B1 -Repo C:\Projects\sayloop -Base main -Deps "expo-document-picker@<pin>" -DepsFilter "@repo/app"
.\codex-task.ps1 -Stage prepare -TaskId T31.B2 -Repo C:\Projects\sayloop -Base main
.\codex-task.ps1 -Stage prepare -TaskId T31.B3 -Repo C:\Projects\sayloop -Base main
```

## Context (read first)
- Plan `03-experience-design.md` §4.3 (Daily session), §4.8 (decks, share, prototype import), §6.1 (prefetch), §6.3 (FeelEvents), §7 (Weekly Rhythm), §8 (a11y incl. `audioAllowed`); `04-architecture.md` §4.2 (packs/decks/manifest), §5.1 (deck CRUD via sync; share lifecycle routes), §8 item 6 (audio cache pinning), §10 (offline, identity).
- `@repo/core`: `composeSession`, `buildExercise`, `gradeExercise`, `weeklyRhythm`, `streakState`, `addPack`, `packSummary`, FSRS, `cardIdFor`; `@repo/ui` `ToneText`, `BidiText`, primitives; audio controller + cache (T25); sync engine + outbox (T28.A); Catch (T28.B); API: `/v1/content/manifest`, `/v1/enrich`, share/revoke/import/preview/report/progress (T24.A2), `/v1/reports`.
- LocalStore collections already exist (T16.B): `sessions`, `packs`, `decks`, `deckItems`, `deckImports`. Tab badge via `useTabBadges`. E2E server seeds go in your own `apps/api/test/e2e-seeds/*.ts` files.
- Prototype export format (T04): `{ format: "translator-deck-export", version: 1, exportedAt, storageKey: "thai_learning_cards_v1", cards: [{ id, thaiText, meaningText, phonetic, tag, knownCount, dueAt, favorite, … }] }`.

## Depends on
T30.B, T28.B (Catch + sync engine), T25, T29.C (fixture/published packs), T24.A2 (sharing routes). Runs are sequential in the app lane: A → B1 → B2 → B3.

## Run A — session
1. **Learn home** (`(tabs)/learn.tsx`): big **Start (5 min)** with a 2/5/10 chooser; Weekly Rhythm ring; optional streak chip (only if enabled; shows "paused" when paused); due forecast; **target-language switcher** (the learner's `user_languages`; "Add a language" lists Tier A/B languages with the "auto" label for Tier B); due count → `useTabBadges`.
2. **Session screen** (`review/[sessionId]`): slots from `composeSession` (passing `micAllowed` and `audioAllowed` from Comfort settings); exercise components for `listen_pick_meaning`, `script_pick_meaning`, `meaning_pick_script`, `tile_build`, `typed_answer`, `self_recall`; **placeholders** for `say_it` (T33) and `tone_round` (T32) that fall back to their non-voice / non-audio alternatives; instant feedback via FeelEvents (`correct`, `close`, `wrong` with the correct answer revealed and — if audio is allowed — played); **prefetch** the next slot's audio; review logs appended locally + outbox (card ids from `cardIdFor`); **resume** after an app kill (`sessions` collection); web keyboard shortcuts (1–4 options, Enter submit, Space play); reduced motion honoured.
3. **Summary**: "N phrases stronger · you'll remember M next week" from `summarizeSession`; rhythm ring animates; one suggestion.
**Acceptance (A)** — `session-screen.test.tsx` (renders each non-voice exercise; `correct`/`wrong` FeelEvents; a wrong answer reveals and plays the answer; with `audioAllowed: false` nothing plays and no listen exercise appears; logs use `cardIdFor` ids with `auto` grading; resume restores the same slot), `session.spec.ts` (Start → finish a 2-minute session → summary; the audio request for card N+1 starts before card N is answered).

## Run B1 — pack upgrade and prototype import
4. `packages/core/src/packs/upgrade.ts`: `applyPackRelease(localItems, cards, release)` — edited texts keep card state (same item ids), new items added, removed ones retired without deleting progress; **no duplicates**.
5. **Prototype import** (`import/prototype`): pick the JSON (document picker / web file input) → `importPrototypeDeck(json, publishedThaiItems, now)` in `packages/core/src/import/`: match by normalised Thai text (also after removing "ครับ/ค่ะ" slashes) → item ids; `knownCount` → approximate FSRS (0 → new; 1–2 → learning with small stability; ≥3 → review with stability ≈ last interval); favourites kept; unmatched rows become user items (`origin: 'user'`, `verification: 'auto'`, with `dedupeKey`) added to My phrases; summary "N matched · M kept as your phrases". The route also accepts `?from=prototype` (the link the prototype's sunset banner uses, T41).
**Acceptance (B1)** — `upgrade.test.ts` (v1 → v2 with a typo fix keeps every card's FSRS state, **no** duplicate items), `prototype-import.test.ts` (fixture with 20 rows incl. slash strings and 3 unknown phrases: exact matched/unmatched counts; mapping per rule; favourites kept), `import.spec.ts` (uploading the fixture shows the summary; matched cards appear in My phrases).

## Run B2 — packs catalogue and offline downloads
6. **Packs catalogue** (Learn → Packs): manifest fetch, progress per pack (`packSummary`), idempotent "Add missing N"; **download manager**: progress, pause/resume, storage estimate, "offline ready" badge; pins the pack's audio in the audio cache; removing a pack from offline unpins it. E2E seed `e2e-seeds/packs.ts` serves the fixture manifest and pack files from the memory object store.
**Acceptance (B2)** — `download-manager.test.ts` (pause/resume continues without re-downloading finished files; pinned entries survive LRU; unpin on removal), `offline-session.spec.ts` (after downloading the fixture pack, `setOffline(true)` → a full session completes with **zero network requests**).

## Run B3 — decks, card actions, sharing
7. **Decks** (`deck/[id]`, Learn → My decks): **My phrases** (the default deck) plus user decks: **create** (title, description, "made by" display name ≤40 chars), **rename**, **delete** (with Undo 5 s; cards stay), **add phrase** — from My phrases, from a caught translation, or **typed in manually** (text + language → `/v1/enrich { text, lang, gloss? }` → item + cards), **remove from deck**, **reorder** (drag on touch, up/down buttons and keyboard on web), all written through the sync outbox (offline-first). Titles/names that fail `checkPublicText` show an inline message before sharing.
8. **Card detail** (`card/[itemId]`): `ToneText`, variants (ครับ/ค่ะ), usage/culture notes, normal/slow audio, "auto" tag; **Edit** text/gloss/notes for `origin: 'user'` items (re-enrich on text change; card state kept); **Suspend / Unsuspend**; **Delete** (tombstones the user item and its cards, or removes a pack item from My phrases) with **Undo**; **Report** (kinds `wrong_translation`, `wrong_tone`, `bad_audio`, `offensive`, `other` + optional text → `/v1/reports` target `item` + version).
9. **Share**: deck → Share → link (`POST /v1/decks/:id/share`) → native share sheet; **Stop sharing** (`DELETE …/share`); **Learners' progress** (owner; lists opted-in recipients only). `share/[token]` route → preview (title, made by, language, sample phrases) → **Import** (idempotent) with an opt-in "Share my progress on this deck with its creator" toggle (off by default) → **Report this deck** link.
**Acceptance (B3)** — `deck-management.test.tsx` (create/rename/delete+Undo/reorder produce the right outbox entries; manual add calls enrich with `{text, lang}`; edit keeps card state; suspend hides the card from `dueQueue`; delete+Undo restores), `decks.spec.ts` (**create a deck → add a caught phrase → share → a second browser context opens the link and imports it**; importing twice keeps one copy; after Stop sharing the link shows "no longer available"), `share.spec.ts` (recipient opts in → the owner's progress view shows "Learner 1"; the report link submits).
- axe clean on Learn home, session, summary, deck and card detail; `pnpm verify:task T31.<run>` passes.

## Out of scope
Say it component (T33), Tone Duel (T32), scenes (T34), paywall (T35), Tutor Lite classes (v1.2).

## Verification commands
```powershell
pnpm --filter @repo/core test -- packs import
pnpm --filter @repo/app test -- learn packs deck import
pnpm e2e:web -- session.spec.ts offline-session.spec.ts decks.spec.ts share.spec.ts import.spec.ts
pnpm verify:task T31.A   # / T31.B1 / T31.B2 / T31.B3
```

## Owner inputs needed
None to build. The owner imports their real export at DC2.

## Pitfalls
- Never wait on the network inside a session; if audio isn't cached, show the item and fetch in the background.
- Keep the session composer pure (T30); the screen only renders slots.
- Pinning must survive LRU eviction; unpin when a pack is removed from offline.

## Split plan
- **T31.A** items 1–3. Acceptance: `session-screen.test.tsx`, `session.spec.ts`.
- **T31.B1** items 4–5 (app + core). Acceptance: `upgrade.test.ts`, `prototype-import.test.ts`, `import.spec.ts`.
- **T31.B2** item 6. Acceptance: `download-manager.test.ts`, `offline-session.spec.ts`.
- **T31.B3** items 7–9. Acceptance: `deck-management.test.tsx`, `decks.spec.ts`, `share.spec.ts`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T31.A"`, `"T31.B1"`, `"T31.B2"` or `"T31.B3"`).
