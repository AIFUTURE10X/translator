---
id: "T25"
title: "App API client, lazy attested session bootstrap, platform audio adapters, device audio cache, the app-wide AudioController, and the e2e API server with seed plugins"
milestone: "M4"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "app (+ apps/api e2e harness files)"
size: "M"
depends_on: ["T14", "T16.B", "T17.A", "T18.B", "T22"]
scope_paths: ["apps/app/src/api/**", "apps/app/src/platform/{audioContext,fetchStream,clipPlayer,audioCache,earconPlayer,session,turnstile}*.{ts,tsx}", "apps/app/src/providers/{AudioProvider,SessionProvider,FeelProvider}.tsx", "apps/app/app/__dev/audio-lab.tsx", "apps/app/test/{api,audio}/**", "apps/app/e2e/audio.spec.ts", "apps/app/e2e/helpers/**", "apps/app/playwright.config.ts", "apps/app/package.json (scripts only)", "apps/api/src/server-e2e.ts", "apps/api/test/e2e-seeds/core.ts", "apps/api/package.json (scripts only)", "packages/i18n/locales/en/client.json", "packages/i18n/locales/th/client.json"]
acceptance_tests: ["apps/app/test/api/client.test.ts", "apps/app/test/api/session.test.tsx", "apps/app/test/audio/speech-source.test.ts", "apps/app/test/audio/audio-cache.test.ts", "apps/app/e2e/audio.spec.ts"]
preinstalled_deps: ["react-native-audio-api", "expo-audio", "expo-file-system", "hono (client; type-only AppType)"]  # into @repo/app; the orchestrator also adds "@repo/api": "workspace:*" as a devDependency
owner_inputs: "none (ADR 0002 decides the native recorder/audio library — already recorded)"
---

# T25 · App client and audio adapters

## Goal
Connect the app to the API safely (typed client, friendly error codes, a guest session created **only after the 18+ attestation**) and give it **one** AudioController wired to real platform audio: streamed TTS on web (`window.AudioContext`) and native (`react-native-audio-api` via `expo/fetch`), cached replays from a device audio cache, and earcons that never overlap speech. Also provide the **e2e API server** every later Playwright spec uses, extensible through per-feature seed files.

## Prepare (orchestrator)
`-Deps "<list, pinned>" -DepsFilter "@repo/app"`; add `"@repo/api": "workspace:*"` to `apps/app` devDependencies in the same deps commit; acceptance tests; seal; run. Playwright browsers are installed outside the sandbox. If T01 found loopback blocked, Codex runs `verify:task --no-e2e` and the orchestrator runs `audio.spec.ts`.

## Context (read first)
- Plan `04-architecture.md` §1.4 (platform matrix), §5.2 (envelope/codes, NDJSON), §8 (cache, `{done:true,url}`), §10 (guests are real users, created after attestation), §15.1 (U-spec subset in Playwright); `03-experience-design.md` §5 step 1 (age gate first); ADR 0002 (native audio choice and fallback A/B if G0 required it).
- `@repo/audio`: `Player`, `createAudioController`, ports. `@repo/ui`: `createFeel`, earcon assets. `@repo/i18n`: error messages (your own `client` namespace for new strings).
- API routes that exist now: session (T18.A), consents (T18.A), me (T18.B), tts (T22). **Unlock the web AudioContext synchronously inside the tap handler** (`controller.prime()` before any `await`).

## Depends on
T14 (controller), T16.B (shell, LocalStore), T17.A (API types, `createApp`), T18.B (session/consents/me routes), T22 (`/v1/tts`).

