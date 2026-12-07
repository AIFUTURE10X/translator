---
id: "T24"
title: "Sync with identity merge (decks included), content manifest, deck sharing lifecycle (share/revoke/import/report/progress), reports, feedback, retention purge; deploy wiring, smoke:deploy, nightly jobs, eval suites"
milestone: "M3"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "api (A1, A2) · ops (B1) · ai (B2)"
size: "M+split"
depends_on: ["T12", "T17.B", "T18.B"]  # A1; A2 after A1; B1 needs T22, T23, T21.B; B2 needs T21.B
scope_paths: ["apps/api/src/routes/{sync,content,decks,share,reports,feedback,cron-retention}.route.ts", "apps/api/src/services/{sync,share,content,reports,feedback,retention}*.ts", "apps/api/vercel.json (crons only)", "apps/api/test/{sync,sync.property,sync.identity,content,decks,share,reports,feedback,retention}.test.ts", "apps/api/test/factories/{sync,deck,report}.ts", "scripts/smoke-deploy.mjs", "scripts/test/smoke-deploy.test.mjs", ".github/workflows/nightly.yml", "docs/runbooks/deploy.md", "packages/ai/evals/**", "packages/ai/package.json (scripts only)"]
acceptance_tests: ["apps/api/test/sync.test.ts", "apps/api/test/sync.property.test.ts", "apps/api/test/sync.identity.test.ts", "apps/api/test/decks.test.ts", "apps/api/test/share.test.ts", "apps/api/test/content.test.ts", "apps/api/test/reports.test.ts", "apps/api/test/feedback.test.ts", "apps/api/test/retention.test.ts", "scripts/test/smoke-deploy.test.mjs", "packages/ai/evals/test/eval.test.ts"]
preinstalled_deps: []  # fast-check is already in @repo/api since T17.A
owner_inputs: "Run B1 needs (for the live deploy, not for tests) Vercel Pro, Neon, Upstash, R2 + CDN domain, Sentry, Resend, GitHub secrets (O-15, O-25)"
---

# T24 · Sync, sharing and operations

## Goal
Zero lost progress and a deployable service: **conflict-free sync** for everyone including guests — with **one item and one card per skill** even when two devices catch the same phrase offline — and **user decks as first-class synced data**; the offline **content manifest**; the **deck sharing lifecycle** (share, revoke, preview, report, import, opt-in recipient progress — the MVP seed of teaching); **reports** on content and AI output; **feedback** with diagnostics; a **retention purge**; plus the deploy runbook, a deploy smoke test, the **nightly** jobs that catch model sunsets, and **eval suites** for every AI capability.

