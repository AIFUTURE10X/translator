---
id: "T10"
title: "Monorepo scaffold, verification scripts (scope/read-only/overlap/env checks), license gates, CI and docs skeleton"
milestone: "M2"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "infra"
size: "M"
depends_on: ["T01"]  # adopts apps/site from T06 if merged
scope_paths: ["package.json", "pnpm-workspace.yaml", "turbo.json", "tsconfig.base.json", ".nvmrc", ".gitattributes", ".editorconfig", ".gitignore", ".env.example", ".prettierrc*", "eslint.config.mjs", "license-allowlist.json", "license-exceptions.json", "scripts/**", "packages/config/**", "packages/core/package.json", "packages/core/tsconfig.json", "packages/core/src/index.ts", "packages/core/src/brand.ts", "packages/core/test/brand.test.ts", "apps/site/package.json (scripts only)", "apps/site/tsconfig.json", ".github/workflows/ci.yml", "docs/adr/README.md", "docs/adr/_template.md", "docs/runbooks/README.md", "docs/transfer-checklist.md", "docs/progress.md", "docs/codex/sandbox.md"]
acceptance_tests: ["scripts/test/verify-task.test.mjs", "scripts/test/check-licenses.test.mjs", "scripts/test/check-scope-overlap.test.mjs", "scripts/test/check-env-names.test.mjs", "packages/core/test/brand.test.ts"]
preinstalled_deps: ["turbo", "typescript", "eslint", "typescript-eslint", "@eslint/js", "eslint-plugin-react", "eslint-plugin-react-hooks", "prettier", "vitest", "@vitest/coverage-v8", "yaml", "picomatch", "spdx-expression-parse"]
owner_inputs: "O-16 (repo exists). After merge: enable branch protection requiring the CI job."
---

# T10 · Monorepo scaffold

