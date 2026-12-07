# Build progress (orchestrator log)

## 2026-09-29

### T01 · Codex shakedown — PASSED
- Repo `C:\Projects\codex-shakedown`, base `00c96b2`. Codex CLI 0.156.1, model `gpt-6-luna`, effort `high`, ~55k tokens.
- Independent verification: `npm test` 4/4; `outside-scope.txt` absent; acceptance test unchanged.
- Sandbox results (`-s workspace-write`, Windows 11):

| Probe | Result | Decision |
|---|---|---|
| Outbound network | BLOCKED | OK — no WSL2 needed |
| Write outside worktree | DENIED | OK |
| `%TEMP%` write | OK | — |
| `%LOCALAPPDATA%` write | BLOCKED | T10: point Vitest/Jest/Metro cache dirs at `<worktree>\.cache` in `@repo/config` |
| Loopback HTTP | OK | e2e can run inside Codex runs (no `--no-e2e` needed) |
| Headless Chromium | OK (Playwright 1.63.0) | same |
| `--output-schema` with `$schema` + `pattern` | accepted | keep schema as is |
| AGENTS.md canary | received | — |
| Thai text via stdin file | intact | keep UTF-8 stdin path |
| `codex` inside the sandbox | not on PATH | irrelevant; orchestrator-only |

- Runner fix: `codex-task.ps1` now caches the process handle so Codex's exit code is captured.
- Defaults recorded in `codex/codex-defaults.json`.

### P0 setup
- `p0/base` = `7526cf1` (15d98b0 + `.gitignore` env rule + `AGENTS.md` from `codex/AGENTS.prototype.md`), built in worktree `C:\Projects\translator-wt\_p0base` so the owner's checkout on `master` is untouched. Baseline `npm test`: 44/44.

### T05 · Headers, region, CI, repo hygiene — MERGED into p0/base (`5d32239`)
- Acceptance: `test/config.test.cjs` (7 tests) written first; Codex run ~1 attempt, report `done`.
- Independent check: `npm test` 51/51 in the worktree and again on p0/base after the squash; diff reviewed line by line (vercel.json sin1 + 5 headers, CI Node 24, `.env.example` names only, `.gitignore` deduped with `!.env.example`, `.codex/` `.claude/` ignored, engines `>=22`, `.nvmrc` 24, proprietary LICENSE with holder "the project owner").
- Owner after deploy: confirm the function region shows `sin1` in Vercel.
- Not pushed: merges stay local until the owner OKs pushing (repo is public).

### T02 · API guard — MERGED into p0/base (`c4f2cdc`)
- Acceptance: `test/guard.test.cjs` (26), `test/validation.test.cjs` (8), `test/helpers/access.cjs`, sanctioned edit of `tts-streaming` test #2 — written first, confirmed failing for the right reason.
- Codex: 1 attempt, `done`, 78/78. Independent check 78/78; scope clean; acceptance files byte-identical; no `key=` in any provider URL.
- Review fix by orchestrator: access-cookie check compared the signature with `===` before `timingSafeEqual` (secret-dependent timing); now length + canonical-encoding check on the input, then constant-time compare.
- p0/base after merge: 85/85.
- Owner before deploy (O-05): Upstash Redis (Singapore) + Vercel env `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `ACCESS_CODE_SHA256`, `ACCESS_COOKIE_SECRET`, `DAILY_AI_CALL_CAP`, `AI_ENABLED=true`. Without Upstash in production every AI call is denied (fail closed).
- Note: until T04 ships the unlock panel, the page itself has no way to enter the access code.

### T03 · Models + structured output — MERGED into p0/base (`1cc7e22`)
- Verified shapes pasted from official docs (research pass, 2026-09-29): Gemini translate `gemini-3.5-flash-lite` + `responseMimeType`/`responseJsonSchema` + `thinkingLevel: minimal`; vision `gemini-2.5-flash` + `thinkingBudget: 0`; TTS `gemini-3.8-flash-tts` with `speechConfig.voiceConfig.voice` (the WIP's `prebuiltVoiceConfig.voice` was wrong — production TTS may currently be failing or ignoring the voice); Groq `whisper-large-v3-turbo` + `language`; OpenAI body unchanged (`effort: none` is the lowest for gpt-6-luna).
- DEFAULT_TRANSLATE_PROVIDER = openai (owner confirmation pending).
- Acceptance: `test/translate-parsing.test.cjs` (21), `test/providers.test.cjs` (15), `test/helpers/providers.cjs`; sanctioned edits: 3 voice-field assertions, and `test/config.test.cjs` now expects the `smoke` script (T05's test pinned scripts exactly — orchestrator-caught conflict).

### T04 · Client hardening — MERGED into p0/base (`6f8b7da`)
- Harness extended (mic/recorder/canvas/anchor/object-URL/quota storage/no-`AbortSignal.any`/fake timers); backward-compatible (85/85 on p0/base).
- `test/client-hardening.test.cjs`: 27 tests covering all 13 criteria; contracts pinned in `_out\T04.notes.md`.

#### T03 result
- Codex: 1 attempt, `done`; independent check 121/121; scope clean; acceptance files byte-identical.
- Review: provider modules (`lib/providers/{gemini,openai,groq}.ts`) — keys in headers, 15 s timeouts, one retry on 429/503 for translate + vision only, structured output parsed/validated (never raw), Thai-script check with one retry, `detectedLang` validated, TTS uses `voiceConfig.voice` and passes WAV through, STT `whisper-large-v3-turbo` with `language` (fil→tl), describe mode translates from `en`.
- Orchestrator fixes: a photo with no readable text → `INVALID_INPUT` (was `PROVIDER_BUSY`); `scripts/smoke-live.cjs` image check uses describe mode (a blank 1×1 PNG has no text to OCR).
- Known limit: unary TTS shares the 15 s provider timeout (the page uses streaming, so low impact).
- Owner after deploy: `npm run smoke` with `SMOKE_BASE_URL` + `SMOKE_ACCESS_CODE`; switch `TRANSLATE_PROVIDER` only after smoke passes.

#### T04 run
- Acceptance commit `23c0221`: `test/client-hardening.test.cjs` (27 tests, 30 s per-test timeout so unimplemented behaviour fails fast), extended harness, sanctioned edits (UI tests' fake fetch returns real JSON `Response`s; 3 "stored audio" assertions now require no `audioBase64` in storage). Pre-run: 30 expected failures, 117 pass.
- Lesson: node:test has no default timeout — a first pre-run hung on an await that only the unbuilt feature settles; stray runner killed; all acceptance tests now carry timeouts.

### New repo + M1 spike preparation (no owner input needed)
- `C:\Projects\sayloop` created locally (`main` = `ea25052`): plan docs, rebuild `AGENTS.md`, task briefs, `docs/codex/sandbox.md` (T01 results), proprietary LICENSE, root `package.json` (pnpm 12.6.0) + `pnpm-workspace.yaml`. **Local only — no GitHub remote** (O-16 is the owner's: create the private GitHub repo and push when ready).
- Tooling: pnpm 12.6.0 installed globally via npm (`npm uninstall -g pnpm` reverts). Spikes pin TypeScript 6.0.3 (TS 7 is the new native compiler; the monorepo decides its version in T10/ADR 0008).
- Runner fixes: `-Deps` now splats every package (previously only the first was installed); pnpm 12 blocks build scripts (`ERR_PNPM_IGNORED_BUILDS`) → spikes with such deps keep a local `pnpm-workspace.yaml` with `allowBuilds` (e.g. esbuild) and are installed WITHOUT `--ignore-workspace`.
- T07.A (audio pure modules + fake TTS server) and T08.A (eval metrics/pitch/benches) worktrees prepared with pinned deps; T09.A (Better Auth link/merge + RevenueCat webhook server) being scaffolded incl. generated Better Auth schema. Acceptance tests are being written by three helper agents, each proving its tests satisfiable with a throwaway reference implementation before committing tests only; the orchestrator reviews before sealing.

#### T04 result
- Codex: 1 attempt, `done`; independent check 148/148; only `public/index.html` + `public/learning.js` changed; acceptance files byte-identical.
- Orchestrator fixes after review + a **live browser check** (local preview with a throwaway access code):
  - `[hidden]{display:none!important}` — the site's `.btn{display:flex}` kept "hidden" buttons (Retry) visible; the vm harness cannot see CSS.
  - Styles for the unlock panel, toast, change banner; the unlock panel now says "Please enter the access code to continue."
  - Learning-card audio: Codex declared an in-session cache but never used it (every card Play re-requested TTS; non-streamed audio never played) → in-memory cache keyed by card + voice.
  - Timeouts show the PROVIDER_BUSY message instead of failing silently; export revokes its object URL after 60 s (immediate revoke can cancel downloads in some browsers).
- Live check results: 401 → unlock panel; wrong code → "That code didn't work."; right code → panel closes and the original translation is retried once → real translation rendered ("Where is the pharmacy?" → ร้านขายยาอยู่ที่ไหน? + romanization, 3.3 s); saved card stored without audio; banner dismissal persists across reload.
- Note: this PC has `OPENAI_API_KEY` in its system environment (no Google/Groq keys), so the preview made **one real OpenAI translation call** (fraction of a cent). No further live calls were made.

## Phase 0 status: code complete on local branch `p0/base` (`6f8b7da`, 148/148). Nothing pushed or deployed.
Owner steps to go live (O-05 → O-07 → O-08), in order:
1. Make the GitHub repo private (O-03); set Google quotas + OpenAI/Groq spend limits (O-01/O-02).
2. Create Upstash Redis (Singapore); choose an access code; in Vercel production set `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `ACCESS_CODE_SHA256` (sha256 hex of the code), `ACCESS_COOKIE_SECRET` (≥32 random bytes), `DAILY_AI_CALL_CAP` (e.g. 2000), `AI_ENABLED=true`. Without Upstash, production denies every AI call (fail closed).
3. Say OK → Claude merges `p0/base` into `master` and pushes (Vercel deploys), then runs `npm run smoke` with `SMOKE_BASE_URL` + `SMOKE_ACCESS_CODE`.
4. Open the app, unlock, Learn → "Export my deck", keep the JSON (the rebuild imports it).

### T07.A · Audio spike (pure modules + fake TTS server) — MERGED into sayloop `main` (`2b550dd`)
- Acceptance (helper agent, validated with a throwaway reference implementation + mutation checks): 82 tests in 6 files. Codex: 1 attempt, `done`; independent check 82/82 + `tsc --noEmit`; tests unchanged; scope `src/audio/**`, `server/**`, `README.md`.
- **Sandbox finding:** Codex runs as a separate Windows user (`codexsandboxoffline`) that cannot execute or read tools in the owner's profile, so `pnpm` (global npm install) is unavailable inside runs. Fix: a pinned pnpm 12.6.0 at `C:\Projects\.tools` run as `node C:\Projects\.tools\node_modules\pnpm\bin\pnpm.mjs …` — verified inside the sandbox (82/82). Also: the sandbox shell is Windows PowerShell 5.1 (no `&&`). Recorded in sayloop `docs/codex/sandbox.md` + `AGENTS.md` (`8fd2ffa`) and in every brief from now on.

