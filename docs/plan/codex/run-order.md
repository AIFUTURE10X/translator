# Codex run order

The ordered list of the 41 Codex briefs (T01–T41, **69 planned runs** including pre-declared splits), their dependencies, what can run in parallel, and what needs the owner first. Roles: **Owner** (accounts, keys, money, device checks, content review, gate decisions) · **Claude** (orchestrator: writes tests first, pre-installs deps, records fixtures, runs Codex, verifies independently, merges) · **Codex** (implements one brief per run, no network, fakes only).

---

## 1. The per-task loop (every run, no exceptions)

1. **Ready check.** All `depends_on` runs merged; owner inputs present (§5) or the brief's stated fallback applies; `node scripts/check-scope-overlap.mjs <this run> <each run currently in flight>` passes (from T10 on; before T10 compare `scope_paths` by hand).
2. **Prepare.** `codex-task.ps1 -Stage prepare -TaskId Txx …` creates worktree `…\<repo>-wt\Txx` on branch `task/Txx`, copies the orchestrator's **scaffold** (`-Scaffold C:\Projects\sayloop-scaffolds\Txx`: new `package.json`/`tsconfig.json` for packages that don't exist yet, generated files such as the Better Auth schema) and pre-installs the brief's deps (network is used **here**, by Claude — never by Codex). Standalone spike folders use `-WorkDir <folder> -IgnoreWorkspace`. Each brief's "Prepare" section gives its exact command line.
3. **Tests first.** Claude writes the named acceptance tests (plus any **sanctioned** edits to existing tests the brief lists), commits reference copies to `docs/reference/prototype/*.txt` on `main` beforehand when the brief needs them, runs the tests and **confirms they fail for the right reason**, commits `test(Txx): acceptance`. For provider-facing tasks Claude records MSW fixtures from current docs / dev-key calls and pastes verified request shapes into the brief's "Verified shapes" block (on `main`, before prepare).
4. **Seal.** `-Stage seal` records `refs/codex/Txx/base` = the acceptance commit. Everything before it (scaffold, deps, tests, references) is the orchestrator's; `verify:task` diffs against it.
5. **Run.** `-Stage run -TaskId Txx -Spec docs\tasks\<brief file>` — **always launched in the background** (Codex runs take 20–60 min; the orchestrator's shell tools cap at 10 min); poll `<repo>-wt\_out\Txx.log`. The script pins the model and reasoning effort from `codex-defaults.json` (recorded by T01), applies a wall-clock timeout (`-TimeoutMin`, default 75), pipes the brief through a UTF-8 stdin file, and writes the report to `<repo>-wt\_out\Txx.json` (outside the repo).
6. **Verify independently.** The script runs `pnpm verify:task Txx` with `VERIFY_BASE=refs/codex/Txx/base` (or `npm test` in the prototype repo). Claude then reads the diff: scope paths only, acceptance tests and read-only paths byte-identical, no new deps, lockfile unchanged, no secrets, no hard-coded model IDs, no provider text reachable by clients. If T01 found loopback/Chromium blocked, Codex used `--no-e2e` and **Claude runs the Playwright specs outside the sandbox now**. **Codex's self-report is never proof.**
   - **Prototype repo (T02–T05, T41):** there is no `verify-task`; the gate is local `npm test` plus `git diff --name-only refs/codex/Txx/base` checked against `scope_paths` by Claude. There is no CI until T05 merges; after that, CI on the PR must also be green.
7. **Merge.** Push, PR, CI green on Linux (the arbiter), squash-merge, append to `docs/progress.md`. If two parallel runs both changed `pnpm-lock.yaml` (both had pre-installed deps), rebase the second, take `main`'s lockfile and re-run `pnpm install` to regenerate it before merging.
8. **Failure policy.** Retry **once**: `-Stage reset` (hard reset to the base ref, clean untracked files, keep `node_modules`), append the failure log to the brief's "Retry notes" (on the task branch copy), `-Stage run` again. A second failure → split the run (write `docs/tasks/Txx.A.md`, `Txx.B.md` … with the same brief text and narrowed `scope_paths`/`acceptance_tests`; each is its own run) or hand it to the owner/Claude.
   - **Pre-declared splits:** briefs sized "M+split" are **always** run as their listed runs (`Txx.A`, `Txx.B`, `Txx.B1` …). Claude creates the per-run brief files `docs/tasks/Txx.A.md` (etc.) from the brief's "Split plan" before step 2; `verify:task Txx.A` resolves `docs/tasks/Txx.A.md`.
9. **Parallelism.** ≤3 concurrent runs whose `scope_paths` don't overlap (step 1). Shared hot files are generated, not edited (route index, i18n index, test factories, e2e seeds, tab badges — `AGENTS.md` §3), so feature runs in the same app or API package can run side by side.

**One-time setup before T01:** Codex CLI 0.156.1 logged in; Git ≥2.40 with `core.longpaths=true`; Node 24 (≥24.3) + corepack; pnpm pinned; `codex-task.ps1`, `task-result.schema.json`, `AGENTS.md` and `AGENTS.prototype.md` copied from this plan's `codex/` folder.
**Before T02:** create `p0/base` (O-04) and commit `codex/AGENTS.prototype.md` there as `AGENTS.md`.
**Before T06/T10:** commit the plan copy **directly to `main`** of the new repo, so it never shows up in a task diff: `01–06*.md` → `docs/plan/`, `codex/AGENTS.md` → `AGENTS.md`, `codex/tasks/*` → `docs/tasks/` (**long file names kept**, e.g. `docs/tasks/T12-core-srs-deck.md`; `verify:task T12` resolves them), schema → `docs/codex/task-result.schema.json`, script → `scripts/codex-task.ps1`, T01 results → `docs/codex/sandbox.md`, the offline Expo docs/skills snapshot → `docs/vendor/expo/`. Brief updates (pasted "Verified shapes", per-run split files) are also committed to `main` before the run's prepare stage.

---

## 2. Ordered run list

Size: S ≤300 changed lines / 1 package · M ≤800 lines / ≤2 packages. Every run below is ≤M.

| # | Run | Milestone | Repo | Lane | Depends on | Owner input before start |
|---|---|---|---|---|---|---|
| 1 | **T01** codex-shakedown | P0 | throwaway | — | — | Codex CLI logged in |
| 2 | **T02** p0-api-guard | P0 | prototype | proto-api | T01 | O-04 (`p0/base` + AGENTS.md) |
| 3 | **T05** p0-headers-ci | P0 | prototype | proto-config | T01 | LICENSE holder name (placeholder ok) |
| 4 | **T03** p0-models-structured-output | P0 | prototype | proto-api | T02 | O-04 live check result; Claude pastes verified shapes |
| 5 | **T04** p0-client-hardening | P0 | prototype | proto-client | T02, T03 | — |
| — | **O-07 deploy P0 + smoke**, **O-08 freeze** | P0 | — | — | T02–T05 | O-05 env |
| 6 | **T06** waitlist-page | M10/B1 | new | site | T01 | O-16 repo; O-35 Vercel Pro for deploy |
| 7 | **T07.A** spike audio (pure + fake server) | M1 | new `spikes/` | spike-audio | T01 | — |
| 8 | **T08.A** spike evals (metrics, benches) | M1 | new `spikes/` | spike-evals | T01 | — |
| 9 | **T08.B** spike evals (blind TTS, tone check, adapters) | M1 | new `spikes/` | spike-evals | T08.A | Claude pastes verified shapes (or stubs) |
| 10 | **T09.A** spike auth server | M1 | new `spikes/` | spike-auth | T01 | — |
| 11 | **T07.B** spike audio app | M1 | new `spikes/` | spike-audio | T07.A | Claude creates the Expo project + pastes recorder API |
| 12 | **T10** monorepo-scaffold | M2 | new | infra | T01 (T06) | D43 decided by Claude (ADR 0008) |
| 13 | **T09.B** spike auth app | M1 | new `spikes/` | spike-auth | T09.A, T07.B | O-23, O-24 for the device run |
| 14 | **T11.A** core registry | M2 | new | core | T10 | — |
| 15 | **T13** audio-player | M2 | new | audio | T10 | — |
| 16 | **T11.B** core contracts | M2 | new | core | T11.A | — |
| 17 | **T14** audio-controller | M2 | new | audio | T13 | — |
| 18 | **T15.C** i18n | M2 | new | i18n | T10, T11.A | — |
| — | **G0 gate** (DC0; ADRs 0001–0008) | M1 | — | — | T07–T09 | Owner accepts ADRs |
| 19 | **T12** core-srs-deck | M2 | new | core | T11.B | — |
| 20 | **T15.A** ui tokens/feel | M2 | new | ui | T10, T11.A | — |
| 21 | **T17.B** db schema | M3 | new | db | T11.B | — |
| 22 | **T17.A** api scaffold | M3 | new | api | T11.B | — |
| 23 | **T15.B** ui glyphs/primitives | M2 | new | ui | T15.A | — |
| 24 | **T20.A** ai ports/registry | M3 | new | ai | T11.B | ADR 0003/0004 values (else seeded `verified:false`) |
| 25 | **T16.A** app shell | M2 | new | app | T11.B, T15.B, T15.C | — |
| 26 | **T18.A** auth + merge | M3 | new | api | T17.A, T17.B, T09.A | ADR 0006 |
| 27 | **T20.B** ai middleware/fakes | M3 | new | ai | T20.A | — |
| 28 | **T16.B** LocalStore | M2 | new | app | T16.A | — |
| 29 | **T18.B** accounts/deletion/authz | M3 | new | api | T18.A | — |
| 30 | **T21.A** Gemini adapters | M3 | new | ai | T20.B | Claude records fixtures (owner dev keys) |
| 31 | **T19.A** quotas + pipeline | M3 | new | api | T18.B | — |
| 32 | **T21.B** fallback adapters + scripts | M3 | new | ai | T21.A | ADR 0003/0004 vendor choices; fixtures |
| 33 | **T29.A** content: calculator, import, lint | M5 | new | content+core | T11.B | Golden list (reviewed or provisional) |
| 34 | **T19.B** spend guard + ledger | M3 | new | api | T19.A | — |
| 35 | **T30.A** exercises/matcher | M6 | new | core | T12 | — |
| 36 | **T24.B2** eval suites | M3 | new | ai | T21.B | ADR thresholds |
| 37 | **T22** storage + TTS cache | M3 | new | api+storage | T19.B, T21.B | Claude picks + pastes the encoder |
| 38 | **T30.B** composer/rhythm/reminders | M6 | new | core | T30.A | — |
| 39 | **T29.B** content: generate/check/review | M5 | new | content | T29.A, T21.B | Reviewers (O-18) for real rounds |
| 40 | **T23** translate endpoints | M3 | new | api | T19.B, T21.B, T29.A | — |
| 41 | **T29.C** content: audio/review/publish | M5 | new | content | T29.B, T22 | Real keys on owner machine for real runs |
| 42 | **T38.A** landing | M10 | new | site | T06, T10, T11.B | — |
| 43 | **T25** app client + audio + e2e server | M4 | new | app (+api e2e files) | T14, T16.B, T17.A, T18.B, T22 | — |
| 44 | **T24.A1** sync + identity | M3 | new | api | T12, T17.B, T18.B | — |
| 45 | **T26** translate-screen | M4 | new | app | T25, T23 | — |
| 46 | **T24.A2** sharing/reports/feedback/retention | M3 | new | api | T24.A1 | — |
| 47 | **T24.B1** deploy/smoke/nightly | M3 | new | ops | T22, T23, T21.B | O-15, O-25 for the live deploy |
| 48 | **T27** voice-photo-input | M4 | new | app | T26 (+ADR 0002) | Claude pastes the recorder API; WAV fixture |
| 49 | **T28.A** sync engine + offline | M4 | new | app | T26, T16.B, T24.A2 | — |
| 50 | **T35.A** billing server | M8 | new | api | T09.B, T19.B, T18.B | Fixtures (device or docs); D11 engine shapes |
| 51 | **T28.B** history + Catch | M4 | new | app | T28.A, T23 | — |
| 52 | **T33** say-it | M7 | new | api+app | T27, T21.B, T30.B, T18.A | — |
| 53 | **T40** admin/ops | M8 | new | api+ops | T24.A2, T35.A, T18.B, T29.C | O-29 support mailbox |
| — | **DC1** + web alpha | M4 | — | — | T25–T28.B | Owner device checklist |
| 54 | **T31.A** learn session | M6 | new | app | T30.B, T28.B, T25, T29.C | — |
| 55 | **T34.A** scenes server + content | M7 | new | api+content | T21.B, T22, T19.B, T33, T29.A | Native review of scene scripts (O-26) |
| 56 | **T35.B** billing client | M8 | new | app | T35.A, T16.B, T25 | Store products/offerings (else fakes) |
| 57 | **T31.B1** pack upgrade + prototype import | M6 | new | app+core | T31.A | — |
| 58 | **T34.B** scenes UI | M7 | new | app | T34.A, T31.A, T27, T28.B | — |
| 59 | **T36.A** onboarding | M8 | new | app | T18.B, T26, T33, T35.B | — |
| 60 | **T31.B2** packs + offline downloads | M6 | new | app | T31.B1 | — |
| 61 | **T36.B1** account/privacy/help | M8 | new | app | T36.A, T24.A2 | — |
| 62 | **T41** prototype-sunset | M8 | prototype | proto-client | T04, T31.B1 | New app URL |
| 63 | **T31.B3** decks, card actions, share | M6 | new | app | T31.B2, T24.A2 | — |
| 64 | **T32** tone-duel | M6 | new | core+app | T31.B2 | — |
| 65 | **T36.B2** analytics/Sentry/legal | M8 | new | app (+api reporter) | T36.B1 | Legal facts (O-19) |
| — | **DC2** | M7 | — | — | T31–T34 | Owner device checklist |
| 66 | **T39** web PWA shell + beta gate | M8 | new | app | T31.B2, T25, T40 | Brand-kit icons (O-33; placeholders ok) |
| 67 | **T37.B** ops, reports, store assets | M9 | new | ops | T40, T36.B2 | Exports for first reports |
| 68 | **T38.B** SEO, deep links, share + delete pages | M10 | new | site (+app deep-link) | T38.A, T29.C, T24.A2, T18.B | App ids (O-37; placeholders ok) |
| — | **DC3 → web paid beta opens**; deploy T41 | M8 | — | — | T35, T36, T39, T40 | Owner opens beta (invites, O-39) |
| 69 | **T37.A** Maestro, full e2e/a11y, budgets | M9 | new | e2e+ops | all MVP runs | EAS Starter (Maestro) |
| — | **G1 → DC4 → store submission → public launch** | M9 | — | — | T37, T38 | Owner submits |

---

## 3. Lanes (for readability; the real rule is non-overlapping `scope_paths`)

| Lane | Paths | Runs |
|---|---|---|
| proto-api / proto-client / proto-config | prototype `lib/`, `api/`, `server.cjs`, test harness · `public/` · `vercel.json`, `.github/`, root config | T02, T03 · T04, T41 · T05 |
| spike-audio / spike-auth / spike-evals | `spikes/audio-spike` · `spikes/auth-billing` · `spikes/evals` | T07.A/B · T09.A/B · T08.A/B |
| infra | root config, `.github/`, `scripts/`, `docs/` skeleton | T10 |
| core | `packages/core` | T11.A/B, T12, T30.A/B (+ T29.A tone files, T31.B1 import/packs, T32 tone-duel) |
| audio | `packages/audio` | T13, T14 |
| ui · i18n | `packages/ui` · `packages/i18n` (namespace files are per feature) | T15.A/B · T15.C |
| db · api | `packages/db` · `apps/api` (route files and factories per feature) | T17.B · T17.A, T18.A/B, T19.A/B, T22, T23, T24.A1/A2, T33, T34.A, T35.A, T40 |
| ai · storage | `packages/ai` · `packages/storage` | T20.A/B, T21.A/B, T24.B2 · T22 |
| content | `packages/content` | T29.A/B/C, T34.A (scenes) |
| app | `apps/app` (feature folders) | T16.A/B, T25–T28, T31.A/B1/B2/B3, T32–T36, T39 |
| site | `apps/site` | T06, T38.A/B |
| ops / e2e+ops | `scripts/`, `.github/workflows/`, `docs/runbooks/`, `load/`, `store/`, `ops/` · `apps/app/e2e`, `.maestro` | T24.B1, T37.B · T37.A |

---

## 4. Dependency graph

```
T01 ─┬─► T02 ─► T03 ─► T04 ─────────────────────────────────────────────► T41
     ├─► T05                      (T02–T05 merged ─► O-07 deploy P0)
     ├─► T06 ──────────────────────────────────────────────────────────► T38.A ─► T38.B
     ├─► T07.A ─► T07.B ─┐
     ├─► T08.A ─► T08.B ─┼─(ADRs 0001–0008 at G0)
     ├─► T09.A ─► T09.B ─┘──────────────────────────────────────► T35.A ─► T35.B
     └─► T10 ─┬─► T11.A ─► T11.B ─┬─► T12 ─┬─► T30.A ─► T30.B ─► T31.A ─► T31.B1 ─► T31.B2 ─┬─► T31.B3
              │                   │        └─► T24.A1 ─► T24.A2 ─┬─► T28.A ─► T28.B ─┘        ├─► T32
              │                   ├─► T17.A ┐                    └─► T40 ─► T39 ◄────────────┘
              │                   ├─► T17.B ┴─► T18.A ─► T18.B ─► T19.A ─► T19.B ─┬─► T22 ─┬─► T25
              │                   ├─► T20.A ─► T20.B ─► T21.A ─► T21.B ─┬─────────┘        │
              │                   │                                     ├─► T23 ─► T26 ─► T27 ─► T33 ─► T34.A ─► T34.B
              │                   │                                     └─► T24.B1, T24.B2
              │                   └─► T29.A ─► T29.B ─► T29.C (also needs T22)
              ├─► T13 ─► T14 ─► T25
              └─► T15.A ─► T15.B ─┐
                  T15.C ──────────┴─► T16.A ─► T16.B ─► T25
T33 + T35.B ─► T36.A ─► T36.B1 ─► T36.B2 ;  all MVP ─► T37.A ;  T40 + T36.B2 ─► T37.B
T35 + T36 + T39 + T40 ─► DC3 ─► web paid beta ─► G1 ─► DC4 ─► store launch ;  T38 live with the store launch
```

### 4.1 Waves (≤3 concurrent runs, non-overlapping scopes)

| Wave | Runs | Gate/owner checkpoint after the wave |
|---|---|---|
| 0 | T01 | Sandbox decision table applied; `codex-defaults.json` written |
| 1 | T02 · T05 · T06 | — |
| 2 | T03 · T07.A · T08.A | — |
| 3 | T04 · T08.B · T09.A | **O-07 deploy P0**; O-08 freeze |
| 4 | T07.B · T10 | O-16 branch protection |
| 5 | T09.B · T11.A · T13 | DC0 device runs (audio, auth, billing) |
| 6 | T11.B · T14 · T15.C | **G0** (DC0 + ADRs 0001–0008) |
| 7 | T12 · T15.A · T17.B | — |
| 8 | T17.A · T15.B · T20.A | — |
| 9 | T16.A · T18.A · T20.B | — |
| 10 | T16.B · T18.B · T21.A | — |
| 11 | T19.A · T21.B · T29.A | — |
| 12 | T19.B · T30.A · T24.B2 | — |
| 13 | T22 · T30.B · T29.B | — |
| 14 | T23 · T29.C · T38.A | owner: Vercel Pro + services for the API (O-15) |
| 15 | T25 · T24.A1 | — |
| 16 | T26 · T24.A2 · T24.B1 | first staging deploy + `smoke:deploy` |
| 17 | T27 · T28.A · T35.A | — |
| 18 | T28.B · T33 · T40 | **DC1** + web alpha (5–10 friendly users) |
| 19 | T31.A · T34.A · T35.B | — |
| 20 | T31.B1 · T34.B · T36.A | — |
| 21 | T31.B2 · T36.B1 · T41 | — |
| 22 | T31.B3 · T32 · T36.B2 | **DC2** |
| 23 | T39 · T37.B · T38.B | **DC3 → web paid beta opens**; deploy T41 (sunset banner) |
| 24 | T37.A | **G1** (after 4–6 beta weeks) **→ DC4 → store submission** |

Waves are a guide; start any run as soon as its dependencies are merged and the overlap check passes.

---

## 5. Owner inputs by task (with the fallback when absent)

| Task | Needs from owner | If absent |
|---|---|---|
| T01 | Codex CLI logged in | — (blocking) |
| T02 | `p0/base` (O-04). Deploy later needs O-05 env; local dev needs O-09 | Tests use a fake limiter and a test cookie secret |
| T03 | O-04 live check; Claude pastes verified request shapes | **Report `blocked`** (placeholder block) — no guessed shapes |
| T05 | Copyright holder name | "the project owner" placeholder |
| T06 | New repo (O-16); Vercel Pro (O-35), Turnstile/Resend/PostHog keys for deploy | Fakes in tests; adapters marked partial if shapes absent; deploy waits |
| T07 | EAS account, devices, Apple account (or Android first), prototype access code | Local fake NDJSON server; web + Android first |
| T08 | Dev keys + 3 native raters + clips for the real runs | Harness built on fakes; real adapters as typed stubs completed by Claude |
| T09 | RevenueCat project, sandbox products, D11 web engine test mode, Apple Services ID, Google OAuth client | PGlite link/merge tests; purchases wait for the device run |
| T10 | Branch protection after merge | — |
| T20 | ADR 0003/0004 verified IDs + prices | Registry seeded from the plan, marked `verified:false`; nightly verify flags them |
| T21 | Dev keys so Claude can record fixtures; ADR vendor choices | **Report `blocked`** for a missing fixture or vendor placeholder (no "documented example" fallback) |
| T22 | — (Claude picks the encoder) | **Report `blocked`** if the encoder block is a placeholder |
| T24.B1 | Vercel Pro, Neon, Upstash, R2 + CDN, Sentry, Resend, GitHub secrets | Docs + `smoke:deploy` tested in-process |
| T27 | — (Claude pastes the ADR 0002 recorder API) | Native recorder stub, reported partial for that item |
| T29 | Reviewers (O-18); reviewed tone list; real keys on the owner's machine; audio reviewer hours | Provisional tone list (`provisional: true`); fixture packs; nothing published as verified |
| T33 | — (thresholds from T08 golden clips) | Default thresholds in config, recalibrated later |
| T34 | Native review of scene scripts | Scenes `ai_checked`, hidden behind `scenes_unreviewed` until reviewed |
| T35 | Store products + test-arm products, offerings, D11 engine, O-27 grace/SBP | Fixtures from RevenueCat's documented samples (`_source: docs`), replaced after DC0; sandbox/test mode only |
| T36 | Legal facts, counsel review (O-19), support mailbox (O-29) | Documents keep `REVIEW` markers; the beta does not open |
| T37 | EAS Starter, store accounts, demo account, exports (O-30, O-34), uptime monitor (O-36) | Everything prepared on fixtures; device/cloud parts at DC4 |
| T38 | DNS, Search Console, app ids (O-37) | Env placeholders; deep-link files generated but not deployed |
| T39 | Brand-kit icons (O-33) | Placeholder PNGs |
| T40 | Support mailbox (O-29), `ADMIN_ACTOR` | CLI tested on PGlite; digest to a fake sender |
| T41 | New app URL; redirect date (O-38) | **Report `blocked`** until the URL exists |

---

## 6. Gates inside the order

- **After wave 3:** P0 deployed (O-07), prototype frozen (O-08).
- **G0** (after T07–T09 + DC0): ADRs 0001–0008 accepted (0007 TTS output rights may stay "pending counsel" without blocking G0); registry seeds verified; fallback chosen if needed. T16/T25/T27 read ADR 0002; T20/T21 read ADRs 0003–0004; T18/T35 read ADR 0006; T10/T16 read ADR 0008.
- **DC1** after T25–T28 → web alpha to 5–10 friendly users.
- **DC2** after T31–T34.
- **DC3** after T35, T36, T39, T40 → **web paid beta opens** (invite-gated); the prototype's sunset release (T41) is deployed the same day.
- **G1** after 4–6 beta weeks → **DC4** → store submission → public launch **at least 4–6 weeks after the beta opened**.