## Scope (build exactly this)
1. **API client** `src/api/client.ts`: Hono RPC `hc<AppType>` (**type-only** import from `@repo/api`); base URL `EXPO_PUBLIC_API_URL`; 15 s timeout combined with caller signals; one retry for idempotent GETs; parse envelope; non-JSON or network failure → typed `ApiError` (`PROVIDER_BUSY` for 5xx/HTML, `offline` for network); `errorMessage(code, t)` via i18n; the last 5 `requestId`s kept in memory for the support "details" row and Help & feedback (T36.B1). Auth: bearer token from `secureStore` on native; cookies (`credentials: 'include'`) on web.
2. **Session bootstrap** `SessionProvider` — **lazy**: it never calls the API on its own. `ensureSession({ ageAttested: true })` (called by onboarding after the 18+ answer, T36.A, and by the API client when a token already exists) creates the anonymous session (web: Turnstile token from `platform/turnstile.web.tsx`; native: `x-client-platform` header), stores `{ token, userId, defaultDeckId }`, exposes `useSession()`; `resetSession()` for account deletion; `onLinked({ previousUserId, userId })` swaps ids.
3. **Audio adapters** (`src/platform/`): `audioContext.web.ts` / `.native.ts` (context factory + synchronous `prime`), `fetchStream.web.ts` / `.native.ts` (`expo/fetch` streaming body on native), `clipPlayer.web.ts` (`HTMLAudioElement`, `preservesPitch = true`) / `.native.ts` (`expo-audio`), `audioCache.web.ts` (Cache Storage bucket **`sayloop-audio-v1`** — the only writer to that bucket; the web service worker (T39) may serve from it but never writes) / `.native.ts` (`expo-file-system` `audio/<hash>.mp3`) — both keep an index in LocalStore `audioIndex` with **LRU eviction at 200 MB** (configurable) and **pinning** (pinned entries never evicted); quota errors → `StorageFullError` → evict then retry once; `earconPlayer` from `@repo/ui` assets.
4. **SpeechSource** `src/api/speech-source.ts`: `cachedUrl(req)` checks the device cache index, then asks `/v1/tts` (non-stream) only if the server reports a hit; `stream(req, signal)` posts `/v1/tts {stream:true}`; JSON `{url}` (server hit) → URL playback; NDJSON feeds the Player; the final `{done:true, url}` is recorded in the cache index; partial streams never recorded. `QUOTA_EXCEEDED` with `tts_guest` surfaces as a typed "link your account to hear new phrases" state.
5. **Providers:** `AudioProvider` creates exactly one controller per app (`useAudioController()`); `FeelProvider` routes earcon requests to `controller.requestEarcon`.
6. **Audio lab** `app/__dev/audio-lab.tsx`, enabled only when `EXPO_PUBLIC_E2E=1`: Play / Stop / Clear / Replay / Voice change / Auto-play toggle, and a controller-state readout (for Playwright).
7. **E2E API server** `apps/api/src/server-e2e.ts` + script `dev:e2e`: the real `createApp` with fake AI (`AI_PROVIDER_MODE=fake`), in-memory PGlite, memory Redis/R2; when `E2E_MODE=1` it loads every `apps/api/test/e2e-seeds/*.ts` module, each exporting `register(app, deps)` for **test-only routes under `/__e2e/*`** and seed data. `e2e-seeds/core.ts` provides `/__e2e/session` (an attested user with `ai_processing` + `voice_processing` granted; returns a token) and `/__e2e/rowcount?userId=` (counts per user-owned table; used by T36's deletion and "No at 18+" tests). Later tasks add their own seed files, never edit this server.
8. **Playwright config** (`apps/app/playwright.config.ts`): `webServer` is an array — the e2e API (`pnpm --filter @repo/api dev:e2e`, env `E2E_MODE=1`, port 8787) and the web export; env (`EXPO_PUBLIC_E2E=1`, `EXPO_PUBLIC_API_URL`, `EXPO_OFFLINE=1`, `EXPO_NO_TELEMETRY=1`) set in `webServer.env`; Chromium launched with `--autoplay-policy=no-user-gesture-required` for tests only.

## Out of scope
Screens (T26+), recorder (T27), sync engine (T28.A), onboarding (T36.A), service worker (T39).

## Acceptance criteria
- [ ] Client: every core error code maps to a non-empty `en` and `th` message; an HTML 502 → `PROVIDER_BUSY` message (never "Unexpected token"); network failure → `offline`; timeout honoured; bearer header on native, `credentials: 'include'` on web; last 5 request ids retained.
- [ ] Session (`session.test.tsx`): mounting the provider makes **zero** requests; `ensureSession({ageAttested:true})` creates one session and stores `defaultDeckId`; a second call reuses it; `onLinked` swaps ids; `resetSession` clears secure storage.
- [ ] SpeechSource: device-cache hit → zero network; server hit → URL playback, no stream; miss → stream then index updated with the final URL; aborted stream → index untouched; guest miss → typed `tts_guest` state.
- [ ] Audio cache: LRU evicts least-recently-used unpinned entries past the cap; pinned entries survive; quota error → evict + retry once.
- [ ] Playwright (Chromium + WebKit, audio lab, e2e API with `/__e2e/session`): **U1** audio starts before the stream completes and **replay makes zero `/v1/tts` requests**; **U2** Clear aborts the in-flight request; **U14** during a replay the Stop button stays visible until playback ends.
- [ ] Exactly one AudioController instance exists app-wide.
- [ ] `pnpm verify:task T25` passes.

## Verification commands
```powershell
pnpm --filter @repo/app test -- api audio
pnpm e2e:web -- audio.spec.ts
pnpm verify:task T25
```

## Owner inputs needed
None. Device verification of native streaming happens at DC1.

## Pitfalls
- Production code must still `prime()` in the gesture even though tests relax autoplay.
- `hc` type import must stay type-only so the API's server code never enters the app bundle.
- On native, keep the fallback (ADR 0002) behind the same `SpeechSource` interface.
- `/__e2e/*` routes exist only when `E2E_MODE=1` in the e2e server — never in `src/index.ts`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T25"`).
