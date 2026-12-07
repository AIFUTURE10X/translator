---
id: "T39"
title: "Web PWA shell — service worker (hashed app-shell precache, offline cold start, read-only audio cache, no error caching), update prompt, web manifest + PNG/maskable/apple-touch icons, install guidance, beta invite gate"
milestone: "M8"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "app"
size: "M"
depends_on: ["T31.B2", "T25", "T40"]
scope_paths: ["apps/app/scripts/build-sw.mjs", "apps/app/scripts/test/**", "apps/app/src/pwa/**", "apps/app/src/features/{install,beta-gate}/**", "apps/app/public/manifest.webmanifest", "apps/app/assets/pwa/** (read-only: orchestrator/brand-kit PNGs)", "apps/app/test/pwa/**", "apps/app/e2e/{pwa-offline,pwa-update,beta-gate}.spec.ts", "apps/app/package.json (scripts only)", "packages/i18n/locales/en/pwa.json", "packages/i18n/locales/th/pwa.json"]
acceptance_tests: ["apps/app/test/pwa/sw-routing.test.ts", "apps/app/test/pwa/precache.test.ts", "apps/app/test/pwa/manifest.test.ts", "apps/app/e2e/pwa-offline.spec.ts", "apps/app/e2e/pwa-update.spec.ts", "apps/app/e2e/beta-gate.spec.ts"]
preinstalled_deps: []  # hand-rolled service worker; no Workbox
owner_inputs: "brand-kit icons (O-33) — placeholder PNGs until then"
---

# T39 · Web PWA shell

## Goal
The web paid beta is the first channel and it targets travellers, so the web app must **start offline from a cold reload**, keep pack audio available without breaking the audio cache's LRU/pinning, never serve cached error pages, tell the user when an update is ready (no half-old/half-new app), install cleanly (PNG, maskable and Apple touch icons; install guidance on Android and iOS), and gate the beta behind invite codes.

## Prepare (orchestrator)
Placeholder PWA icons (PNG 180/192/512 and a maskable 512) are committed to `apps/app/assets/pwa/` before sealing. Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T39 -Repo C:\Projects\sayloop -Base main
```

## Context (read first)
- `expo export -p web` produces a plain SPA; without a service worker a cold reload offline shows nothing, even though packs are downloaded (OR-01/OR-02). The prototype's SW had no precache, cached error responses and had no update flow [FE][QA] — don't repeat those.
- The web **`AudioCache`** (T25) owns the Cache Storage bucket `sayloop-audio-v1` and its LocalStore index (LRU 200 MB, pinning for offline packs). The service worker may **read** that bucket to answer CDN audio requests but **never writes to it** (writes only through `AudioCache`, so the index stays true).
- Packs' JSON is stored by the download manager in LocalStore (T31.B2); API responses are never cached by the SW.
- iOS: Home Screen web apps work in the EU (Apple reversed its 2024 plan); there is no install prompt on iOS — show "Share → Add to Home Screen" guidance. Background audio and push are limited on iOS web (documented in the install card, not solved here).
- Beta gate: when the server flag `beta_gate` is on (T40), the web app asks for an invite code before onboarding; `POST /v1/beta/redeem { code }` (T40) returns a signed token that the session request carries (`x-beta-token`). Native builds are gated by TestFlight/Play testing instead.

## Depends on
T31.B2 (downloads and pinned audio), T25 (AudioCache, API client), T40 (beta redeem route and flag).

## Scope (build exactly this)
1. **`scripts/build-sw.mjs`** (runs after `expo export -p web`; wired into the app's `export:web` script): reads `dist/`, builds the precache list of **hashed** shell files (entry HTML, JS/CSS bundles, fonts, icons, manifest) with a content-hash `CACHE_VERSION`, and writes `dist/sw.js` from `src/pwa/sw-template.ts` (compiled) plus registration and head tags in `dist/index.html` (`<link rel="manifest">`, `apple-touch-icon`, `theme-color`, `apple-mobile-web-app-capable`) — patching the exported HTML is the supported path for `web.output: "single"` (verify for the pinned SDK).
2. **Service worker** (`src/pwa/sw-template.ts`, logic in pure functions in `src/pwa/routing.ts` for tests):
   - install: precache the shell into `shell-<CACHE_VERSION>`; activate: delete old `shell-*` caches only; **no `skipWaiting` on install**.
   - navigation requests → network-first with a 3 s timeout, fall back to the cached shell HTML (SPA) — so an offline cold reload renders the app.
   - hashed shell assets → cache-first.
   - `GET https://cdn.<domain>/tts/v1/*.mp3` → answer from `sayloop-audio-v1` if present (read-only), else network (not stored by the SW).
   - API origin, non-GET, `Range` requests, opaque responses and **any non-2xx response → never cached**; errors pass through.
