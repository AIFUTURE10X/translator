---
id: "T28"
title: "Client sync engine (outbox, aliases, decks) and offline state/search; history, favourites, Save & Learn (Catch) into My phrases with card flight"
milestone: "M4"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "app"
size: "M+split"
depends_on: ["T26", "T16.B", "T24.A2"]  # A; B also needs T23
scope_paths: ["apps/app/src/features/{sync,offline}/**", "apps/app/src/features/{history,catch}/**", "apps/app/src/features/translate/ResultCard.tsx (wire Learn this / favourite callbacks only)", "apps/app/app/(tabs)/translate.tsx (mount history sheet and offline banner only)", "apps/app/test/{sync,offline,history,catch}/**", "apps/app/e2e/{offline,catch}.spec.ts", "apps/api/test/e2e-seeds/sync.ts", "packages/i18n/locales/en/{sync,history,catch}.json", "packages/i18n/locales/th/{sync,history,catch}.json"]
acceptance_tests: ["apps/app/test/sync/sync-engine.test.ts", "apps/app/test/offline/phrase-search.test.ts", "apps/app/e2e/offline.spec.ts", "apps/app/test/catch/save.test.ts", "apps/app/test/history/history.test.tsx", "apps/app/e2e/catch.spec.ts"]
preinstalled_deps: ["@react-native-community/netinfo"]
owner_inputs: "none"
---

# T28 · Sync engine, offline, history and Catch

## Goal
Close the first half of the loop: every translation lands in **history**, can be **favourited**, and one tap (**Learn this**, or swipe up) turns it into an enriched card that **flies into My phrases** — for **any language pair** — with audio and romanization from the **target-language side**. Everything works offline, **syncs for guests too**, and survives the server merging duplicate items (aliases).

