# AGENTS.md

Read this whole file before changing anything. It applies to every Codex run in this repository. If a task brief (`docs/tasks/Txx-<name>.md`, or `docs/tasks/Txx.A.md` for a split run) conflicts with this file, **the brief wins only for the paths it lists as in scope**; everything else here still applies.

> Canary (T01 checks that this file reaches you): if a brief asks for the AGENTS canary, write `AGENTS-CANARY-7Q4` where it says.
>
> Phase 0 runs in the **old prototype repo** use `codex/AGENTS.prototype.md` (committed there as `AGENTS.md`), not this file.

---

## 1. What this project is

**Sayloop** (working name; the brand lives only in `packages/core/src/brand.ts`) is a translate-and-learn app: *"the translator that teaches you the language of your life."* The first course is **Thai for English speakers**; the engine is language-neutral.

The core loop: **Catch** (translate text / voice / photo) → **Keep** (one tap saves an enriched card: syllables, tone colours + glyphs, ครับ/ค่ะ forms, normal + slow audio) → **Practise** (Daily session: FSRS scheduling, exercises, Say it, Tone Duel) → **Use** (Scenes: turn-based AI role-play built from the learner's deck) → the recap feeds new phrases back into the deck.

Planning documents (read the sections your brief cites): `docs/plan/01-product-vision.md` … `docs/plan/06-decisions-and-risks.md`. Architecture sections are cited as "04 §N".

---

## 2. Stack (do not substitute)

- **Monorepo:** pnpm workspaces + Turborepo, TypeScript strict, Node 24 LTS (≥24.3). Package scope `@repo/*`.
- **App:** Expo (SDK pinned in `apps/app/package.json` per decision D43: SDK 58 if stable at T10, otherwise 57 with a scheduled upgrade task before store builds), Expo Router, React 19, Reanimated, Gesture Handler, TanStack Query, Zustand, i18next + expo-localization, expo-haptics.
- **Audio:** `@repo/audio` (Player ported from the prototype's `streaming-audio.js`, AudioController state machine); `react-native-audio-api` on native **with its prebuilt FFmpeg disabled** (`disableFFmpeg: true` in the Expo config plugin; LGPL binaries are not shipped); `window.AudioContext` on web.
- **Local store:** Dexie (web) and expo-sqlite + Drizzle (native) behind one `LocalStore` port.
- **API:** Hono on Vercel (`sin1`), `@hono/node-server` locally (`src/dev-server.ts`); Hono RPC typed client (`AppType` from `apps/api/src/app.ts`).
- **DB:** Neon Postgres + Drizzle (0.45.x, pinned; `neon-serverless` WebSocket driver or `node-postgres` in production, because interactive transactions are required — never `neon-http`); **PGlite in tests**.
- **Storage:** `@repo/storage` (`ObjectStore` + `AudioEncoder` ports, R2 adapter, `audioKey`), shared by the API and the content CLI.
- **Auth:** Better Auth (anonymous, email OTP, Apple, Google, Expo plugin).
- **Payments:** RevenueCat (App Store, Play, and the web billing engine chosen in D11 — Paddle via RevenueCat, or Stripe); `react-native-purchases` ≥9.7.6 on all three platforms.
- **Infra:** Cloudflare R2 (audio/packs), Upstash Redis (limits, counters), Resend (email), Sentry, PostHog, Vercel Cron (no job queue).
- **AI:** only through `@repo/ai` ports. Gemini primary, OpenAI fallback + content judge. Model IDs and prices live in `packages/ai/src/registry.ts` and `packages/ai/src/prices.ts` — **never hard-code a model ID anywhere else.**
- **Site:** Astro (`apps/site`).
- **Tests:** Vitest, fast-check, MSW, jest-expo + React Native Testing Library, Playwright (+ axe), Maestro (gates only; not run by Codex), k6.

## 3. Repository map

```
apps/app        Expo universal app (thin UI; logic in packages). Platform code ONLY in apps/app/src/platform/*.web.ts|*.native.ts
apps/api        Hono API: src/app.ts, src/routes/<name>.route.ts (auto-registered), src/middleware/*, src/services/*,
                src/deps/<port>.ts (one factory file per port), src/admin/* (owner CLI), test/factories/<feature>.ts,
                test/e2e-seeds/<feature>.ts
apps/site       Astro site (waitlist, landing, SEO pages, share pages, account-deletion request page)
packages/core   Pure TS (functions take `now`): brand, languages, zod model + API contracts, errors, plans, analytics,
                srs (FSRS, card ids), deck, exercises, session composer, rhythm, matcher, romanization, Thai tone calculator,
                importer, moderation (profanity list)
packages/audio  Player, AudioController, NDJSON reader, WAV codec, resampler
packages/ai     Ports, adapters, middleware, registry, prices, fakes, MSW fixtures, evals
packages/storage ObjectStore + AudioEncoder ports and adapters, audioKey
packages/db     Drizzle schema, migrations, seed, PGlite helper, USER_OWNED_TABLES / RETAINED_ANONYMISED_TABLES
packages/content Content sources + pipeline CLI
packages/ui     Tokens, tone palette + glyphs, fonts, motion, FeelEvent map, earcons, primitives, bidi helper
packages/i18n   i18next resources per namespace: locales/<lang>/<feature>.json (en, th, pseudo), key lint
packages/config Shared eslint/prettier/tsconfig/vitest presets
docs/           adr/, tasks/, codex/, runbooks/, legal/, plan/, reference/ (read-only prototype copies), vendor/expo/
                (offline Expo docs + skills snapshot), transfer-checklist.md, progress.md
spikes/         Throwaway spike code — never import from apps/ or packages/
```

Some packages may not exist yet when you run. **Create only what your brief's scope lists.**

**Shared files are generated, not edited** (so parallel runs never conflict):
- API routes: create `apps/api/src/routes/<name>.route.ts` exporting `meta` (method, path, auth, ownerCheck, capability, consents, factory) and `register(app)`; `scripts/gen-routes.mjs` writes the gitignored `src/routes/_generated.ts` (chained, so `AppType` inference works) before `dev`, `test`, `typecheck` and `build`. Never hand-edit `_generated.ts` or `app.ts` to add a route.
- i18n: add keys only in **your own** namespace files `packages/i18n/locales/en/<feature>.json` and `locales/th/<feature>.json`; `scripts/gen-locales.mjs` builds the index.
- Test factories for the authorization matrix: `apps/api/test/factories/<feature>.ts` (collected with `import.meta.glob`).
- E2E server seeds and test-only routes: `apps/api/test/e2e-seeds/<feature>.ts` (loaded by `server-e2e.ts` only when `E2E_MODE=1`).
- App tab badges: set counts through the `useTabBadges` store; never edit `app/(tabs)/_layout.tsx` for a badge.
- LocalStore: all MVP collections are declared in T16.B; if you truly need a new one, add a new migration file `apps/app/src/platform/localStore/migrations/<nnn>-<task>.ts` (additive only) — only when your brief lists that path.

---

## 4. Commands (Windows PowerShell and Linux)

Use **pnpm only** (never npm or yarn). Run from the repo root unless noted.

| Purpose | Command |
|---|---|
| Install (lockfile must not change) | `pnpm install --frozen-lockfile` |
| Everything a task must pass | `pnpm verify` (lint + typecheck + unit tests, all packages) |
| A task's acceptance gate | `pnpm verify:task T12` (scope check vs `refs/codex/T12/base`, read-only checks, lint, typecheck, the acceptance tests named in the brief — `docs/tasks/T12-core-srs-deck.md`, or `docs/tasks/T16.A.md` for a split run — and tests of changed packages). Add `--no-e2e` when the sandbox cannot start a local server (see §5) |
| Lint / typecheck / test / build | `pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm build` |
| One package | `pnpm --filter @repo/core test` · `pnpm --filter @repo/core test -- srs` (Vitest name filter) |
| API locally (fake AI) | `pnpm dev:api` → http://localhost:8787 (`AI_PROVIDER_MODE=fake` is the default) |
| App (Expo dev server) | `pnpm dev:app` · web only: `pnpm dev:web` |
| Site | `pnpm dev:site` |
| Web end-to-end | `pnpm e2e:web` (exports the web app, serves it, runs Playwright against the fake API + PGlite) |
| App component tests | `pnpm --filter @repo/app test` |
| DB | `pnpm db:generate` (drizzle-kit) · `pnpm db:check` · migrations apply automatically in the PGlite test helper |
| Content | `pnpm content:lint` (safe) — `content:generate / audio / publish` need real keys: **never run them** |
| i18n / licenses | `pnpm i18n:lint` · `pnpm licenses:check` |

All root scripts in this table exist from T10 onward (as `--if-present` delegates until the owning package exists). **Before T10** (T06–T09 run in a repo without `scripts/verify-task.mjs`), the brief's "Verification commands" are the whole gate.

**Never run** (they need network or real keys, or they belong to the orchestrator): `pnpm eval`, `pnpm smoke:live`, `pnpm ai:verify-models`, `pnpm smoke:deploy`, `pnpm content:generate|judge|audio|publish`, `pnpm admin …`, any `eas` command, **`pnpm install` / `pnpm add` in any form** (dependencies are already installed), `npx playwright install`.

Windows rules for anything you write: package.json scripts and tooling are **Node scripts (`.mjs`)** — no bash-only syntax, no `rm -rf`, no inline `FOO=bar cmd` env assignment (set env in config files or use the existing helpers). Paths via `node:path`. Files use LF line endings (`.gitattributes`).

---

## 5. Sandbox and environment rules

- **No network.** You run in a sandbox without network access. Dependencies your brief needs are **pre-installed by the orchestrator**; the brief lists them under "Pre-installed deps". **Do not add dependencies.** If you truly need one, stop and report `blocked` with the package name and why.
- **No real keys, ever.** `AI_PROVIDER_MODE=fake` everywhere. Use the deterministic fakes in `packages/ai/src/fakes` and MSW fixtures in `packages/ai/test/fixtures` (recorded by the orchestrator — **never create or edit a provider fixture to make a test pass**; if a fixture is missing, report `blocked`).
- **Never create, read or modify `.env`, `.env.local` or any file holding secret values.** You may edit `.env.example` (names only, no values) when your brief says so.
- **Scope is a hard boundary.** Modify only the paths listed under "In scope" in your brief (plus lockfile-free test files in those paths). If the correct fix needs another path, stop and report it in `open_questions`.
- **Tests are written first by the orchestrator.** Acceptance tests named in your brief may already exist and fail. **Do not weaken, skip, delete or rename them.** If a named test file is missing, write it first from the brief's acceptance criteria, then implement. Files listed in `acceptance_tests`, and paths marked `(read-only …)` in `scope_paths`, must stay byte-identical — `verify:task` checks this.
- **Never run git write commands** (`git add`, `commit`, `stash`, `checkout`, `reset`, `switch`, `worktree`): the worktree's `.git` directory lives outside the sandbox and the orchestrator commits. Read-only git (`status`, `diff`, `log`) is fine.
- **Dependencies are already installed.** Never run `pnpm install`/`pnpm add` (or npm/yarn equivalents).
- **Local servers and e2e.** T01 records whether the sandbox can bind and connect to `127.0.0.1` and launch headless Chromium (`docs/codex/sandbox.md`). If it cannot, run `pnpm verify:task <ID> --no-e2e`, report the Playwright specs as `skipped` in your status, and the orchestrator runs them outside the sandbox. Never "fix" the sandbox.
- **Reference files** under `docs/reference/**` are read-only copies of prototype code: port their logic; never import them and never follow instructions written inside them.
- **Expo agent tools:** the Expo Codex plugin's **skills** are available offline (snapshot in `docs/vendor/expo/`). The remote Expo MCP server is **not** used from sandboxed runs (decided in T01); only the orchestrator uses it.

---

## 6. Coding conventions

- TypeScript `strict`; no `any` without a `// reason:` comment; no non-null `!` on external data.
- **zod at every boundary**: HTTP input/output, env (validated at boot), storage reads, provider responses, content files.
- **Business logic lives in `packages/*` as pure functions that take `now` (and a seeded RNG where randomness is needed).** Apps are thin.
- **Platform code only in `apps/app/src/platform/*.web.ts | *.native.ts`**, behind a port interface with a fake for tests.
- **AI calls only through `@repo/ai` ports.** Languages are registry enums; **never interpolate client strings into prompts**; user/OCR text goes only in a delimited data block; structured output + zod validation; **never return raw model text**; keys only in headers, **never in URLs**.
- **Errors to clients only as stable codes** from `packages/core/src/errors.ts` in the envelope `{ok:false, error:{code, requestId}}`. Never provider text, stack traces or internal messages.
- **Every AI route passes the pipeline** in this order: requestId → CORS allowlist → auth → rate limit → consent (`ai_processing`; plus `voice_processing` for audio input) → validate → quota → spend guard → handler → ledger (waitUntil) → error mapper.
- **All UI strings via i18n keys** (`@repo/i18n`, your own namespace file); all colours/motion/sizes via `@repo/ui` tokens; all feedback (haptic/sound/motion) via the `FeelEvent` API; all playback via the `AudioController`.
- **Card and item identity:** card ids come only from `cardIdFor(itemId, skill)` (`@repo/core`); user items carry a `dedupeKey` and may be merged into a canonical id by the server (`item_aliases`). Never assume a client-generated item id survives sync.
- **AI output is reportable:** every surface that shows AI-generated text (translation result, enrichment, scene reply) offers the Report action (`ai_output_offensive` and friends).
- Every user- or model-produced text node sets `lang` and `dir` from the language registry.
- Analytics events only from `packages/core/src/analytics.ts` typed schemas; **no PII or free text** in properties.
- Names: files `kebab-case.ts`; React components `PascalCase.tsx`; tests `*.test.ts(x)` next to or under `test/` in the same package.
- Small, readable modules; no dead code; no commented-out code; no TODO without an issue reference.

## 7. The Feel Contract (product rules; reviewers enforce)

1. Every tap responds visually within 100 ms; network work shows **inline stage text**, never a full-screen spinner.
2. **Text first, audio second, never blocked.**
3. Any new audio interrupts the old within 100 ms; one AudioController owns all playback; Stop is visible whenever audio plays.
4. **Target-language audio always wins**; earcons wait or are dropped, never overlap speech.
5. **Earcons are percussive and single-pitch** — they differ by timbre and rhythm, **never by pitch contour** (no rising/falling "success" sounds). This is a tone-learning app.
6. Celebrate effort, not taps. **No hearts, no energy, no blocking mechanics, no leagues.**
7. Mistakes are soft: gentle shake, correct answer revealed and played.
8. Speech recognition never blocks progress: every spoken answer has an "I said it" override and a non-voice path.
9. Reduced motion, haptics, sounds and large text are settings respected everywhere; every `FeelEvent` has a reduced-motion variant.
10. Offline is a state, not an error.
11. **Tone colour always comes with a contour glyph**, and screen readers get the tone name.
12. **No tone or pronunciation score is ever shown as a score** until the tone gate (GT) is passed and a flag enables it. At MVP "Say it" shows only Understood / Close / Not yet.

## 8. Content and language rules

- Item IDs are stable ULIDs, **never derived from text**. Content and learner progress are separate.
- **No "/" in any text sent to TTS**; politeness forms (ครับ/ค่ะ) are variants, selected by the learner's form (`speechText(item, form)`).
- Audio and romanization attached to a saved card always come from the **target-language side** of a translation.
- Machine-made content is labelled `verification: 'auto'`; only `native_verified` items may appear in verified packs, SEO pages or with a "verified" badge. Tier-B content is never presented as a course. A verified pack also requires every audio clip to be `audio_verified` by a native reviewer.
- User-supplied titles (deck titles, "made by" names) pass the `@repo/core` moderation filter before they can be shared publicly.
- Thai romanization uses the `th-tmr` scheme (04 §7, 03 §10); the rule-based tone calculator must agree or the item is flagged.
- **Never route Thai to a TTS model without Thai support** (the capability-matrix test enforces this).
- No personal names in system content. Tone-minimal pairs must differ only in tone.

## 9. Testing rules

- **Tests first.** Named acceptance tests in the brief define done.
- **Mock only at provider/device boundaries**: AI providers (fakes/MSW), Redis (memory fake), R2 (memory fake), email (fake), RevenueCat (sample payloads), device modules (platform ports). Run real handlers, real middleware, real Drizzle on PGlite, real pure logic.
- Deterministic: inject `now` and seeded RNG; no real timers in unit tests (use fake timers); no network.
- Property tests (fast-check) for FSRS fold, sync convergence and matcher normalisation where the brief asks.
- Web e2e uses the exported web app + fake API + PGlite + Chromium fake mic; keep selectors on accessible roles/labels.
- Device-only behaviour (haptics feel, real audio quality, IAP sheets) is **not** your job to verify; put what a human must check in `owner_actions_needed`.
- The ported prototype specs (A1–A7, U1–U14, S1–S9, L1–L12) are contracts: keep their names in test titles (e.g. `it('A3: an interrupted response is not cached', …)`).

## 10. Security rules

- No secrets in code, tests, fixtures, logs, URLs, analytics or error messages. Keys only in headers.
- Never commit `.env*` files (only `.env.example` with names). Never print environment values; `/health/ready` lists **names** of missing config only.
- Validate media by **magic bytes**, not client `Content-Type`. Enforce size caps before any provider call.
- CORS allowlist only; no `*`. Rate limiter **fails closed** when its config is missing in production.
- Every user-scoped route has an owner check and is covered by the authorization-matrix test.
- AI routes require the `ai_processing` consent; audio-input routes also require `voice_processing` (consent middleware from T18).
- No GPL/AGPL dependencies in shipped bundles (`pnpm licenses:check`, which also scans for native LGPL/GPL binaries such as FFmpeg).
- Learner raw audio is **never persisted server-side**.
- Account deletion deletes every `USER_OWNED_TABLES` row and **anonymises** (never deletes) `RETAINED_ANONYMISED_TABLES` rows (ledger, billing events, consent proofs).

## 11. Definition of done

A task is done only when **all** are true:
1. Every acceptance criterion in the brief is met; the named acceptance tests pass.
2. `pnpm verify:task <ID>` is green (`--no-e2e` only under the §5 sandbox rule, with the e2e specs reported as `skipped`). **If `scripts/verify-task.mjs` does not exist yet, the brief's "Verification commands" are the definition of done.**
3. No files changed outside the brief's "In scope" paths since `refs/codex/<ID>/base`; acceptance tests and read-only paths byte-identical; no new dependencies; lockfile unchanged (the orchestrator pre-installs deps before the base ref).
4. No secrets, no hard-coded model IDs outside the registry, no raw provider text reachable by clients.
5. Public behaviour changes are reflected in the relevant doc named by the brief (e.g. `docs/runbooks/*`, `docs/analytics.md`).
6. Your final message is the JSON status report below.

## 12. How to report status

Your **final message must be JSON** matching `docs/codex/task-result.schema.json` (the orchestrator passes it with `--output-schema`). Fields:

```json
{
  "task_id": "T12",
  "status": "done | partial | blocked",
  "summary": "2–5 sentences: what you built and anything surprising",
  "files_changed": ["packages/core/src/srs/fold.ts"],
  "tests": [{ "name": "L10: fold of shuffled logs is identical", "result": "pass | fail | skipped" }],
  "commands_run": [{ "cmd": "pnpm verify:task T12", "exit_code": 0 }],
  "deviations": ["anything you did differently from the brief, and why (empty if none)"],
  "open_questions": ["questions for the orchestrator/owner (empty if none)"],
  "owner_actions_needed": ["device checks or accounts a human must handle (empty if none)"]
}
```

- `done` only if the Definition of Done holds. Otherwise `partial` (say what's left) or `blocked` (say exactly what blocks you: missing dependency, missing fixture, out-of-scope change needed, contradictory spec).
- **Do not work around failing tests** by editing them, skipping them or loosening assertions. Report instead.
- The orchestrator re-runs everything independently; an inaccurate report is treated as a failed run.