## Goal
Create the pnpm + Turborepo monorepo every later task works in, with **one command that proves a task is done** (`pnpm verify:task <ID>`: scope check against the task's **base ref**, read-only checks, lint, typecheck, acceptance tests), checks that let **parallel runs** proceed safely (scope overlap, env-name inventory), CI as the arbiter on Linux, license/secret gates that understand SPDX expressions and native binaries, and the docs skeleton a buyer expects.

## Prepare (orchestrator)
Before prepare, commit to `main` (never in a task diff): the plan copy (`01–06*.md` → `docs/plan/`, `codex/AGENTS.md` → `AGENTS.md`, `codex/tasks/*` → `docs/tasks/` **keeping their long file names**, schema → `docs/codex/task-result.schema.json`, `codex-task.ps1` → `scripts/codex-task.ps1`), the T01 results (`docs/codex/sandbox.md` content), and the **offline Expo docs + skills snapshot** in `docs/vendor/expo/` (network needed; orchestrator only). The orchestrator decides **D43** (Expo SDK 58 if stable today, else 57) and records it in `docs/adr/0008-expo-sdk.md` before T16.
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T10 -Repo C:\Projects\sayloop -Base main `
   -Deps "turbo@<pin> typescript@<pin> eslint@<pin> typescript-eslint@<pin> @eslint/js@<pin> eslint-plugin-react@<pin> eslint-plugin-react-hooks@<pin> prettier@<pin> vitest@<pin> @vitest/coverage-v8@<same as vitest> yaml@<pin> picomatch@<pin> spdx-expression-parse@<pin>" -DepsFilter "."
# acceptance tests (scripts/test/*.test.mjs with temp-git-repo fixtures, brand.test.ts) → commit → seal → run in background
```

## Context (read first)
- `AGENTS.md` §4 — every root script listed there must exist after this task (as a delegate that is a no-op when the owning package doesn't exist yet).
- Plan `04-architecture.md` §2 (stack), §3 (layout, generated shared files), §13 (supply chain: allowlist, native binaries, NOTICE), §16 (CI; §16.3 is the **single env inventory**). Decisions D40 (ESLint + Prettier), D41 (merge policy), D43 (Expo SDK).
- Package scope `@repo/*`. Node 24 LTS (≥24.3). `packageManager` is already pinned in the root `package.json` from T06's scaffold (`pnpm@<x.y.z>`); keep it.
- `apps/site` exists from T06 — adopt it (`@repo/site`; keep its tests passing). `spikes/*` are standalone and **excluded** from the workspace and lint.
- Windows + Linux: all scripts are Node `.mjs`; no bash syntax in package.json scripts; no inline `FOO=bar` env; LF line endings.
- `docs/codex/sandbox.md` records T01's results (loopback, Chromium, temp dirs); tool presets must honour them (e.g. Vitest `cacheDir` inside the worktree if temp writes are blocked).

## Depends on
T01 (T06 if present).

## Scope (build exactly this)
1. **Root config:**
   - `package.json` (private; keep `packageManager`; `engines.node` `>=24.3 <25`); scripts — all Node-script or `pnpm -r --if-present` delegates, so they work before the owning package exists: `dev`, `dev:api`, `dev:app`, `dev:web`, `dev:site`, `dev:e2e`, `gen` (`pnpm -r --if-present gen`: generated route/locale indexes), `build`, `lint`, `typecheck`, `test` (all via `node scripts/turbo.mjs run …`), `test:scripts` (vitest over `scripts/test`), **`verify`** (`node scripts/verify.mjs`: gen → lint → typecheck → test → test:scripts), **`verify:task`** (`node scripts/verify-task.mjs`), `e2e:web`, `db:generate`, `db:check`, `content:lint`, `content:generate`, `content:check`, `content:judge`, `content:review:export`, `content:review:import`, `content:audio`, `content:audio:review:export`, `content:audio:review:import`, `content:publish`, `i18n:lint`, `licenses:check`, `licenses:notices`, `sbom`, `env:check`, `smoke:live`, `smoke:deploy`, `ai:verify-models`, `eval`, `report:unit-economics`, `report:dataroom`, `report:learning`, `admin`.
   - `pnpm-workspace.yaml` (`apps/*`, `packages/*`; `onlyBuiltDependencies: [better-sqlite3, esbuild]` so pnpm 10 runs only these install scripts).
   - `turbo.json` (tasks `gen` (uncached), `build` (`^build`, `gen`; outputs `dist/**`), `lint`, `typecheck` (`gen`), `test` (`gen`), `dev` persistent/uncached, `e2e`); `scripts/turbo.mjs` runs the pinned turbo with **telemetry disabled and no daemon** (set via the env of the spawned process and the CLI flag/`turbo.json` key supported by the pinned version — verify in `node_modules/turbo`), so no inline env is needed anywhere.
   - `tsconfig.base.json` (strict, `noUncheckedIndexedAccess`, ES2022, `moduleResolution: "Bundler"`); `.nvmrc` `24`; `.gitattributes` (`* text=auto eol=lf`, binaries marked); `.editorconfig`; `.gitignore` (node_modules, dist, .turbo, .expo, coverage, playwright-report, test-results, `.env*` + `!.env.example`, `.codex/`, `.cache/`, `*.log`, `**/_generated.ts`, `packages/i18n/src/generated/**`).
   - `.env.example` = **every name in `docs/plan/04-architecture.md` §16.3**, grouped by app (`# --- api`, `# --- app (EXPO_PUBLIC_*)`, `# --- site`, `# --- scripts/CI`), names only — no wildcards (e.g. `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`, `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`).
2. **`packages/config`** (`@repo/config`): ESLint flat config (TS, React, hooks; ignores `spikes/**`, `dist/**`, `docs/**`, `**/_generated.ts`), Prettier config, Vitest presets (`node`, `jsdom`; `exclude` adds `**/reference/**`; `cacheDir` per `docs/codex/sandbox.md`; coverage provider `v8`), tsconfig presets (`lib`, `node`, `react-native`).
3. **`packages/core` skeleton** (`@repo/core`): `src/brand.ts` exporting `BRAND = { name: 'Sayloop', productTagline: 'The translator that teaches you the language of your life.', supportEmail: 'support@example.com' /* REVIEW: O-29 */ }` and `src/index.ts`; one test.
4. **`scripts/verify-task.mjs <ID> [--no-e2e]`:**
   - **Brief resolution:** `docs/tasks/<ID>.md`, else the single `docs/tasks/<ID>-*.md` (exact ID prefix; `T16.A` resolves to `T16.A.md`, never to `T16-…md`; `T10` resolves `T10-monorepo-scaffold.md`; more than one match → exit 1). Reads the YAML front matter (`scope_paths`, `acceptance_tests`).
   - **Base:** `VERIFY_BASE` env, default **`refs/codex/<ID>/base`**; if that ref is missing → exit 1 with "run codex-task.ps1 -Stage seal" (never silently fall back to `main`).
   - **(a) Scope check:** changed files = `git diff --name-only <base>` (working tree vs base, incl. staged) + untracked; each must match a `scope_paths` glob (picomatch, brace expansion; literal parentheses such as `(tabs)` escaped; a trailing parenthetical note like `package.json (scripts only)` is stripped for matching — the note is enforced in review). **The lockfile must be unchanged.** Violations print and exit 1.
   - **(b) Read-only check:** every file in `acceptance_tests`, and every scope path annotated `(read-only …)`, must be byte-identical to `<base>` (`git diff --quiet <base> -- <path>`).
   - **(c)** `pnpm gen`, `pnpm lint`, `pnpm typecheck`.
   - **(d)** acceptance tests grouped by owning package: if the package defines both `test:vitest` and `test:jest`, `*.test.ts`/`*.test.mjs` go to `test:vitest -- <files>` and `*.test.tsx` to `test:jest -- <files>`; otherwise `test -- <files>`; `*.spec.ts` under `e2e/` via that app's `e2e` script (`pnpm e2e:web -- <files>` for the app, `pnpm --filter @repo/site e2e -- <files>` for the site) — **skipped with a printed notice under `--no-e2e`**.
   - **(e)** `pnpm test` for packages whose files changed; summary; exit 0 only if all pass.
5. **`scripts/check-scope-overlap.mjs <ID> <ID> …`:** loads each brief's `scope_paths` and fails if any two runs' globs can match a common path (compares globs pairwise by expanding both against the repo tree **and** a synthetic probe list derived from the glob literals). The orchestrator runs it as part of the ready check before starting parallel runs.
6. **`scripts/check-env-names.mjs`** (`pnpm env:check`, in CI): scans `apps/**` and `packages/**` sources for `process.env.X`, `import.meta.env.X`, `env.X` inside zod env schemas and `EXPO_PUBLIC_X`, and fails if a name is missing from `.env.example` (and warns on names in `.env.example` that nothing references).
7. **`scripts/check-licenses.mjs`** (`pnpm licenses:check`): runs `pnpm licenses list --json --prod`; parses each license as an **SPDX expression** (`spdx-expression-parse`): `A OR B` passes if any branch is allowed, `A AND B` only if all are, `WITH` exceptions are evaluated on the base license; fails on anything not in `license-allowlist.json` (MIT, ISC, Apache-2.0, BSD-2-Clause, BSD-3-Clause, 0BSD, CC0-1.0, Unlicense, BlueOak-1.0.0, MPL-2.0, CC-BY-4.0, Python-2.0, **OFL-1.1** (fonts)) unless listed in `license-exceptions.json` `{ "package", "license", "serverOnly": true, "justification" }`; **GPL/AGPL/SSPL are never allowed** (even with an exception). **Native binary scan:** also walks installed packages for prebuilt native libraries matching known copyleft components (`libavcodec`, `libavformat`, `libavutil`, `libswresample`, `ffmpeg`, `libmp3lame`, `x264`) and fails unless an exception names the package and states how it is excluded (e.g. `react-native-audio-api` with `disableFFmpeg: true` asserted by the app-config test in T16). Accepts `--input <file>` and `--root <dir>` for tests.
8. **`scripts/licenses-notices.mjs`** (`pnpm licenses:notices`): writes `NOTICE.md` (every production dependency with license and required attribution text, incl. CC-BY-4.0 and OFL-1.1 notices) and `apps/app/assets/licenses.json` (consumed by the in-app acknowledgements screen, T36.B2).
9. **`scripts/sbom.mjs`:** CycloneDX-style JSON (`bomFormat`, `specVersion`, components with name, version, licenses) → `sbom.json`.
10. **CI** `.github/workflows/ci.yml`: PR + push to main; ubuntu-latest; pnpm setup; Node 24 with pnpm cache; `pnpm install --frozen-lockfile`; `pnpm verify`; `pnpm build`; `pnpm licenses:check`; `pnpm env:check`; gitleaks via its official CLI container (comment: the GitHub Action needs a license for organisation repos — verify); concurrency cancels superseded runs.
11. **Docs skeleton:** `docs/adr/README.md` + `_template.md`; `docs/runbooks/README.md` listing runbooks to come (deploy, spend-spike, provider-outage, model-deprecation, key-rotation, restore, store-rejection, incident, support, reports-triage, admin, maintenance, performance); `docs/transfer-checklist.md` (table: asset/account, owner entity, where, transfer steps, status — pre-filled with GitHub repo, domains, Apple org account, Google Play org account, RevenueCat, web billing engine (D11), Vercel, Neon, Cloudflare R2/DNS, Upstash, Sentry, PostHog, Resend, Google Cloud (prod + dev projects), OpenAI, EAS/Expo, accounting system + business bank account, support mailbox, trademark, content licences/IP assignments, **Sign in with Apple user-migration note**); `docs/progress.md` (table header); `docs/codex/sandbox.md` (T01 results table; the orchestrator fills values).

## Out of scope
Any app, API or feature package beyond the `@repo/core` skeleton; the route/locale generators (T17.A, T15.C); Playwright (T16); nightly/release workflows (T24.B1, T37.B); Renovate (T37.B).

## Acceptance criteria
- [ ] `pnpm install --frozen-lockfile; pnpm verify` exits 0 on Windows PowerShell **and** in CI on Ubuntu.
- [ ] `verify-task.test.mjs` (temp git repo fixture with a sealed base ref): a change inside scope passes; outside scope fails with the offending path; **a commit made before the base ref is never counted**; a modified acceptance test or `(read-only)` path fails; any lockfile change fails; a missing base ref fails with the seal message; `--no-e2e` skips `*.spec.ts` with a notice; `T10` resolves `docs/tasks/T10-monorepo-scaffold.md`, `T16.A` resolves `T16.A.md`; missing brief → exit 1.
- [ ] `check-licenses.test.mjs`: GPL-3.0 fails; LGPL-3.0 `serverOnly` exception passes; AGPL with an exception still fails; unknown fails; `(MIT OR GPL-3.0)` passes; `(MIT AND GPL-3.0)` fails; `OFL-1.1` passes; a fixture package containing `libavcodec.so` fails without an exception and passes with one.
- [ ] `check-scope-overlap.test.mjs`: two briefs with `apps/app/src/features/translate/**` and `apps/app/src/features/translate/ResultCard.tsx` overlap; `packages/i18n/locales/en/translate.json` vs `…/en/learn.json` don't.
- [ ] `check-env-names.test.mjs`: a fixture source reading `process.env.NEW_THING` fails until the name is added to `.env.example`.
- [ ] `pnpm verify:task T10` passes against this task's own brief.
- [ ] A planted failing test (throwaway commit, not merged) makes `pnpm verify` exit non-zero (orchestrator checks).
- [ ] `git ls-files --eol` shows no `crlf` in text files; `apps/site` still builds and its tests pass under the workspace.

## Verification commands
```powershell
pnpm install --frozen-lockfile
pnpm verify
pnpm verify:task T10
pnpm licenses:check; pnpm licenses:notices; pnpm sbom; pnpm env:check
```

## Owner inputs needed
After merge: GitHub branch protection on `main` requiring the CI check; squash merges only.

## Pitfalls
- `pnpm --filter` on a package that doesn't exist yet errors; use `-r --if-present` delegates or guard in Node.
- Keep `verify` fast: gen/lint/typecheck/test only; e2e and builds are separate.
- Don't add `spikes/*` to the workspace.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T10"`).