## Prepare (orchestrator)
No new deps (`fast-check` is in `@repo/api` since T17.A). T24.B2 needs the T08 golden-set templates and ADR thresholds copied into `packages/ai/evals/golden/` and `evals/thresholds.json` in its acceptance commit. Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T24.A1 -Repo C:\Projects\sayloop -Base main
.\codex-task.ps1 -Stage prepare -TaskId T24.A2 -Repo C:\Projects\sayloop -Base main
.\codex-task.ps1 -Stage prepare -TaskId T24.B1 -Repo C:\Projects\sayloop -Base main
.\codex-task.ps1 -Stage prepare -TaskId T24.B2 -Repo C:\Projects\sayloop -Base main
```

## Context (read first)
- Plan `04-architecture.md` §4 (identity: `cardIdFor`, `dedupe_key`, `item_aliases`; decks, `deck_imports`, reports, feedback), §5.1 (routes incl. "Deck CRUD via sync"), §6.5 (nightly), §10 (sync rules), §14 (retention table), §16 (CI/CD, environments); decisions D21, D22, D25.
- `@repo/core`: `foldLogs`, `cardIdFor`, `dedupeKeyFor`, `applyAliases`, `SyncPushInput`/`SyncPullResult` (`SYNC_TABLES`), `ReportInput`, `FeedbackInput`, `checkPublicText` (moderation). `apps/api`: `services/identity.ts` (`aliasUserItem`) and `services/merge.ts` from T18.A — **reuse them, don't duplicate**. Routes are `*.route.ts` files; factories in `test/factories/<feature>.ts`.
- T08's eval harness and golden-set templates live in `spikes/evals` (read-only reference).

## Depends on
A1: T12, T17.B, T18.B. A2: A1. B1: T22, T23, T21.B. B2: T21.B (and ADRs 0003–0005 thresholds).

## Run A1 — sync and identity
1. `POST /v1/sync/push` (session): `SyncPushInput` (logs ≤500, upserts ≤500, tombstones ≤500) for `SYNC_TABLES` only (`items` with `origin: 'user'`, `cards` (favourite/suspended/deletedAt only — FSRS fields are server-computed), `decks` (kinds `user` only; the `user_default` deck exists from session creation), `deck_items`, `deck_imports` (`shareProgress` only), `translations`, `learner_profiles`, `user_languages`, `daily_activity`, `tone_stats`, `attempts`). Rows are always forced to the caller's `user_id`/`owner_id`.
   - **Items:** an upsert whose `dedupe_key` matches another live user item of the caller → `aliasUserItem` (canonical = earliest `created_at`, tie by id; alias recorded; cards, deck items and logs re-pointed; affected cards refolded).
   - **Logs:** each log's `card_id` must equal `cardIdFor(itemId, skill)` after alias resolution (else it is re-pointed and `client_card_id` kept); insert `ON CONFLICT DO NOTHING`; every touched card's state is recomputed by folding **all** its logs.
   - **Decks:** server validation — ≤50 decks and ≤2,000 items per deck per user; title ≤80 chars; `made_by` ≤40 chars; a deck cannot be edited by a non-owner; `deck_items.position` renumbered deterministically on conflict.
   - Upserts last-writer-wins on `updated_at` (server keeps the newer); tombstones set `deleted_at`.
2. `GET /v1/sync/pull?cursor=` → changes since the cursor (monotonic `(updated_at, id)` pair or server sequence) including tombstones, recomputed cards, **`aliases` created since the cursor**, and — for decks the caller imported — the sharer's items as read-only rows; `foldVersion`; new cursor; page size limit.
**Acceptance (A1)** — `sync.test.ts`, `sync.property.test.ts`, `sync.identity.test.ts`:
- [ ] **Two-device convergence:** devices A and B push interleaved, overlapping log batches (duplicated, out of order, clock-skewed) → server card states equal `foldLogs(all logs)`; the same batch twice is a no-op; fast-check over random interleavings.
- [ ] **Two devices catch the same phrase offline** (different client item ULIDs, same text + lang), each creates cards for 4 skills and reviews them, then both sync in either order → **one item, one card per skill, every log attached** to the canonical card, an alias returned by pull to the losing device, and the losing device's `applyAliases` result equals the server state.
- [ ] LWW: an older `updated_at` never overwrites a newer row; tombstones propagate via pull; a push can't write another user's rows or a `pack`/`shared` deck.
- [ ] Deck limits enforced (51st deck → `INVALID_INPUT`); deck and deck-item create/rename/reorder/delete round-trip through push → pull.
- [ ] Pull pagination: cursors monotonic; no row missed or duplicated across pages.

## Run A2 — content manifest, sharing, reports, feedback, retention
3. `GET /v1/content/manifest?lang=` (public, cacheable) → latest `content_releases` row's manifest URL + checksum.
4. **Sharing** (`decks.route.ts`, `share.route.ts`):
   - `POST /v1/decks/:id/share` (owner only) → requires `checkPublicText` to pass on title, description and `made_by` (else `CONTENT_BLOCKED`) → `share_token` = `base64url(deckId).base64url(HMAC(SHARE_TOKEN_SECRET, deckId + version))`; clears `share_revoked_at`.
   - `DELETE /v1/decks/:id/share` (owner) → sets `share_revoked_at`; the token stops working everywhere (preview, import).
   - `GET /v1/share/:token` (public) → preview `{ title, description?, madeBy?, lang, itemCount, sample: first 5 item texts }` — no user ids or emails; revoked/tampered → 404.
   - `POST /v1/share/:token/report` (public; Turnstile; ≤5/hour/IP) → a `reports` row with target `share`.
   - `POST /v1/decks/import/:token` (session) → read-only copy (`kind: 'shared'`) + `deck_imports` row (`shareProgress: false`), **idempotent** per (caller, source deck, version).
   - `GET /v1/decks/:id/progress` (source-deck owner) → for recipients with `shareProgress: true` only: `{ label: 'Learner 1…n' (stable per import, no names), startedItems, masteredItems, lastActiveDate }`.
5. **Reports** `POST /v1/reports` (session) → `ReportInput` targets `item` (+ version), `translation` (by `translationId`), `scene_turn` (session + turn index; stores the reply text snapshot), `share`; kinds incl. **`ai_output_offensive`**; `text` ≤500; status `new`.
6. **Feedback** `POST /v1/feedback` (session; multipart: JSON `FeedbackInput` + optional screenshot JPEG ≤1 MB checked by magic bytes) → `feedback` row; screenshot stored privately at `users/<id>/feedback/<ulid>.jpg`; an email to `SUPPORT_EMAIL` with category, diagnostics and the requestIds (never the screenshot inline); ≤5/hour/user.
7. **Retention purge** `GET /v1/cron/retention-purge` (cron secret; `0 2 * * *`): per 04 §14 — `translations` past each user's retention (default 90 days); `scene_sessions.turns` after 30 days (aggregates kept); `attempts.transcript` nulled after 90 days; `mistakes.detail` nulled after 180 days; `reports.text` nulled 1 year after resolution; `feedback` rows and screenshots after 1 year; export archives (`exports/*`) after 24 h; **anonymous (guest) users inactive for 12 months** deleted through `deleteAccount`.
8. Route `meta` + factories (`test/factories/deck.ts`, `report.ts`) so the authorization matrix covers: pull never returns another user's rows; import requires a valid, unrevoked token; share/revoke/progress require ownership.
**Acceptance (A2)** — `decks.test.ts`, `share.test.ts`, `content.test.ts`, `reports.test.ts`, `feedback.test.ts`, `retention.test.ts`:
- [ ] Share: tampered token → 404 preview / 401 import; revoke → preview 404 and import 401; import twice → one copy; preview reveals no ids or emails; non-owner can't share, revoke or read progress; a denylisted title → `CONTENT_BLOCKED`; progress lists only opted-in recipients.
- [ ] Public share report stored with target `share`; 6th report/hour from one IP → 429.
- [ ] Reports stored for each target type incl. `ai_output_offensive` on a translation and a scene turn; text >500 → `INPUT_TOO_LARGE`.
- [ ] Feedback stored with diagnostics; screenshot >1 MB or non-JPEG → rejected; email sent to the fake sender with the requestIds.
- [ ] Retention purge deletes/nulls exactly the rows past each rule (fake clock), deletes a 13-month-inactive guest completely and keeps a 13-month-inactive linked account; requires the cron secret.

## Run B1 — deploy, smoke, nightly
9. `docs/runbooks/deploy.md`: Vercel **Pro** project for `apps/api` (`sin1`, zero-config Hono entry `src/index.ts`), Neon (Singapore) + Vercel integration (branch per preview; `neon-serverless` driver), Upstash (Singapore), R2 bucket + `cdn.<domain>` (DNS on Cloudflare), Resend domain, Sentry project, env var matrix per environment (names only, from §16.3), separate Google Cloud project for production keys with lowered quotas, how to promote, PITR window.
10. `scripts/smoke-deploy.mjs` (`pnpm smoke:deploy --base <url>`): `/v1/health/ready` 200; create an anonymous session (`ageAttested: true`; the fake Turnstile token works only when the target runs `AI_PROVIDER_MODE=fake`); grant `ai_processing`; translate once; TTS once; prints timings; non-zero exit on failure. It takes an **injectable `fetch`**; the test passes the in-process app's `app.fetch` (no port is opened).
11. `.github/workflows/nightly.yml` (schedule + manual): jobs `smoke-live`, `verify-models` (incl. the 180-day sunset check), `eval`, `audit` (`pnpm audit --prod --audit-level high`); **dev** keys from GitHub secrets; on failure opens (or comments on) an issue `nightly: <job> failed` via `actions/github-script`.
**Acceptance (B1)** — `smoke-deploy.test.mjs`: passes against the in-process app in fake mode; fails clearly when `/health/ready` is 503; `nightly.yml` parses and references only secret **names**.

## Run B2 — eval suites (`packages/ai/evals`)
12. Port the T08 harness pieces through `@repo/ai` ports (fake mode in tests) as `pnpm eval [--suite …] [--full]` (nightly = sample, `--full` on registry/prompt change): **translate** (chrF + different-vendor judge, 30-item sample of the 200 golden items), **enrich** (th-tmr syllables, tone labels vs the calculator, particle/form correctness on `golden/enrich.csv`), **vision** (OCR CER on 20 images), **scenes** (scripted learner turns: goal-detection accuracy, correction precision, target-language drift rate), **stt** (CER on the golden clips + the Say-it matcher's understood/close/not-yet agreement with human labels). Thresholds per suite in `evals/thresholds.json`, sourced from ADRs 0003–0005 (each threshold carries its ADR reference).
**Acceptance (B2)** — `eval.test.ts`: each suite computes its metrics on fixtures in fake mode and fails when below its threshold; `--suite` selects; the summary prints per-suite pass/fail.

## Out of scope
Client sync engine (T28.A), content publishing (T29.C), billing crons (T35.A), admin CLI and report triage (T40).

## Verification commands
```powershell
pnpm --filter @repo/api test -- sync decks share content reports feedback retention
pnpm test:scripts
pnpm --filter @repo/ai test -- evals
pnpm verify:task T24.A1   # / T24.A2 / T24.B1 / T24.B2
```

## Owner inputs needed
Run B1 deploy (O-15, O-25): create the services above under the company, add env vars per environment, add GitHub secrets for nightly dev keys, then Claude runs `pnpm smoke:deploy` against the preview. **Vercel Pro** for the API (D25; the site is already on Pro from T06).

## Pitfalls
- Folding must use the same `@repo/core` version as clients; include `foldVersion` in pull responses so clients can detect drift.
- Guests are real users: sync works for anonymous sessions.
- Keep the Turnstile bypass strictly limited to fake mode and non-production.

## Split plan
- **T24.A1** items 1–2 (lane api). Acceptance: `sync.test.ts`, `sync.property.test.ts`, `sync.identity.test.ts`.
- **T24.A2** items 3–8 (lane api). Acceptance: `decks.test.ts`, `share.test.ts`, `content.test.ts`, `reports.test.ts`, `feedback.test.ts`, `retention.test.ts`.
- **T24.B1** items 9–11 (lane ops). Acceptance: `smoke-deploy.test.mjs`.
- **T24.B2** item 12 (lane ai). Acceptance: `eval.test.ts`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T24.A1"`, `"T24.A2"`, `"T24.B1"` or `"T24.B2"`).