3. **Update flow** (`src/pwa/register.ts`): register `/sw.js` in production web builds only; when a new worker is `installed` while a controller exists, show a toast "Update available — Reload" (never mid-session or during audio); on accept, `postMessage({ type: 'SKIP_WAITING' })` → `controllerchange` → reload once.
4. **Web manifest** `public/manifest.webmanifest`: `id`, `name`/`short_name` from `BRAND`, `start_url: "/?source=pwa"`, `scope`, `display: "standalone"`, theme/background colours from `@repo/ui` tokens, `lang`, `categories: ["education","travel"]`, icons **PNG 192 and 512 (`any`) + 512 (`maskable`, separate entry)**, `shortcuts` (Translate, Review); `apple-touch-icon` 180 PNG. Icons come from `assets/pwa/` (orchestrator placeholders; the brand kit replaces them).
5. **Install guidance** (`features/install/`, shown in Me and after the 3rd session on web only): Android/desktop Chrome → `beforeinstallprompt` button; iOS Safari → illustrated "Share → Add to Home Screen" steps; hidden in standalone mode (`display-mode: standalone` / `navigator.standalone`).
6. **Beta gate** (`features/beta-gate/`, web only): if `GET /v1/config/public` reports `betaGate: true` and no stored beta token, show the invite-code screen before onboarding → `POST /v1/beta/redeem` → store the token (LocalStore) → the API client sends `x-beta-token` on `session/anonymous`; a `?invite=<code>` URL pre-fills it; `?wl=<id>` (waitlist link) is passed on for analytics aliasing (T36.B2).

## Out of scope
Native builds, web push, background sync, pack JSON caching (LocalStore already), the landing site's own caching (static CDN).

## Acceptance criteria
- [ ] `sw-routing.test.ts`: the routing function returns cache-first for hashed assets, network-first-with-fallback for navigations, read-only audio-bucket lookup for CDN MP3s, and passthrough for API, non-GET, Range and opaque requests; a 404/500 response is never put in any cache.
- [ ] `precache.test.ts`: given a fixture `dist/` tree, the precache list contains exactly the hashed shell files + index + manifest + icons, and `CACHE_VERSION` changes when any shell file changes.
- [ ] `manifest.test.ts`: required members present; PNG 192/512 `any` and a separate 512 `maskable`; apple-touch-icon 180 linked in the patched HTML; theme colour equals the token.
- [ ] `pwa-offline.spec.ts` (Chromium): load online → download the fixture pack → `setOffline(true)` → **reload** → the app shell renders and **a full Daily session completes**; the SW never wrote to `sayloop-audio-v1` (entry count unchanged by SW; AudioCache index consistent).
- [ ] `pwa-update.spec.ts`: serve build v1, then v2 → the update toast appears (not during an active session) → accepting reloads into v2 exactly once; no mixed-version asset errors in the console.
- [ ] `beta-gate.spec.ts`: with the flag on, onboarding is unreachable until a valid code is redeemed; an invalid code shows a friendly error; `?invite=` pre-fills; the session request carries `x-beta-token`.
- [ ] Lighthouse PWA "installable" passes (orchestrator runs it with T37.A's config); `pnpm verify:task T39` passes.

## Verification commands
```powershell
pnpm --filter @repo/app test -- pwa
pnpm e2e:web -- pwa-offline.spec.ts pwa-update.spec.ts beta-gate.spec.ts
pnpm verify:task T39
```

## Owner inputs needed
Brand-kit icons (O-33). DC3 checks install on Android Chrome and iOS Safari and an airplane-mode cold start on both.

## Pitfalls
- Never `skipWaiting()` automatically — that is how the prototype mixed old HTML with new JS.
- Keep the SW free of app logic; test the routing as pure functions.
- Service workers need HTTPS (or localhost) — the e2e server uses localhost.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T39"`).