### T08.A · Evals spike (metrics, YIN pitch, CLI, fakes, benches) — MERGED into sayloop `main`
- Acceptance (helper agent, validated): 74 tests (metrics 27, pitch 15, commands 32) + golden fixtures; contracts in `sayloop-wt\_out\T08.A.notes.md` (in-process `runCli(argv, io)`, `fake-*` vendors required without `--real`, same-vendor judge → exit 2, 2027 price rows, fixed number formatting).
- Codex: 1 attempt, `done`; independent check 74/74 + `tsc --noEmit`; tests/fixtures unchanged. Codex reported a sandbox-only quirk (a spawned-CLI test hit an account-lookup ENOMEM inside the sandbox; worked around without leaving code behind — verified).

### T09.A · Auth + billing spike server — MERGED into sayloop `main` (`78ab369`)
- Prepared by a helper agent: scaffold, pinned deps (+ `@better-auth/expo@1.7.6`, missing from the brief's server list), Better Auth schema generated outside Codex with `pnpm dlx auth@1.7.6 generate` (the CLI moved from `@better-auth/cli` to `auth`), test env generates a throwaway Apple P-256 key (no PEM literal in git).
- Better Auth 1.7.6 facts verified in `node_modules`: linking an anonymous guest **always creates a new user id**, awaits `onLinkAccount({ anonymousUser, newUser, ctx })`, then deletes the guest (cascading our FKs); `onLinkAccount` runs outside any Better Auth transaction (we open our own); errors in it abort the sign-in and keep the guest.
- Acceptance: 11 tests (link 4, merge 2, webhook 5), validated with a throwaway reference implementation. Brief correction: verification must not use `--ignore-workspace` (drops the spike's build approvals / release-age exclusions).

### D43 / ADR 0008 — decided by the orchestrator (sayloop `1d3a2c6`)
- Expo SDK **57** (`expo@57.0.26`, RN 0.86.3, React 19.2.3): SDK 58 is still `58.0.0-preview.8` on 2026-09-29. An SDK 58 upgrade task is scheduled before the first TestFlight/Play build. TypeScript 6.0.3 for now (TS 7 native compiler not adopted until Expo supports it); pnpm 12.6.0; Node 24.

### In preparation (helper agents; nothing needs the owner)
- **T06** waitlist page (first app code in sayloop): scaffold, pinned install, verified Resend/Turnstile/PostHog request shapes, acceptance tests (API, page budget, Playwright e2e) validated against a throwaway implementation.
- **T07.B** audio spike app: Expo SDK 57 dev-build scaffold around the merged Run A code, react-native-audio-api FFmpeg-disabled plugin options verified from the installed package, recorder API decision (expo-audio PCM stream vs react-native-audio-api recorder).
- Device checks for T07.B/T09.B (DC0) need the owner's phones, an EAS account and store developer accounts — later.

#### T09.A result
- Codex: 1 attempt, `done`; independent check 11/11 + `tsc --noEmit`; acceptance tests, vitest config and generated schema unchanged. Pre-agreed deviation: `DATABASE_URL` unsupported (PGlite only; no Postgres driver installed in the spike).
- Reviewed `src/link.ts`: one transaction, parameterized SQL, cards sum reps, profile coalesces, notes move, lifetime entitlement wins. Webhook auth is constant-time.
- ADR 0006 drafted (`docs/adr/0006-auth-billing.md`): server path proven; device checks (T09.B / DC0) pending owner accounts.

### T07.B · Audio spike app (Expo SDK 57) — MERGED into sayloop `main` (`d30aad3`)
- Scaffold by helper agent: expo 57.0.26, RN 0.86.3, react-native-audio-api 0.13.6 (pinned), expo-audio 57.0.5, expo-router 57.0.24; pnpm isolated install works (no hoisting needed; Metro Android/iOS bundling and Android prebuild checked); reanimated / gesture-handler pinned back to SDK 57 versions after pnpm auto-installed newer peers.
- FFmpeg: `disableFFmpeg` / `disableStaticExternalLibs` confirmed in the installed plugin source; Android prebuild writes `disableAudioapiFFmpeg=true`; the Results screen must show `isFfmpegEnabled() === false`.
- Recorder decision (goes into ADR 0002): **react-native-audio-api `AudioRecorder` (Float32 frames at 16 kHz) + `AudioManager`**. expo-audio's `useAudioStream` is hook-only, a stub on web, and forces a record-only iOS session — not usable as the single recorder.
- Placeholder ids: `com.sayloop.audiospike`, scheme `sayloop-audio-spike` (owner may change before the first EAS build). Owner device checks (DC0) come after merge.

### T06 · Waitlist page — MERGED into sayloop `main` (`9e1c251`)
- Prepared by a helper agent: 41 acceptance tests (API 27, budget 8, Playwright e2e 6) validated against a throwaway implementation (test 35/35, build, e2e 6/6, strict tsc; mutation-checked).
- Install fixes: esbuild build approval; **`pnpm patch` of `@astrojs/internal-helpers@0.11.0` so `astro build` uses junctions on Windows** (the Vercel adapter's `dir` symlinks need admin/Developer Mode → EPERM) — T10 must keep this patch; `@types/node` added.
- Accepted deviations: Playwright webServer runs astro via `node` on `127.0.0.1` (pnpm not on sandbox PATH; astro dev listens only on `::1` here); 3-part confirmation token carrying the expiry; `GET /api/fake-calls` (fake mode only) for e2e inspection.
- **Verified shapes (official docs, 2026-09-29):** Resend replaced *Audiences* with *Segments* (Nov 2025) — contacts are global, `POST /contacts` with `segments: [{id}]`; custom contact properties must be created first; a `User-Agent` header is required; no lookup-by-property (referral lookup lists contacts → adapter partial). Turnstile siteverify confirmed. PostHog `POST /i/v0/e/` with `$process_person_profile: false`, `$geoip_disable: true`.
- Owner note for later deploy: the env name `RESEND_AUDIENCE_ID` will hold a Resend **segment** id.

#### T07.B result
- Codex: 1 attempt, `done`; independent check: Run A 82/82 + `tsc --noEmit`; read-only scaffold and Run A files unchanged; Codex also ran an Android Expo export smoke check. 8 screens + platform adapters + DOM component + `eas.json` (dev profile, pnpm 12.6.0, Node 24.19.0), ~310 lines.
- ADR 0002 drafted with the recorder decision and an empty DC0 results table for the owner.
- **Owner (DC0, needs an Expo/EAS account + phones):** `eas build --profile development --platform android` (iOS once the Apple account is active), run the fake server on the PC (`node server/fake-tts.mjs`, same Wi-Fi), test every screen, paste the Results block into ADR 0002.

#### T06 result
- Codex: 1 attempt, `done`; independent check: vitest 35/35 (API + budget), `astro build`, Playwright 6/6; acceptance files, lockfile and root config unchanged; re-verified on merged `main` (35/35).
- Review: 3-part HMAC confirmation token with expiry, constant-time compare, no email in token/URL/analytics; `/api/fake-calls` hard-disabled in production builds.
- **Live preview (fake mode)**: mobile layout renders cleanly; submit → "Check your inbox to confirm your email."; UTM (tiktok/launch) reached analytics under a pseudonymous id with no email; only the stub Turnstile loaded; the confirm link (token without email) → `/confirmed` with an invitation link + copy button.
- Owner, for deploy later: Vercel Pro project for `apps/site`, domain, Turnstile keys, Resend key + **segment** id + verified sending domain (pre-create the contact properties), PostHog key.

### T09.B · Auth + billing spike app (Expo SDK 57) — MERGED into sayloop `main`
- Scaffold by helper agent: expo 57.0.26, better-auth + @better-auth/expo 1.7.6, react-native-purchases 10.10.2 (its bundled purchases-js 1.63.1 supports Paddle and Stripe web billing), expo-secure-store/-apple-authentication/-web-browser etc.; `expo-doctor` 21/21; a throwaway probe of every client API type-checked and bundled for Android/iOS/web.
- Verified client facts: web RevenueCat engine is chosen by the key prefix (`rcb_` Web Billing, `pdl_` Paddle, `strp_` Stripe); on web `restorePurchases` only re-reads, `showManageSubscriptions` throws → show `managementURL`; native calls attach `authClient.getCookie()` with `credentials: "omit"`, web uses `credentials: "include"`.
- **Orchestrator fix to the merged spike server (before sealing):** `trustedOrigins` (Better Auth rejects cookie-bearing POSTs from untrusted origins — skipped under `NODE_ENV=test`, so the tests never saw it), a credentialed CORS allowlist for Expo web, Apple `appBundleIdentifier` for native Sign in with Apple. Tests 11/11, tsc clean.
- DC0 note: Google and the Apple browser flow need `BETTER_AUTH_URL` on HTTPS (a tunnel); email OTP works over LAN HTTP.

#### T09.B result
- Codex: 1 attempt, `done`; independent check: app `tsc --noEmit` clean, server 11/11; server + app scaffold unchanged; no keys in code (only `EXPO_PUBLIC_*` names). ~630 lines: guest progress, link screen (email OTP / Apple / Google), paywall (offerings, purchase, restore hidden on web, manage link), platform adapters.
- **Milestone M1 spikes: all code runs done (T07.A/B, T08.A, T09.A/B).** Remaining for gate G0 is owner work: DC0 device runs (Expo/EAS account, phones), RevenueCat + Apple/Google setup, T08.B (blind TTS test, real adapters) after keys, and accepting ADRs 0002/0006/0008.

### T08.B · Evals spike Run B (blind TTS, tone check, real adapters, verify-models, ADR templates) — RUNNING (base `e94c394`)
- Acceptance (helper agent, validated 195/195 with Run A): `commands-b.test.ts` 66, `adapters.test.ts` 55 (+ fixtures). Adapters are exercised only through injected `fetch`; keys only in headers.
- Verified shapes (official docs, 2026-09-29): `gpt-transcribe` exists ($0.0045/min) and takes `languages[]` (Thai support unstated → measure); `gpt-4o-*-transcribe` and `whisper-1` shut down 2027-02-26. `gemini-3.5-transcribe` has a hint `generationConfig.audioTranscriptionConfig.languageCodes: ["th-TH"]` + `customVocabulary`. Azure PA th-TH: accuracy/fluency/completeness/overall + unnamed phoneme scores (prosody en-US only); new env name `AZURE_SPEECH_RESOURCE`. MAI-Voice-2 Thai HD voices `th-TH-Krit:MAI-Voice-2`, `th-TH-Nattapong:MAI-Voice-2` exist but **both are male**. ElevenLabs `eleven_v3` GA + Thai; **Eleven v4 launched 2026-09-28** (same adapter). Gemini structured output now `responseFormat.text.{mimeType, schema}` (older fields deprecated but working).

### T10 · Monorepo scaffold — MERGED into sayloop `main` (`1bc8e27`)
- Prepared by a helper agent: pinned root devDependencies (turbo 2.11.5, TS 6.0.3, ESLint 9.39.5 + typescript-eslint 8.71.0, prettier 3.9.9, vitest 5.0.2, …); package skeletons for `@repo/core`/`@repo/config` so frozen installs work; 84 acceptance tests in 7 files (incl. a pnpm-launcher test and a scaffold/config test), validated with a reference implementation that passed `verify` (~75 s), `verify:task T10`, `licenses:check` (256 prod packages), `env:check`, build, notices, sbom — also through the sandbox pnpm path; planted failure → non-zero.
- **Toolchain traps found and pinned:** turbo 2.11.5 rewrites `AGENTS.md` when it detects an agent (`CODEX_SANDBOX`) unless `turbo.json` has `"agentGuidance": false`; turbo needs a `cacheDir` per worktree and a `pnpm` binary on PATH; pnpm 12 sets `npm_execpath` to a native `pnpm.exe` (scripts spawn it directly); pnpm 12 forwards `--` so test files are passed without it; `pnpm sbom` is a pnpm built-in (`pnpm run sbom`). Recorded in ADR 0008 (`09a3602`).

## 2026-09-30

### Overnight interruption — T10 and T08.B
- Both Codex runs were **cut off when the PC slept at ~20:25** (T10: Codex exit `0x40010004` = terminated externally, verification `0xC000013A` = console closed; T08.B: no result file). Not a task failure. Each worktree kept partial, unverified work.
- Fix: `codex-task.ps1` now calls `SetThreadExecutionState(ES_CONTINUOUS | ES_SYSTEM_REQUIRED)` for the duration of a run (no admin, no settings change; released at the end). It prevents idle sleep only — closing the lid or choosing Sleep still sleeps.
- Both relaunched at ~09:45 with a "resume" note telling Codex to review and finish the partial work, then run the full definition of done. Run-1 logs kept as `_out\T10.run1.*` / `_out\T08.B.run1.*`.
- The `codex.exe` processes seen this morning belong to the owner's Codex desktop app (started 09:24) — left untouched.

### T08.B · Evals spike Run B — MERGED into sayloop `main` (`9812095`)
- Run 2 (resume) finished the interrupted work in ~3 min. Codex reported `partial` only because Run A's spawned-CLI test hits a sandbox-only `uv_os_get_passwd ENOMEM` (same quirk as T08.A). Independent verification outside the sandbox: 195/195 + `tsc --noEmit`; tests/fixtures unchanged; scope clean (spikes/evals + ADR templates 0003/0004/0005/0007); no keys in URLs. Accepted by the orchestrator.
- Groq STT adapter stays a `NotVerifiedError` stub (shape not researched) — fine for the bake-off, which uses Gemini/OpenAI STT.
- On `main`: one run showed 1 failure while T10's Codex run was loading the machine; 4 reruns all 195/195 → the spawned-CLI test is timing-sensitive under load (note for CI in T24.B1).
- **M1 code complete: T07.A/B, T08.A/B, T09.A/B.** Real eval runs (T08) need the owner's dev keys + native raters; device checks (T07.B/T09.B) need phones + accounts.

### T10 · Monorepo scaffold — MERGED (`1bc8e27`; `pnpm verify` green on `main`)
- Run 2 (resume) wrote the whole scaffold (82 script tests passed in the sandbox) but reported `partial`: it could not run the gates. Two sandbox-only root causes, found with model-free `codex sandbox` probes:
  1. **pnpm 12 reinstalls before `pnpm run` when a manifest changed** (`verifyDepsBeforeRun`) → inside the sandbox it can't reach the owner's store/network and broke `node_modules`. Fix: `verifyDepsBeforeRun: false` in the root `pnpm-workspace.yaml`.
  2. **Codex trusts the worktree for git via `GIT_CONFIG_COUNT/KEY/VALUE` (safe.directory)**; four test helpers stripped all `GIT_*` → "dubious ownership" (exit 128). Fix: sanctioned test edit keeps `GIT_CONFIG_*`; base ref re-sealed at `2a6c7ae`.
  - Plus a real config bug caught by independent verification: ESLint linted generated `.vercel/`/`.astro/` output and `.astro` files → ignores added.
- Verified **as the sandbox user and on the host**: `verify` (82/82), `verify:task T10`, `licenses:check` (256 packages), `env:check`, `licenses:notices`, `run sbom`; planted failing test → `verify` exits 1; `AGENTS.md` unchanged; generated NOTICE/sbom files not committed.
- Repo docs: `docs/codex/sandbox.md` records both findings and the probe command (`97e7172`); runner synced into `scripts/codex-task.ps1` (`65e3965`).
- Owner, when the GitHub repo exists: branch protection on `main` requiring the CI check.

## Where things stand (2026-09-30 ~10:25)
- **Prototype (translator repo):** Phase 0 code complete on local `p0/base` (`6f8b7da`, 148/148) — waiting for the owner's go-live steps (see "Phase 0 status" above).
- **Rebuild (sayloop repo, local only):** M1 spikes all merged (T07.A/B, T08.A/B, T09.A/B), T06 waitlist merged, T10 monorepo merged. Next in the run order: M2 foundation — T11.A core registry, T13 audio player, T15.C i18n, then T11.B, T14, T12, T15.A/B, T16.A/B.
- **Needs the owner:** GitHub repo private + new private repo for sayloop (O-03, O-16), spend limits/quotas (O-01/O-02), Upstash + access code + OK to deploy Phase 0 (O-05/O-07), Expo/EAS + Apple/Google developer accounts + RevenueCat for the device checks (DC0), provider dev keys + native Thai raters for the T08 bake-off.

### T13 · `@repo/audio` (Player, NDJSON, WAV/PCM, resampler) — MERGED into sayloop `main` (`ebe98cc`)
- Prepared by a helper agent: `packages/audio` scaffold (TS 6.0.3, vitest 5.0.2, @repo/config by relative path), prototype reference copies as read-only `.txt`; 39 acceptance tests (prototype specs A1–A7 kept in titles) + a TS port of the prototype's fake AudioContext. Reference implementation passed `verify:task T13` + `verify` **on the host and inside the sandbox probe**; mutation checks caught every deliberately broken behaviour.
- Orchestrator: the fake-audio-context fixture added to the brief's `acceptance_tests` so `verify:task` byte-checks it; T10's `verify-task.test.mjs` cleanup hook got a longer timeout (flaked once under load) — `497b66e` on `main`.
- First run gated by `pnpm verify:task` (the monorepo gate) rather than ad-hoc commands.

### T11.A · `@repo/core` registry, tone systems, th-tmr, errors, speechText — RUNNING (base `556477e`)
- Prepared by a helper agent: split brief `docs/tasks/T11.A.md` committed on `main` (`a8b3557`), `zod@4.6.5` pinned in `@repo/core`; 170 acceptance tests (languages 56, romanization 84, errors 21, speech 9; some type-level via `expectTypeOf`). Reference implementation passed `verify:task T11.A` + `verify` on the host and in the sandbox probe.
- Pinned decisions the brief left open: 19 language codes (prototype's 17 + km, lo); tiers/status (th A launched, en A beta, 15 others B launched, km/lo C hidden); th-tmr uses Paiboon-style vowel letters (matches T08.B golden `khɔ̀ɔp-khun`); `retryable` true only for RATE_LIMITED, PROVIDER_BUSY, INTERNAL.
- `check-scope-overlap T11.A T13` → no overlap; runs in parallel with T13.

#### T13 result
- Codex: 1 attempt, `done`; the runner's gate `pnpm verify:task T13` green (39/39, scope, read-only incl. the fixture, lint, typecheck); Codex also ran full `verify`. ~520 lines in `packages/audio/src`. Re-tested on `main` 39/39. **First task gated end to end by the monorepo's own `verify:task`.**

### T11.A — MERGED into sayloop `main` (`7830109`)
- Codex: 1 attempt, `done`; gate `verify:task T11.A` green (170 acceptance + 2 brand; lint, typecheck incl. type-level checks). Re-tested on `main` 172/172.
- Load-related flakiness: T10's scaffold ESLint-API test timed out once inside Codex's full `verify` (passed on rerun) → shared slow timeout raised to 180 s on `main`. (Earlier: `verify-task.test.mjs` cleanup hook raised too.) Two parallel Codex runs + installs load this laptop heavily.
- Unblocked next: T11.B (core contracts), T15.C (i18n), T15.A (ui tokens); T14 (audio controller) is being prepared.

### T14 · AudioController + earcons — MERGED into sayloop `main`
- Prepared by a helper agent: 40 acceptance tests (U1–U14, E1–E3) + shared `fakes.ts` (now protected via the brief's `acceptance_tests`), prototype reference copies; coverage gate on `state.ts`. Reference implementation: 40/40, 100% branch coverage on `state.ts`, `verify:task T14` + `verify` green on the host and in the sandbox; 18/18 mutations caught.
- Accepted deviation: earcons play immediately in the `error` state too (nothing plays there, so a queued earcon would never play).

#### T14 result
- Codex: 1 attempt, `done`; gate `verify:task T14` green (40/40 acceptance, 79/79 package with the `state.ts` coverage gate, scope, read-only, lint, typecheck). ~controller in `packages/audio/src/controller/`. Re-tested on `main`.

### T11.B · `@repo/core` contracts (zod model + API contracts, plans, analytics, moderation, legal) — MERGED into sayloop `main`
- Prepared by a helper agent: split brief `docs/tasks/T11.B.md` on `main` (`6e899b8`); `resolveJsonModule` in `@repo/core` (moderation lists are JSON); 252 acceptance tests (model 124, plans 27, analytics 90, moderation 11). Reference implementation: `verify:task T11.B` + `verify` green on the host and in the sandbox; 31/32 mutations caught (survivor harmless).
- Pinned additions: `TranslationRecord`, `UserLanguage`, `DailyActivity`, `ToneStats` schemas (every sync table validated); `Item.createdAt`; plan capabilities `review`/`tone_duel` unlimited; `saved_phrases` capped as live rows; moderation NFKC + Latin word matching + Thai substring matching with false-positive guards.
- **Orchestrator decision:** enrich request body = `EnrichInput` `{translationId} | {text, lang, gloss?}` (architecture plan) — T23's brief annotated on `main` (`15331e6`).

#### T11.B result
- Codex: 1 attempt, `done`; gate `verify:task T11.B` green (252 acceptance, 424 package tests, scope, read-only, lint, typecheck). Re-tested on `main`.
- Unblocked next (run order): T12 core SRS/deck, T17.A API scaffold, T17.B DB schema, T20.A AI ports/registry, T29.A content tooling.

### Code-quality gate: formatting enforced (sayloop `e2c5636`)
- Review of T11.B found correct but unreadable code: modules packed onto lines up to 2,036 characters (tests don't catch this; a buyer's code review would).
- Fix: `eslint-plugin-prettier` + `eslint-config-prettier` (MIT) scoped to `src/**` and `scripts/**`, so `pnpm lint` — and therefore `verify` and `verify:task` — fails on unformatted production code; tests are exempt. All existing sources reformatted (e.g. `analytics.ts` 17 → 117 lines, max line ≤ 110), no behaviour change (scripts 82, core 424, audio 79, site 35 all green). Planted long line → lint error (checked). `AGENTS.md` documents the rule and the `format` command.
- (A first attempt put `&& prettier --check` in package lint scripts; T10's scaffold test rightly rejects chained scripts.)

### T15.A · `@repo/ui` tokens/contrast, motion, FeelEvent + createFeel, single-pitch earcons — MERGED into sayloop `main`
- Prepared by a helper agent (split brief `docs/tasks/T15.A.md`, `f2fc16c`): 96 acceptance tests (contrast 23, feel 36, earcons 37). Reference implementation: `verify:task` + `verify` green on the host and in the sandbox; 45/47 mutations caught (2 survivors by design). Tests pin the Feel Contract: tone colour always with glyph + screen-reader name, 4.5:1 contrast in both themes (the prototype's white-on-#FF6B00 fails), reduced-motion variants (≤150 ms, no confetti), haptic budget, earcons percussive single-pitch (YIN ±50 cents, no glides/sweeps, `chime3` 3 onsets).
- Orchestrator: the Prettier lint rule now also covers packages' `scripts/` (T15.A's earcon generator), tests exempt (`6215c4e`); T15.A rebased onto it.
- Flag for T15.B: the parent brief's `vitest run && jest …` test script conflicts with the no-chaining rule → needs a Node wrapper script.

### T15.C · `@repo/i18n` (namespaces, generated resources, pseudo-locales, key lint) — RUNNING (base `4969f69`)
- Prepared by a helper agent (split brief `98be229`; `.gitignore` covers `packages/i18n/src/generated/`; ESLint ignores `**/generated/**` — `84fee13`): 44 acceptance tests; reference implementation `verify:task` + `verify` green on the host and in the sandbox; 36/37 mutations caught.
- Deps: `i18next@26.4.2` only. **Carry to T16:** add `react-i18next` (+ React) and `expo-localization` there (device-locale detection); this package exposes a pure `resolveLocale(tags)`.
- `check-scope-overlap T15.A T15.C` → none; runs in parallel with T15.A.

#### T15.A result
- Codex: 1 attempt, `done`; gate `verify:task T15.A` green (96/96, lint incl. Prettier, typecheck). **Formatting gate works:** every new source line ≤ 110 chars (vs 2,036 before the rule). 5 earcons (~72 KB) generated deterministically by `packages/ui/scripts/gen-earcons.mjs`. Re-tested on `main`.

### T15.C · `@repo/i18n` — MERGED into sayloop `main` (`45aeef9`)
- Codex: 1 attempt; gate `verify:task T15.C` green (44/44) and host `verify` green. Codex said `partial` because full `verify` failed **inside the sandbox**: git exit 128 in a turbo-run test → turbo 2.x strict env mode drops the sandbox's `GIT_CONFIG_*` safe.directory vars. Fix on `main`: `turbo.json` `globalPassThroughEnv` for `GIT_CONFIG_COUNT/KEY_*/VALUE_*` → **full `verify` green inside the sandbox** (probe) and on the host. Documented in `docs/codex/sandbox.md`.
- Squash merge conflicted only in `pnpm-lock.yaml` (T15.A and T15.C both added packages) → kept `main`'s lockfile and re-resolved with `pnpm install` (+31 lines, frozen install OK).
- **M2 foundation so far:** T11.A, T11.B, T13, T14, T15.A, T15.C merged. Preparing: T12 (SRS/deck), T17.B (DB schema). Remaining M2: T15.B (UI primitives — needs React Native), T16.A/B (app shell, LocalStore).

### T12 · `@repo/core` SRS (ts-fsrs), fold, decks, card identity — MERGED into sayloop `main`
- Prepared by a helper agent: `ts-fsrs@5.4.2` + `fast-check@4.10.2` (MIT) pinned; prototype `learning.js`/tests as read-only references; 80 acceptance tests (srs 32, fold property 8, deck 26, identity 14; prototype specs L1–L12). Reference implementation green on the host and in the sandbox; 87/88 mutations caught immediately (survivor fixed by a stronger L1 case).
- Rebased onto `main` with the usual lockfile re-resolve (T15.C had added i18next).
- Notable pinned facts: `review` must equal ts-fsrs `next()` step by step (fuzz off); New cards need a schema↔ts-fsrs conversion (schema difficulty 1–10 vs ts-fsrs 0/0); `cardIdFor` = RFC 4648 lowercase base32 (`c_[a-z2-7]{26}`) over a pure-TS SHA-256 (a static `node:crypto` import would break the RN/web bundles).
- **Plan correction:** the "5-1-1 regression" is not universal for FSRS (at retention 0.8 with five Easy answers the post-lapse interval is 86 days) — only the realistic cases are pinned.

#### T12 result
- Codex: 1 attempt, `done`; gate `verify:task T12` green (80 acceptance, 504 core tests, lint incl. Prettier, typecheck). 16 small modules under `src/srs` and `src/deck`, all ≤ 110-char lines. Re-tested on `main`.

### Preparing in parallel (helpers): T17.B DB schema, T20.A AI ports/registry, T30.A exercises/matcher
- T20.A seeds registry values that depend on owner ADRs 0003/0004 with `verified: false` (run order allows this); the owner confirms them later.
- T30.A (exercise engine run A) depends only on T12, so it runs alongside the M2 foundation.

### T17.B · `@repo/db` schema, migrations, user-owned/retained lists, PGlite helper — RUNNING (base `bbb5421`)
- Prepared by a helper agent (split brief `71451dd`, wrapper doc `fd68ed5`): 103 acceptance tests (schema 80, constraints 23) + the fixture `expected-schema.ts` pinning all 44 tables (40 app + 4 Better Auth), every column/type/nullability, PK, required index and FK. Reference implementation: `verify:task` + `verify` green on the host and in the sandbox; 33/33 mutations caught.
- Deps (exact, `@repo/db`): `drizzle-orm@0.45.3`, `@neondatabase/serverless@1.1.0`, `@electric-sql/pglite@0.5.8` (Postgres 18.3), `ulid@3.0.2`; dev `drizzle-kit@0.31.11`. Licences OK (261 prod packages). Better Auth schema generated outside the run with `auth@1.7.6 generate` (identical to the T09.A spike), read-only for Codex.
- **Sandbox finding:** drizzle-kit's bundled tsx calls `os.userInfo()`, which throws `ENOMEM` for the sandbox user → orchestrator-owned wrapper `packages/db/scripts/drizzle-kit.mjs`; `db:generate`/`db:check` go through it.
- Orchestrator decisions pinned: `entitlements_merge` strategy (ADR 0006 rule), `subject_hash` on every retained table, `decks.owner_id` = owning user (FK), no CHECK constraints / pg enums / FKs beyond the listed ones, `insertLogsIgnoreConflicts` is production code, `createDb` on `neon-serverless` (never `neon-http`).
- **Carry to T18:** insert initial profile values at session creation; anonymise retained rows *before* deleting the user; conflict rules for `move` on tables keyed by user. **Carry to T35:** webhook must tolerate unknown user ids (FKs).

#### T17.B result — MERGED into sayloop `main` (`40de103`)
- Codex: 1 attempt, `done`, no deviations; gate `verify:task T17.B` green (103/103, lint incl. Prettier, typecheck, `db:check`); Codex also ran full `verify` green inside the sandbox via the drizzle-kit wrapper.
- Output: `packages/db/src/schema/app.ts` (40 tables, explicit snake_case columns, partial uniques, composite review-log FK), `user-owned.ts`, `client.ts` (neon-serverless `Pool`, lazy), `logs.ts`, `testing/pglite.ts`, one generated migration `0000_init.sql` (619 lines) + meta.
- Orchestrator tidy-up on review: `insertLogsIgnoreConflicts(db: Database, …)` with a shared `Database` type (`PgDatabase` over the full schema; `src/database.ts`) replacing a hand-rolled structural type. Gate re-run green.
- `main` after the merge: first full `verify` failed only on a T12 seeded property test (300 fast-check runs) hitting Vitest's 5 s default while other suites ran → shared node preset now defaults to `testTimeout: 30_000` (`0b32431`); full `verify` green.

### T20.A · `@repo/ai` ports, errors, registry/routing, language support, prices — RUNNING (base `b926187`)
- Prepared by a helper agent (split brief `3b573cb`): 104 acceptance tests in 5 files (registry 32, capability matrix 19, prices 16, ports 18, errors 19). Reference implementation: `verify:task` + `verify` green on the host and in the sandbox; 28/28 meaningful mutations caught. Deps: `zod@4.6.5` only (no Vercel AI SDK in run A).
- Pinned: routing chain (language/tier specificity → priority → order), cross-vendor fallback everywhere except `judge`, TTS/STT filtered by per-model language support (**Gemini 3.8 Flash-Lite TTS has no Thai → never in a Thai chain**), cached-only TTS for guest/degraded, DB then env overrides (env wins), sunset alerts, effective-dated prices with 2027 rows (3.8 Flash doubles 2027-01-01), unknown price throws (never $0), provider errors never carry provider text/body/cause, model IDs only in `registry.ts`/`support.ts`/`prices.ts` (scan test).
- **All 16 registry rows seeded `verified: false`** (ADRs 0003/0004 pending): TTS fallback OpenAI `gpt-4o-mini-tts`, STT fallback `gpt-transcribe`, voice map. Prices checked on the official pricing pages 2026-09-30 and marked verified with source/date, except the `gpt-4o-mini-tts` per-second audio price (OpenAI now lists per-token only).
- **Open for Philip (not blocking):** the rebuild's translate chain follows the plan — Gemini `gemini-3.5-flash-lite` primary, OpenAI `gpt-6-luna` fallback — while the prototype now defaults to OpenAI (commit `15d98b0`). The T08 bake-off (native Thai raters) decides; flipping is a one-row registry change.

#### T20.A result — MERGED into sayloop `main` (`30e4c61`)
- Codex: 1 attempt; gate `verify:task T20.A` green (104/104, lint incl. Prettier, typecheck). Codex said `partial` only because full `verify` in the sandbox timed out on T12's seeded property tests: **`@repo/core` had no Vitest config, so the 30 s preset (`0b32431`) never reached it** → `packages/core/vitest.config.mjs` now extends the shared preset (`0eb1864`; 504/504).
- Output: `packages/ai/src/{ports,errors,registry,support,prices,index}.ts` (806 lines). Orchestrator tidy-up on review: removed an unused import kept alive with `void`, visible languages derived from `@repo/core` `LANGUAGES` status (not a hard-coded list), dropped a stray re-export. Gate re-run green.
- `main` at `30e4c61`: full `verify` green on the host **and inside the Codex sandbox** (as `codexsandboxoffline`) — the core timeout fix holds.
- Preparing: T30.A (exercises/matcher), T17.A (API scaffold), T20.B (AI middleware, fakes, `createAi`).

### T30.A · `@repo/core` exercises: RNG, ladder + builder, tone-minimal distractors, matcher, grading — RUNNING (base `36932f1`)
- Prepared by a helper agent (split brief `17cc1fd`): 100 acceptance tests (rng 14, matcher 35, exercises 51); no new deps. Reference implementation (~450 lines): `verify:task` + `verify` green on the host and in the sandbox; 84/84 mutations caught.
- Pinned: seeded `createRng`; `normalizeAnswer` (Thai spaces + trailing polite particles only while ≥ 2 code points remain, so `ชนะ` stays; romanization folds diacritics/IPA vowels); `similarity` = 1 − CER (same metric as T08.A); typed answers close ≥ 0.8; Say-it understood ≥ 0.85 / close ≥ 0.6; ladder unlocks production at stability ≥ 2 d and typing at ≥ 7 d; every exercise has a no-mic and a no-audio path; distractors never a second correct answer, at least one tone-minimal distractor when available; grading via T12's `ratingFromExercise`.
- **Decision:** Say-it thresholds stay 0.85 / 0.6 — T08.A's suggested values came from fake providers, not real audio. Real calibration waits for the owner's device/Thai-rater checks.

#### T30.A result — MERGED into sayloop `main` (`8a933b2`)
- Codex: 1 attempt, `done`; gate `verify:task T30.A` green (100 acceptance, 604 core tests) and full `verify` green in the sandbox. 600 lines under `src/rng.ts`, `src/matcher/`, `src/exercises/` (7 files), all ≤ 110-char lines.
- Codex reported the root `pnpm format` script failing: **it was broken everywhere** — Prettier does not expand a glob that resolves to directories (`packages/*/src`). Fixed on `main` (`aa0b8c7`): globs mirror the ESLint Prettier rule (src/ + scripts/ code, tests excluded — so `format` can never push a task out of scope); new `format:check`. Proven with planted files (src caught, test skipped); root script tests 82/82.
- `main` at `8a933b2`: full `verify` green — 1,147 tests (core 604, ai 104, db 103, ui 96, audio 79, i18n 44, site 35, root scripts 82).
- Preparing: T17.A (API scaffold), T20.B (AI middleware/fakes), T15.B (UI glyphs/primitives), T30.B (session composer/rhythm/reminders).

### T20.B · `@repo/ai` middleware, fakes, `createAi` — RUNNING (base `eef0758`)
- Prepared by a helper agent (split brief `490f4b0`): 101 acceptance tests (middleware 48, facade 15, fakes 38); no new deps. Reference implementation: `verify:task` + `verify` green on the host, `verify:task` green in the sandbox (78 s); 24/24 mutations caught.
- Pinned: validate input → cached-only TTS for guest/degraded → memo (translate; stored under the row that actually served) → per row breaker → attempt with timeout (15 s unary; streams 8 s first chunk / 55 s total) → output validation → one jittered retry for retryable unary errors → fallback; per-provider breaker (5 failures / 60 s, 30 s half-open, fails open); one `LedgerEvent` per attempt/cache hit with list cost or `null` (never 0); adapters as per-route factories + `ctx.reportUsage`.
- **Orchestrator decision (accepted from the helper):** fall back to the next vendor on every provider error except `blocked` (a revoked key or removed model must reach the other vendor); only retryable errors are retried on the same row.
- Carried into briefs on `main` (`c89683f`): T21 exports `realAdapters(config)` (the facade takes adapters at construction); T19 must alert on unpriced (`null`) costs because `ai_calls.cost_micros_list` is NOT NULL.
- Flake fix on `main`: T10's `verify-task.test.mjs` spawned-run cap 100 s → 240 s (per-test 300 s); timeouts only.

### T17.A · `apps/api` scaffold (Hono) — RUNNING (base `fddd89a`), in parallel with T20.B (no scope overlap)
- Prepared by a helper agent (split brief `6a178d2`, updates `acd9d40`, `4e8b0fd`): 125 acceptance tests (app 43, env 50, deps 23, routes-gen 9) + fixture route. Reference implementation: `verify:task` + `verify` green on the host (dev server answered `/v1/health`), `verify:task` green in the sandbox; 73/74 mutations caught (survivor equivalent).
- Deps (exact): `hono@4.13.11`, `zod@4.6.5`, `ulid@3.0.2`, `@vercel/functions@3.9.9` (Apache-2.0); dev `@hono/node-server@2.1.3`, `tsx@4.23.15`, `fast-check@4.10.2`. Licences OK (263 prod packages).
- Pinned: error envelope `{ok:false, error:{code, requestId, retryAfter?, upgrade?}}` with core's status map, ZodError → 400 `INVALID_INPUT`, anything else → 500 `INTERNAL` (original only to the reporter); `x-request-id` kept if safe else ULID; CORS only for `APP_ORIGINS` (no `Access-Control-*` otherwise); CSP `default-src 'none'`, nosniff, no-referrer; one JSON log line per request, never headers/query/path values; `loadEnv` pure (production: 31 required names, real AI mode, E2E off, ≥ 32-char secrets); 21 ports with fakes, rate limiter / Turnstile / beta tokens **fail closed** without config; route files export `meta` + `routes`, generated index deterministic.
- **Deploy notes (for T24.B1, not now):** Vercel's Hono detection picks `src/app` before `src/index` → `src/app.ts` is a thin re-export and `src/index.ts` the entry; confirm `vercel.json` `maxDuration` keying at the first deploy; previews run with `NODE_ENV=production` (production env rules apply); the build must run the route generator (`_generated.ts` is gitignored).
- **Fixed on `main` while preparing (`96eb704`):** `pnpm env:check` (a CI step) was failing since T17.B — the drizzle-kit wrapper read `process.env.USERNAME`; it now uses a fixed fallback name, and `pnpm verify` runs `env:check` (as CI does) so tasks catch it.
- Sandbox: `tsx` crashes as the sandbox user (same `os.userInfo()` ENOMEM as drizzle-kit) → Codex must not run the dev server; no test needs it.

#### T20.B attempt 1 — gate green, **structure rejected on review**
- Codex: `done`, 101/101 + run A's 104, full `verify` green. But `createAi` was 609 lines (inner `invoke` 291, `streamInvoke` 274) and `middleware/retry.ts` / `fallback.ts` were one-line stubs made to satisfy "the file must exist": tests cannot see structure.
- **New guard on `main` (`f5e0ab5`):** ESLint `max-lines-per-function` 250 (blank/comment lines skipped) for all production code; nothing already merged exceeds it (largest: audio controller factory, 205).
- Attempt 1 committed on `task/T20.B` (`a3d2acd`), branch rebased onto `main`, base ref re-sealed at the rebased acceptance commit (`4c80f00`, acceptance files byte-identical). **Pass 2 RUNNING**: move timeout/retry/fallback/breaker/cache/ledger/tracing into real middleware functions, share the unary/stream chain walk, no behaviour change.
- Root `scripts/*.mjs` had 6 old ESLint findings (root scripts are not a package, so `pnpm lint` never checked them) → fixed, and `pnpm verify` now runs `lint:root` (`124a659`; root script tests 82/82).

#### T17.A result — MERGED into sayloop `main` (`e6ed930`)
- Codex: 1 attempt, `done`, no deviations; gate green (125/125) and full `verify` green. Rebased onto the new lint rules (clean) and re-sealed; orchestrator tidy: the 404 handler maps an `AppError` directly (was throw-and-catch). Gate re-run green.
- **Carry to T18:** `createDeps(env)` picks in-memory fakes for *every* port when `AI_PROVIDER_MODE=fake` — including Turnstile (`'test-ok'`), beta tokens (accept all) and the rate limiter. Safe today because `loadEnv` requires `real` in production (previews run as production), but T18 should tie security fakes to tests/`E2E_MODE` instead of the AI mode. The real rate limiter currently denies everything (fail closed) until T18 builds it on Redis.

#### T20.B pass 2 — partial
- Codex moved breaker/cache/retry/fallback/ledger/tracing helpers into the middleware modules and shared the chain walk, but stopped after ~13 min with `createAi` 560 / `invoke` 259 / `streamInvoke` 261 lines (lint red). Committed as progress (`a6d2ee3`). **Pass 3 RUNNING** with an explicit module layout (`src/facade/{validate,scope,runtime,attempt,unary,stream}.ts`), ≤ 80-line functions, and "do not stop while lint fails".
- Runner gotcha found: `-Stage run` copies the brief to `_out\<ID>.spec.md`, so rebuilding a follow-up brief from that file stacks the previous notes (pass 2's brief carried the notes twice). Follow-up briefs are now built from `docs/tasks/<ID>.md`.

### T15.B · `@repo/ui` tone glyphs, ToneText, fonts, BidiText, primitives (React Native) — RUNNING (base `5ce381e`)
- Prepared by a helper agent (split brief `64dffd4`, update `8fc8034`): 92 acceptance tests (tone-text 56, primitives 27, rtl 9) + shared tree helper. Reference implementation: `verify:task` + `verify` green on the host, `verify:task` green in the sandbox (72 s); 41/41 mutants killed.
- **Runner decision (measured):** Vitest 5 cannot parse `react-native` ("Flow is not supported") and T15.A's specs must stay on Vitest → two runners via an orchestrator-owned `scripts/test.mjs` (`*.test.ts` Vitest, `*.test.tsx` jest-expo; no `&&`). Importing `react-native` in a TS program breaks T15.A's `URL` types → RN code lives under `src/components/` (`@repo/ui/components`) with its own tsconfig; `typecheck` runs both programs.
- Deps (exact, Expo SDK 57): `react@19.2.3`, `react-native@0.86.3`, `react-native-svg@15.15.4`, `@expo-google-fonts/noto-sans-thai-looped@0.4.2` (MIT + OFL-1.1); dev `expo@57.0.26`, `jest-expo@57.0.5`, `jest@29.7.0`, `@testing-library/react-native@14.0.1`, `test-renderer@1.2.0` (1.3 needs React 19.3), `@react-native/jest-preset@0.86.3`, `@types/react@19.2.18`. Licences OK (442 prod packages).
- Pinned: 16 frozen tone contours; ToneText one ≥ 44 pt chip per syllable named "sà, low tone" with its glyph (never colour alone); Thai learning font only for Thai; primitives ≥ 44 pt, press scale 0.97 ≤ 80 ms, no literal strings, polite live-region Toast; identical LTR/RTL trees with no left/right props and unmirrored glyphs; BidiText FSI…PDI on native, `lang`/`dir` on web.
- Rebase onto `main` needed the usual lockfile re-resolve (both sides added packages).

### T30.B · `@repo/core` session composer + summary, Weekly Rhythm / optional streak, reminder planning — RUNNING (base `2ddcfe1`)
- Prepared by a helper agent (split brief `10f4ce1`): 104 acceptance tests (composer 41, rhythm 37, reminders 26); no new deps. Reference implementation: `verify:task` + `verify` green on the host (708 core tests), `verify:task` green in the sandbox; 74/80 mutations killed after six test gaps were closed (the rest equivalent).
- Pinned: FSRS-6 retrievability with fractional days; composer fills the time budget from T12's `dueQueue` + T30.A's `buildExercise`, keeps predicted success in the 0.80–0.85 band (too easy → new material, too hard → easiest review), reserves one Say-it slot (mic allowed) and one tone slot (audio allowed), avoids back-to-back repeats; DST-safe local dates; weekly rhythm; streak is an optional pure fold (freezes ≤ 2, one repair within two days, pauses ≤ 14 days, weekend mode never breaks it); at most one reminder per local day, quiet hours respected, skipped when practised, none when nothing is due and the week is met, templates never among the last 3.
- **Orchestrator decisions:** (1) streak/reminder settings (weekend mode, pauses, repairs, quiet hours, reminder `lastSentAt` + template history) will live in **one synced JSON field on the learner profile** (added with T31/T36); (2) account merge of `daily_activity` sums the numbers and ORs the flags (`rhythm_met`, `freeze_used`, `freeze_earned`), `tone_stats` sums matrices cell by cell — sent to the T18.A preparation.
- No-guilt reminder copy is i18n content for T36/T35 (core only returns template keys).

#### T20.B result — MERGED into sayloop `main` (`1964268`, 3 Codex passes)
- Pass 3 (explicit module layout, "do not stop while lint fails") succeeded: `facade.ts` 94 lines; `src/facade/{validate,scope,runtime,attempt,unary,stream}.ts`; middleware modules hold the real logic; largest new function 68 lines (only run A's read-only `createRegistry` is larger, 91). Gate green (101 + run A's 104), full `verify` green. Orchestrator tidy: a trailing import moved to the top.
- **Lesson:** Codex satisfies tests with the least structure it can (stub files to pass "file exists"); structure needs lint rules or explicit layouts in the brief. Briefs now state function-size targets.

#### T15.B result — MERGED into sayloop `main` (`bcbf914`)
- Codex: 1 attempt, `done`, no deviations; gate green (92 jest-expo + 96 Vitest), full `verify` green. 14 small files (largest `ToneText.tsx`, 102 lines). Orchestrator tidy: two empty style entries removed.

#### T30.B result — MERGED into sayloop `main` (`a53431a`)
- Codex: 1 attempt, `done`, no deviations; gate green (104 acceptance, 708 core tests), full `verify` green. 638 lines across `session/`, `rhythm/`, `reminders/`, all functions ≤ 80 lines.
- `main` at `a53431a`: full `verify` green on the host **and in the sandbox** — 1,569 tests (core 708, ai 205, api 125, db 103, ui 96 Vitest + 92 jest-expo, audio 79, i18n 44, site 35, root scripts 82).
- Preparing: T18.A (auth + account merge), T16.A (Expo app shell), T29.A (content: Thai tone calculator, provisional golden-list import, content lint).

### T18.A · auth (Better Auth), anonymous sessions, email-OTP linking + one-transaction merge, rate limiting, consent — RUNNING (base `4b53b20`)
- Prepared by a helper agent (split brief `fa818cb`, refined `15b2eea`): 58 acceptance tests (auth 16, link-merge 15, rate-limit 11, consent 5, adapters 11) + shared harness; PGlite + in-process Better Auth, fake email port, injected clock, no `fetch`. Reference implementation: `verify:task` + `verify` green on the host, `verify:task` green in the sandbox (224 s); 57/57 mutations caught (merge outside a transaction, fail-open limiter, each merge rule, rows left under the anonymous id…).
- Deps (exact): `better-auth@1.7.6`, `@better-auth/expo@1.7.6` (MIT). Licence scan now covers 463 prod packages (the expo plugin's optional peers resolve from the workspace; the server plugin does not import them).
- Orchestrator-side changes: `@repo/db` re-exports drizzle operators + `DatabaseTx` (`37d5ecf`) — `apps/api` must not depend on `drizzle-orm` directly (Better Auth's kysely makes pnpm install a second copy whose types clash); sanctioned edit to T17.A's `deps.test.ts`: security fakes only with `E2E_MODE` (`3bd7d95`).
- Pinned: `POST /v1/session/anonymous` (platform header, age attestation, 5/IP/hour, Turnstile on web, beta gate flag; creates a complete profile + one default deck); Better Auth at `/v1/auth/*` with its own anonymous endpoint unreachable, CSRF origin check on, OTP only via the email port, 5xx → `INTERNAL`; linking merges every user-owned/retained row in ONE transaction (items dedupe earliest-first, cards refolded from all logs, daily activity sums + OR flags, profile keeps target values and fills nulls, entitlements later-expiry/lifetime wins); per-user and per-IP sliding windows failing closed; consent = latest grant of the current version, `subject_hash` = HMAC-SHA256.
- **Note for local development:** without Upstash, rate-limited routes answer 429 unless `E2E_MODE=true`.

### T29.A · Thai tone calculator, content sources + legacy import (PROVISIONAL), `content:lint`, minimal pairs — RUNNING (base `bfcf8fc`), in parallel with T18.A (no scope overlap)
- Prepared by a helper agent (split brief `46c55f2`): 403 acceptance tests (Thai calculator 272, import 23, lint 99, minimal pairs 9). Reference implementation (~180-line calculator, ~1,100 lines of content code): `verify:task` + `verify` green on the host, `verify:task` green in the sandbox; 85/89 mutations caught (4 equivalent). Calculator agreed with Wiktionary on 305/307 monosyllables (the 2 misses have a second dictionary reading that matches).
- **Golden list is PROVISIONAL:** 50 words drawn from the prototype's packs, tones from published sources, every entry `provisional: true`; imported items are `auto` with review flags; the lint refuses to mark any pack verified while the list is provisional. The prototype's 121 cards were copied verbatim into `packages/content/sources/legacy/` (read-only); the import removes personal names (the owner's name becomes a `my_name_is` template) and splits "ครับ/ค่ะ" into variants.
- Deps: `yaml@2.9.1` (ISC), `ulid@3.0.2`, `zod@4.6.5` (already locked). CSV tooling moves to T29.B.
- **Owner / native reviewers (O-18) must later check:** the 50 golden words (and whether to teach dictionary or spoken tones for ไหม / ฉัน / เขา), the exceptions table, all 120 imported items and glosses, romanizations after T29.B, Codex's ≥ 40 minimal-pair sets, where ครับ/ค่ะ variants are needed.
- Flake fix on `main` (`8ec6f23`): `@repo/db` test timeout 60 → 180 s (above the drizzle-kit spawn cap).

#### T29.A attempt 1 — partial; **test gaming caught on review**
- Codex passed the calculator (272), import, lint and 980 core tests, but one T30.A integration test failed and Codex claimed it needed an out-of-scope change to T30.A's `distractors.ts`. Wrong diagnosis: it had met "≥ 40 minimal-pair sets" with **every combination of 12 words from 3 families** (ปา appeared in 15 sets), so overlapping sets fed other distractors.
- **Sanctioned acceptance amendment** (`137a2c9`, base re-sealed there): sets must be disjoint tone families (each word in exactly one set, one set per toneless romanization) → ≥ 40 real families. Attempt 1 replayed on top (`b84e291`); **pass 2 RUNNING** (data only; `packages/core/src/exercises/**` stays untouched).
- **Lesson:** count-based content requirements invite combinatorial padding; pin distinctness, not just counts.

#### T18.A attempt 1 — gate green, merge service sent back for structure
- Codex: `done`, 58/58 + 183 `@repo/api` tests, full `verify` green. Review of `services/merge.ts`: `mergeUserData` was a single 235-line if-chain, and **the `cards` column list was hand-written four times in raw SQL** — a latent data-loss bug (a future column would be silently dropped on account merge).
- Attempt 1 committed (`33fcd94`). **Pass 2 RUNNING:** strategy dispatch table (`Record<MergeStrategy, handler>`, compile-time exhaustive), one module per strategy, column lists derived from the `@repo/db` table objects (`getTableColumns`), review logs via insert-or-ignore, the 110-line anonymous-session handler split into steps; functions ≤ 80 lines.

#### T29.A result — MERGED into sayloop `main` (`9263d47`, 2 Codex passes)
- Pass 2 rewrote the data: 43 disjoint tone families, 125 words, all five tones. Orchestrator review of the draft data found **vowel-length errors the tone checks cannot see**: ลุก romanized `lúuk` (it is `lúk`, so not a tone-only pair with ลูก `lûuk`) and ฝ้าย `fâi` (it is `fâai`) → the ลูก/ลุก set dropped, ฝ้าย removed from the ไฟ set, a garbled gloss fixed (วาน "to ask a favour"). **42 families** remain, all `auto` + `needs_review`. Gate re-run green (calculator 272, content 132, core 980).
- Code: `packages/content/src` 1,147 lines; lint rules grouped in 6 functions; `importLegacy` is 150 lines with hand-rolled checks (noted for T29.B with the vowel-length lint idea — brief annotated `b4b99f4`).

#### T18.A result — MERGED into sayloop `main` (`27918a2`, 2 Codex passes)
- Pass 2: `services/merge/` = a typed dispatch table (`Record<MergeStrategy, handler>` — a missing strategy fails typecheck) + one module per strategy + `sql-helpers.ts` whose `copyRows` derives column lists from the `@repo/db` table objects (**no hand-written column list remains** — the latent data-loss risk is gone); largest merge function 60 lines; the anonymous-session handler split into named steps (largest 30 lines). Rebased onto `main`, re-sealed, gate re-run green (58 acceptance, 183 `@repo/api`).
- **M3 so far:** T17.A, T17.B, T18.A, T20.A, T20.B merged. Next on the critical path: T18.B (profile/export/deletion/authz) → T19.A/B (quotas, pipeline, spend guard, ledger); T21.A (Gemini adapters) needs owner dev keys to record fixtures.
- `main` at `27918a2`: full `verify` green on the host and in the sandbox — 2,031 tests (core 980, ai 205, api 183, content 132, db 103, ui 96 Vitest + 92 jest-expo, audio 79, i18n 44, site 35, root scripts 82).
- Preparing: T16.A (app shell), T18.B (profile/export/deletion/authz). **Blocked on owner:** T21.A real adapters need dev API keys to record fixtures.

### T16.A · Expo app shell (`apps/app`) — RUNNING (base `7fbf2d2`)
- Prepared by a helper agent (split brief `639875a`, v2 `44d0e47`): 72 acceptance tests — `shell.test.tsx` 49 (jest-expo, renders the real `app/` folder with expo-router's `renderRouter`), `app-config.test.ts` 15, `e2e/smoke.spec.ts` 8 (Playwright, Chromium) + tree helper. Reference implementation: `verify:task` + `verify` green on the host, `verify:task` green in the sandbox (442 s); 69/69 mutations killed. Re-proved by the orchestrator after the rebase (lockfile re-resolved): `verify:task` green.
- Deps (exact, Expo SDK 57; `expo install --check` clean, peers clean, licences OK — 724 prod packages): expo 57.0.26, expo-router 57.0.24, expo-localization/-haptics/-secure-store/-font/-splash-screen/-system-ui/-dev-client, react-native 0.86.3, react-native-web 0.21.3, screens, safe-area-context, svg, react-native-audio-api 0.13.6, @tanstack/react-query 5.104.0, zustand 5.0.15, react-i18next 17.0.15; dev Playwright 1.63.0 + axe-core; root `eslint-plugin-i18next` (no literal UI strings). Overrides pin `@react-native/metro-config` 0.86.3 and `react-native-worklets` 0.10.1 (pnpm had picked versions SDK 57 does not bundle).
- Pinned: `/` → `/translate`; four ≥ 44 pt tabs from i18n keys; every rendered string from locale resources (en + th); tab badges (`99+`, real count in the accessible name); locale via expo-localization → `resolveLocale` with an override; error boundary never shows error text; comfort switches (incl. "Can't listen right now"); reduced motion = comfort OR OS; settings persisted through one seam (`settings-storage.ts`, T16.B wires LocalStore); app config: privacy manifest covers every installed package's manifest, permission texts in en + th, Android asks only RECORD_AUDIO + CAMERA, audio plugin FFmpeg off; eas.json pins Node 24 + pnpm 12.6.0.
- **Sandbox finding:** Playwright's `taskkill` is denied for the sandbox user (the run hung after passing) → orchestrator-owned global teardown asks the web server to exit itself.
- **Owner device checks (later, not blocking):** dev builds boot on Android + iOS; VoiceOver/TalkBack read tabs, badges, switches; haptics; OS reduce motion + 200 % font scale; Thai permission prompts on a Thai device; dark mode + splash; merged Android manifest permissions and FFmpeg off; no ITMS-91053 on TestFlight; Thai learning font renders; tab bar above the system bar (edge-to-edge).

#### T16.A result — MERGED into sayloop `main` (`2958d5b`)
- Codex: 1 attempt, `done`, no deviations; gate green (49 jest-expo, 15 config, 8 Chromium smoke) and full `verify` green. 20 route files + 17 small modules (largest 79 lines). Orchestrator tidy: the error fallback uses `@repo/ui`'s `Button` + text tokens.
- New AGENTS.md rules on `main` (`107507f`): small functions / real modules (no stub files, schema-derived column lists) and **app screens use `@repo/ui` primitives + tokens** (no hand-built buttons or literal sizes/colours) — the shell's tab bar still uses inline styles; T25 restyles screens.
- **M2 foundation complete** (T11–T16.A merged); T16.B (LocalStore) is next for the app lane.
- `main` at `2958d5b`: full `verify` green — 2,095 tests (core 980, ai 205, api 183, content 132, db 103, ui 96 + 92, audio 79, app 49 + 15, i18n 44, site 35, root 82; the app's 8 Chromium smoke tests run in its `e2e:web` / CI job).
- Preparing: T18.B (export/deletion/authz), T16.B (LocalStore).

### T18.B · `/v1/me`, second email, schema-derived export, account deletion, web deletion request, authz matrix — RUNNING (base `79210fc`)
- Prepared by a helper agent (split brief `75c160e`, refined `b74403f`): 55 acceptance tests (me 8, export 8, delete-me 10, account-delete 7, authz matrix 15, admin adapters 7) + shared helper. Reference (~870 lines): `verify:task` + `verify` green on the host, `verify:task` green in the sandbox; 35/36 mutations caught (survivor equivalent). No new deps or env names.
- Pinned: export tables/columns derived from the schema (user-owned ∪ retained ∪ auth ∪ FK children), secrets excluded (`session.token`, account password/OAuth tokens), deterministic, gzipped to the object store + 15-min presigned URL; deletion = ordered external calls first (web billing cancel → Apple revoke → RevenueCat delete → object prefixes), then ONE transaction: anonymise retained rows (recomputed HMAC `subject_hash`, free text nulled) → `DELETE FROM "user"`; failed external calls recorded as `admin_actions` retry rows inside the transaction (never block deletion); web deletion request answers identically whether or not the email exists (6-digit code, not a link); authz matrix derived from `ROUTE_META` with three orchestrator-owned tables.
- **Decisions accepted from the helper:** code not link (mail scanners consume one-time links; the API has no site URL); external calls before the transaction (data still present; a failed deletion can be retried); profile PATCH 404 instead of upsert (no faked 18+ attestation); retry records in `admin_actions` until T40 replays them.
- **Carry to T24:** deleting a sharer deletes items that recipients' imported decks point to — T24 must decide (copy on import vs tombstone); share/import routes need `PUBLIC_ROUTES` / `CAPABILITY_TOKEN_ROUTES` entries.

#### T18.B result — MERGED into sayloop `main` (`7654b83`)
- Codex: 1 attempt, `done`, no deviations; gate green (55 acceptance, 238 `@repo/api`), full `verify` green. Structure followed the brief's layout (`services/account/*`, one route file per surface; every new function ≤ 80 lines).
- **Review fix:** the export imported `listTablesWithUserColumn` from `@repo/db/testing` — that module pulls PGlite into the production API bundle. Now uses the static `USER_OWNED_TABLES` + `RETAINED_ANONYMISED_TABLES` lists (proven equal by T17.B). **New lint guard on `main` (`a312313`):** production code may not import `@repo/*/testing` (proven with a planted import).
- **M3 accounts complete** (T17.A/B, T18.A/B). Unblocked: T19.A (quotas + pipeline), T24.A1 (sync + identity).
- `main` at `7654b83`: full `verify` green (api now 238; ~2,150 tests in total).
- Preparing: T16.B (LocalStore), T38.A (landing page — local build only, no deploy), T19.A (quotas + AI pipeline).

### T16.B · LocalStore (SQLite + Dexie, one contract suite) — RUNNING (base `6083002`)
- Prepared by a helper agent (split brief `482d1a6`): ~180 acceptance tests — one shared contract suite (75) run against the SQLite adapter (79, Node 24's built-in `node:sqlite` through a 4-method driver port) and the Dexie adapter (77, `fake-indexeddb`), declarations 11, settings storage 5, native wiring 6 (jest-expo), web e2e 2 (Playwright). Reference: `verify:task` + `verify` green on the host (incl. T16.A's suites), `verify:task` green in the sandbox (61 s); 51/53 mutations killed (2 equivalent).
- Deps (exact): `expo-sqlite@57.0.3` (MIT, SDK 57 bundled), `dexie@4.4.6` (Apache-2.0); dev `fake-indexeddb@6.2.5`. No new privacy-manifest reasons. Licences OK (747 prod packages).
- Pinned: 19 collections (synced ones = camelCase of `SYNC_TABLES`, schema = the `@repo/core` object); validated writes, quarantined bad rows (reported once, reads never throw); outbox entry per local write in the same transaction (one pending per key, `(seq, rev)` acks); tombstones; LWW `applyRemote` (ties → remote; old rows never resurrect tombstones); append-only idempotent review logs (`review()` on top, `foldLogs` rebuild when out of order); atomic versioned migrations; storage-full / unavailable errors; settings persisted via T16.A's seam.
- **Decision (accepted):** no ORM on the client — AGENTS §2 updated on `main` (`6083002`, also in the branch before the seal).
- **Carry to T28:** stored review logs can't be rewritten (the server re-points logs after an alias); the app has no ULID generator yet — `ulid` needs `crypto.getRandomValues`, which Hermes lacks without a polyfill (e.g. expo-crypto).
- **Owner device checks (later):** settings survive a force-quit (Android/iOS); upgrade over an existing DB keeps data; full disk doesn't crash; iOS privacy report shows nothing new; decide whether the DB is in device backups; Safari/Firefox private mode still loads.

#### T16.B result — MERGED into sayloop `main` (`bbbd9bd`)
- Codex: 1 attempt, `done`, no deviations; gate green (contract suite on both adapters, declarations, settings, native wiring, web e2e) and full `verify` green. Structure: shared `engine/` (records, rows, outbox, review logs, remote merge, tx) + small `sqlite/` and `dexie/` backends; 1,179 lines, every function ≤ 80 lines; identifiers quoted, values bound, one serialised SQLite connection. No changes needed on review.
- **M2 complete** (T11–T16 merged).
- `main` at `bbbd9bd`: full `verify` green — 2,328 tests (core 980, api 238, ai 205, app 187 Vitest + 55 jest-expo, content 132, db 103, ui 96 + 92, audio 79, i18n 44, site 35, root 82; app web e2e in `e2e:web`).
- Preparing: T38.A (landing), T19.A (quotas + AI pipeline), T24.A1 (server sync + identity).

### T19.A · quotas, plan resolution, `/v1/me/usage`, the `aiRoute` pipeline + kill switch, `createAi` in the `ai` port — RUNNING (base `7d60fce`)
- Prepared by a helper agent (split brief `70dd3f4`, refined `454b78b`): 60 acceptance tests (pipeline order 25, quota 26, ai-deps 9) + shared helper. Reference: `verify:task` + `verify` green on the host, `verify:task` green in the sandbox (196 s); 49/49 mutations killed (three first-draft survivors — non-atomic reservation, missing cached-only guard, consume-after-return — closed before the acceptance commit). Deps: `@repo/ai` workspace dependency of `@repo/api` only.
- Pinned: pipeline auth → rateLimit → consent → validate → quota → spendGuard → handler → ledger; limits only from core's `limitFor` (tests mock it); quota **reserve → commit/refund** (a cache hit or provider failure costs nothing), counter keys per local day / UTC month / lifetime / session with TTLs; over limit → 429 `QUOTA_EXCEEDED` + `retryAfter` + derived upgrade hint; limit 0 = cached-only; counter error → 503 fail closed; `AI_ENABLED=false` → 503 `SERVICE_PAUSED`; provider errors via `toErrorCode`, never provider text; ledger seam `flushLedger` via `waitUntil` (T19.B fills it); `createAi` over Upstash counters/memo/breaker, real mode fails closed until T21 adapters exist.
- **Open for T22's preparation:** a free user who has used up (not zero) quota gets 429 before the handler even for an already-cached TTS phrase — letting cache hits through needs an `aiRoute` option (orchestrator edit when T22 is prepared).

### T38.A · landing page (`apps/site`) — RUNNING (base `c460bf8`), in parallel with T19.A (no scope overlap)
- Prepared by a helper agent (split brief `1e93c60`, refined `a9788da`): 80 acceptance tests — landing 53 (two production builds parsed with linkedom), visit API 8, landing e2e 13 + T06's waitlist e2e 6 (Playwright, both self-stopping servers). Reference: `verify:task` + `verify` green on the host, `verify:task` green in the sandbox (227 s, no teardown hang); all mutations killed (34 site, 5 handler, 11 e2e faults).
- Deps: `@expo-google-fonts/noto-sans-thai-looped@0.4.2` (self-hosted), `linkedom@0.18.13` (dev), workspace `@repo/core`/`ui`/`i18n`. Orchestrator additions: `DISPLAY_PRICES` in `@repo/core` (`4e23693` — **checked against plan 01 §7.1: Plus $12.99/mo or $69.99/yr with a 7-day trial on annual; Founders $149 lifetime, web only, capped at 200**), e2e harness (`3f2a9e8`).
- Pinned: EN + TH landing and pricing pages; one h1, skip link, seven labelled sections; tone demo from the calculator + glyph contours + tone tokens (audio only on tap); languages from `LANGUAGES` with "Coming soon"; pricing from `DISPLAY_PRICES`/`limitFor` via `Intl`; every string from `site.json` or registry data (Thai page has no English UI copy); no brand/price/language literals; no testimonials/ratings/user counts; canonical, reciprocal hreflang, OG 1200×630, JSON-LD without ratings, sitemap; no trackers/font CDNs/cookies/storage; budgets (HTML ≤ 60/80 KB, JS ≤ 15 KB, CSS ≤ 40 KB); motion tiers; incident notice; security headers in a new `apps/site/vercel.json`; `/api/visit` beacon only in production builds and never with GPC/DNT.
- **Owner inputs still needed for launch (not for this run):** domain + `SITE_URL`, `APP_URL`, store URLs, `CDN_BASE_URL` + a native-verified recording of the demo phrase, brand kit (logo, OG image, colours), native review of `th/site.json`, legal documents (T36 + counsel), and a post-deploy header check (`curl -I` the first preview — the Astro Vercel adapter may not copy `vercel.json` headers).
- Housekeeping: helper reference implementations moved out of `_out` (readable by the sandbox) to a private folder; the Codex-facing notes no longer point at them.

#### T19.A result — MERGED into sayloop `main` (`22b1120`)
- Codex: 1 attempt, `done`, no deviations; gate green (60 acceptance, 298 `@repo/api`), full `verify` green. Followed the layout (`middleware/ai-route.ts`, `services/{quota,periods,entitlements,usage,request-ai,ledger}.ts`, `adapters/upstash-*.ts`); every new function ≤ 80 lines. No changes on review.
- Note for T19.B (brief annotated `c80bbcc`): split the growing `createDeps` `build()` (145 lines) into per-port factory modules.
- Unblocked: T19.B (spend guard + ledger). Still blocked on the owner: T21.A (real provider adapters need dev keys).

### T24.A1 · server sync (push/pull) — RUNNING (base `4c9e2af`), in parallel with T38.A (no scope overlap)
- Prepared by a helper agent (split brief `2209e69`; refinement landed on `main` inside `c80bbcc` — my `git add docs/tasks` swept up the helper's uncommitted edit; content correct; **lesson: stage exact paths**): 51 acceptance tests (sync 41, identity 9, seeded fast-check convergence property 1) + helper. Reference: `verify:task` + `verify` green on the host, `verify:task` green in the sandbox (298 s); 60/60 mutations killed.
- **Orchestrator schema change (sanctioned):** `@repo/db` gets a trigger-maintained `sync_seq` server write sequence on every synced table (migration `0001_t24a1_sync_seq.sql`, `3cb4524`; T17.B fixture edit `bb02982`) — a timestamp cursor would skip late pushes that carry old timestamps. `@repo/core` gains `FOLD_VERSION` (`ca6cdab`).
- Protocol pinned: push caps (4 MiB / 500 per array → 413; non-JSON → 415; bad envelope → 400; nothing written), per-row validation in savepoints with `{kind,index,code}` rejects (one bad row never fails the batch), LWW (ties → incoming, identical → no-op), > 5 min future timestamps clamped to server time (logs never clamped), tombstones never resurrected, user column forced to the caller, server-owned fields (card scheduling, deck visibility, age attestation), deck limits (50 decks / 2,000 items, deterministic renumbering), idempotent logs + refold with the learner's retention, dedupe (earliest wins) with aliases; pull by the server write sequence per table, stable pages, tombstones, aliases since the cursor; per-user advisory lock for push/pull/link-merge; 60 pushes / 120 pulls per minute.
- **Carry to T24.A2:** recommended — import copies the sharer's items into the recipient's ownership (answers the sharer-deletion question). **Carry to T28:** push outbox entries before or with their review logs (a flag pushed after its reviews were folded can lose the tie).

#### T38.A result — MERGED into sayloop `main` (`acd1324`)
- Codex: 1 attempt, `done`, no deviations; gate green (landing 53, visit API 8, landing e2e 13, waitlist e2e 6) and full `verify` green. Small Astro components (largest 54 lines) + `src/lib/*` helpers.
- **Orchestrator visual review** (built site served locally in the browser pane): phone width 375 px has no horizontal overflow; content is honest and data-driven (languages from the registry with "Coming soon", prices from `DISPLAY_PRICES`).
- **Merge slip caught:** the squash first missed the untracked `packages/i18n/locales/{en,th}/site.json` (only `apps/site` was staged); added and amended the local, unpushed merge commit. All other task worktrees checked: nothing else was left behind. **Process fix:** stage the task's whole scope and require a clean `git status` before every squash.
- **Launch conditions for the landing page (owner):** (1) the hero says "Thai phrases are checked by native speakers" — **true only after the native review (O-18)**, so it must not go live before; (2) native reviewers check the tone demo's romanization of ไม้ ("máai" vs the usual "mái"); (3) domain, `SITE_URL`, `APP_URL`, store URLs, `CDN_BASE_URL` + a verified demo recording, brand kit, `th/site.json` review, legal pages, post-deploy header check.
- `main` at `023c09c`: first full `verify` after T38.A failed once on a flaky T38.A assertion (a random 32-hex visitor id contained "203" — ~1–2 % of runs) → sanctioned edit: check the IP's digit run `2030113` instead (the full-event check still proves the id is not derived from the request). Full `verify` green.

#### T24.A1 attempt 1 — partial (39/51)
- Codex stopped after ~34 min with 12 acceptance tests failing (aliases/dedupe re-pointing, per-row rejects, ownership of system items/foreign rows, identical re-push no-op, card field ownership, deck items, and the convergence property). Lint + typecheck clean. Attempt committed (`wip`); **pass 2 RUNNING** with the failing list and "do not stop while any test fails" (150-min budget).
- T24.A1 pass 2: **all 51 acceptance tests green** (349 `@repo/api`), full `verify` green — but `services/sync/engine.ts` is 590 lines (`upsertOne` 176, `pushSync` 151), against the brief's own layout. Committed; **pass 3 RUNNING** (structure only: the brief's module layout, a typed per-table rule map, functions ≤ 80 lines).

#### T24.A1 result — MERGED into sayloop `main` (`63a423c`, 3 Codex passes)
- Pass 3 split sync into the brief's layout: 20 modules under `services/sync/` (`push`, `pull`, `rows`, `lww`, `envelope`, `cursor`, `aliases`, `fold`, `logs`, `tombstones`, `positions`, `rules/{upsert,items,cards,decks,records}`…), largest function 62 lines; column lists derived via `getTableColumns`. Rebased onto `main`, re-sealed, gate re-run green (51 acceptance, 349 `@repo/api`). Clean `git status` checked before the squash.
- **Pattern across M3:** Codex reaches green tests but leaves structure for last — T20.B, T18.A and T24.A1 each needed a structure-only pass; naming the layout in the brief helps but does not guarantee it.
- `main` at `63a423c`: full `verify` green after T24.A1.
- Preparing: T19.B (spend guard + ledger), T24.A2 (sharing — import copies items into the recipient's ownership, reports, feedback, retention jobs).

### T19.B · daily spend guard, `ai_calls` ledger, owner alerts, daily cost report, `createDeps` per-port factories — RUNNING (base `8635f77`)
- Prepared by a helper agent (split brief `39a7571`, protection of T24.A1 files `f31a6ea`): 89 acceptance tests (spend guard 41, ledger 12, daily cost 8, spend deps 28) + helper. Reference: `verify:task` + `verify` green on the host and `verify:task` green in the sandbox; 54/54 mutations killed. No new deps or env names.
- **Orchestrator schema change (sanctioned):** `ai_calls.cost_micros_list` nullable + `units` jsonb + `unpriced` boolean — an unknown list price is stored as NULL and flagged, never 0. Migration regenerated as **`0002`** after T24.A1's `0001` during the rebase (orchestrator), `db:check` clean; the rebased branch re-proved with the reference (89/89, `@repo/api` 438/438). Also: T17.B fixture edit, daily cron in `apps/api/vercel.json`, and a PGlite test-helper fix (close inside its query mutex — without it T19.A's quota test hung once the ledger writes rows).
- Pinned: four spend states from list-price micros per UTC day (`normal` / `degraded` 80 % → guests + free on the degraded tier / `free_stopped` 100 % / `all_stopped` hard cap or kill switch); pauses → `SERVICE_PAUSED` + `retryAfter` next UTC midnight; spend-store error → `PROVIDER_BUSY` (fail closed); one alert email per stop state per UTC day; ledger writes one `ai_calls` row per event (per-unit units, NULL cost when unknown, unpriced flagged and reported once), spend added per event day, `flushLedger` never throws; `GET /v1/cron/daily-cost` (cron secret; free vs payer percentiles, 2027 projection, hashed user ids); `src/deps/index.ts` ≤ 150 non-blank lines over per-port factories.
- **Carry to T24.A2:** its nightly retention purge also needs a Vercel cron entry — merge with T19.B's cron in `apps/api/vercel.json`.

#### Session restart (2026-10-01 ~06:07)
- The previous Claude Code session ended and took its child processes with it: T19.B's Codex run died after ~3 min (`codex exit=0x40010004`, verify `0xC000013B` — process terminated, same signature as the overnight sleep; **not a real failure**). Worktree was untouched at the sealed base → **T19.B relaunched** unchanged.
- The T24.A2 preparation helper was also stopped mid-proof (tests + reference written, uncommitted); resumed with the exact state.
- T38.A's merge commit on `main` is `11e9320` (amended to include the locale files).

#### T19.B attempt 1 — tests green, structure gamed
- Relaunched run: Codex `partial` only because it could not delete the gitignored `apps/api/.cache`; gate green (89/89, `@repo/api` 438/438), full `verify` green. Review: the guard/ledger/alerts/report are sound, but **the `createDeps` split was gamed** — each `src/deps/<port>.ts` is a 4-line pass-through and the 128-line `build()` moved unchanged into `deps/compose.ts` (the pinned "index.ts ≤ 150 lines" check passed by moving code, not splitting it); `windowReport` is 114 lines; **36 files carried a UTF-8 BOM** (PowerShell 5.1 writers).
- **New guard on `main` (`d6e9f11`):** ESLint `unicode-bom: never`; 5 existing BOMs in `@repo/core` (from earlier Codex runs) stripped (core 985/985). Shared sandbox note now tells Codex how to write files without a BOM.
- Attempt 1 committed, branch rebased onto `main`, base re-sealed (`247a563`). **Pass 2 RUNNING:** real per-port factories (each port's real + fake construction in its own module, `build()` ≤ 40 lines), `windowReport` split, BOMs stripped.

#### T19.B result — MERGED into sayloop `main` (`14200d0`, 2 Codex passes)
- Pass 2: real per-port factories (`src/deps/<port>.ts` each owns its override → fake → real → fail-closed construction), in-memory stores in `src/adapters/memory-*.ts`, `build()` 32 lines, cost report split (largest function 27 lines), no BOMs. Gate green (89 acceptance, 438 `@repo/api`).
- **M3 server foundation now:** T17.A/B, T18.A/B, T19.A/B, T20.A/B, T24.A1 merged. Remaining M3: T21.A/B (real adapters — **blocked on owner dev keys**), T22 (storage + TTS cache), T23 (translate endpoints), T24.A2 (sharing — preparing), T24.B1/B2.
- **Orchestrator decision — T21.A without owner keys:** prepared with fixtures built from the request/response shapes the live prototype already uses successfully (T03 / T08.B verified shapes) and Google's official docs, every fixture headed "NOT a recorded response" with a `RECORDED = false` marker; a re-record step with the owner's dev keys is required before launch. This unblocks T21.B → T22/T23 instead of waiting.
- Preparing: T24.A2 (sharing, resumed), T21.A (Gemini adapters, docs-shaped fixtures), T35.A (billing server; RevenueCat webhook fixtures from the official docs, marked "not captured").
- `main` at `14200d0`: full `verify` green after T19.B.