## Prepare (orchestrator)
Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T28.A -Repo C:\Projects\sayloop -Base main -Deps "@react-native-community/netinfo@<pin>" -DepsFilter "@repo/app"
.\codex-task.ps1 -Stage prepare -TaskId T28.B -Repo C:\Projects\sayloop -Base main
```

## Context (read first)
- Plan `03-experience-design.md` §4.2 (Catch), §6.3 (`catch` feel event), §1 rule 10 (offline is a state); `04-architecture.md` §10 (sync: outbox of review logs + LWW upserts + tombstones; pull with cursor, aliases, `foldVersion`; identity), §14 (history retention default 90 days); `01-product-vision.md` §7.1 (free: 50 saved phrases; paywall on the 51st).
- `@repo/core`: `cardDraftFromTranslation`, `upsertItem`, `applyAliases`, `cardIdFor`, `dedupeKeyFor`, `foldLogs`, plans. API: `/v1/enrich`, `/v1/sync/push`, `/v1/sync/pull` (aliases, decks). LocalStore (T16.B — every collection already declared: `outbox`, `drafts`, `aliases`, `decks`, `deckItems`, `translations` …). Session: `useSession().defaultDeckId` (T25). Badges: `useTabBadges` (T16.A) — never edit the tab layout.
- Prototype bugs fixed here [FE][LRN]: save disabled for non-Thai pairs; wrong-language audio saved on reverse-direction cards; no history.

## Depends on
A: T26, T16.B, T24.A2 (sync, decks, aliases on the server). B: A and T23 (`/v1/enrich`).

## Run A — sync engine and offline
1. **Sync engine** `features/sync/engine.ts`: outbox in LocalStore (review logs by ULID; upserts and tombstones for every `SYNC_TABLES` collection, incl. decks and deck items); `flush()` pushes in batches ≤500, marks sent only on 2xx, exponential backoff with jitter, never drops items; `pull()` with persisted cursor applies changes (LWW by `updated_at`, tombstones delete locally, server card states replace local), then **applies `aliases` with `applyAliases`** (items, cards via `cardIdFor`, deck items, pending outbox entries) so a client never keeps a duplicate the server merged; triggers: app start, foreground, reconnect, after local writes (debounced 2 s); works for anonymous sessions; `foldVersion` mismatch → full re-pull of cards; on `onLinked` (T25) re-keys nothing locally (ids of items/cards are user-independent) and resumes.
2. **Offline** `features/offline/`: network status (NetInfo on native; `navigator.onLine` + events on web); calm `OfflineBanner` (mounted on the Translate tab); when offline, submitting a translation searches **downloaded pack items and saved items** (NFC, strip zero-width, ignore spaces; Thai-aware substring; no `Intl.Segmenter`) and shows "From your phrases" results instead of an error; queued sync flushes on reconnect; toasts instead of alerts.
**Acceptance (A)** — `sync-engine.test.ts`, `phrase-search.test.ts`, `offline.spec.ts`:
- [ ] Sync engine (fake API + LocalStore fake): outbox flushes in ULID order; a failed push retries with backoff and later succeeds without duplicates; a pull applies LWW, tombstones and **aliases** (a local duplicate item collapses into the canonical id, its cards re-keyed with `cardIdFor`, pending outbox logs re-pointed); cursor persists across restarts; anonymous session syncs; deck create/rename/reorder/delete round-trips.
- [ ] Playwright offline (`context.setOffline(true)`): banner visible; submitting a saved phrase returns "From your phrases"; a Catch made offline appears in **`GET /v1/sync/pull`** (called through the e2e API from the test) after `setOffline(false)`; **no unhandled console errors**.

## Run B — history and Catch
3. **History** `features/history/`: every translation stored locally (mode, languages, texts, romanization, detected language, `translationId`, timestamp) and synced; History sheet with search (normalised substring on both texts), favourites filter, delete with **Undo (5 s)**, and a "Keep history for 30 / 90 / 365 days" control inside the sheet (default 90; saved to the profile via the outbox).
4. **Catch** `features/catch/`: `Learn this` and swipe-up on the result card → `catch` feel event + **card flight** (Reanimated arc to the Learn tab icon; reduced motion → cross-fade) → optimistic local item (with `dedupeKey`) + draft with shimmer → `POST /v1/enrich` → `upsertItem` + cards for skills recognize/recall/listen/speak with ids from `cardIdFor` (`source: 'translate'`) + a `deck_items` row in **My phrases** (`defaultDeckId`) → outbox; the Learn badge increments through `useTabBadges`; duplicates merge; failure keeps a draft with Retry; **free cap**: at 50 saved phrases (local count) or a server `QUOTA_EXCEEDED`, call the paywall trigger port with placement `save_51` (T35.B implements; stub navigates to `/paywall`).
**Acceptance (B)** — `save.test.ts`, `history.test.tsx`, `catch.spec.ts`:
- [ ] **L12 at UI level:** saving a TH→EN translation for an English-speaking learner of Thai stores an item with `lang: 'th'`, Thai romanization and Thai audio refs (no English romanization).
- [ ] Saving an `es→ja` translation works (Tier B, item marked `auto`); saving the same phrase twice merges into one item with one card per skill; the item appears in My phrases.
- [ ] The 51st save for a free user triggers placement `save_51` and does not create the item.
- [ ] History: search, favourite filter, delete + Undo restores, retention choice saved.
- [ ] Playwright: translate → Learn this → the Learn tab badge increments; history lists the translation; favourite toggles; delete + Undo restores.

## Out of scope
Learn tab screens (T31), deck management UI (T31.B3), paywall UI (T35.B), pack downloads (T31.B2).

## Verification commands
```powershell
pnpm --filter @repo/app test -- sync offline history catch
pnpm e2e:web -- offline.spec.ts catch.spec.ts
pnpm verify:task T28.A   # / T28.B
```

## Owner inputs needed
None. DC1 checks the card flight + haptic on devices.

## Pitfalls
- Never block the UI on enrichment; the card exists locally first.
- The outbox must survive app kills (persist before sending).
- Apply aliases **before** flushing new logs, so a log never targets a card id the server already retired.

## Split plan
- **T28.A** items 1–2. Scope: `features/{sync,offline}/**`, `(tabs)/translate.tsx` (offline banner only), `test/{sync,offline}/**`, `e2e/offline.spec.ts`, `e2e-seeds/sync.ts`, `sync` locale files. Acceptance: `sync-engine.test.ts`, `phrase-search.test.ts`, `offline.spec.ts`.
- **T28.B** items 3–4. Scope: `features/{history,catch}/**`, `ResultCard.tsx` (callbacks only), `(tabs)/translate.tsx` (history sheet only), `test/{history,catch}/**`, `e2e/catch.spec.ts`, `history`/`catch` locale files. Acceptance: `save.test.ts`, `history.test.tsx`, `catch.spec.ts`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T28.A"` / `"T28.B"`).
