---
id: "T16"
title: "Expo app shell (tabs, providers, platform ports, badges store, store-compliant app config, web e2e harness) and the LocalStore port (Dexie + SQLite) with every MVP collection"
milestone: "M2"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "app"
size: "M+split"
depends_on: ["T11.B", "T15.B", "T15.C"]
scope_paths: ["apps/app/app/**", "apps/app/src/**", "apps/app/test/**", "apps/app/e2e/**", "apps/app/scripts/**", "apps/app/app.config.ts", "apps/app/eas.json", "apps/app/playwright.config.ts", "apps/app/jest.config.js", "apps/app/assets/**", "apps/app/package.json (scripts only)", ".github/workflows/ci.yml (e2e job only)", "eslint.config.mjs (i18n rule only)", "packages/i18n/locales/en/shell.json", "packages/i18n/locales/th/shell.json"]
acceptance_tests: ["apps/app/test/shell.test.tsx", "apps/app/test/app-config.test.ts", "apps/app/test/localstore/contract.dexie.test.ts", "apps/app/test/localstore/contract.sqlite.test.ts", "apps/app/e2e/smoke.spec.ts"]
preinstalled_deps: ["expo (SDK per D43)", "expo-router", "react-native-web", "react-dom", "@tanstack/react-query", "zustand", "expo-haptics", "expo-secure-store", "expo-sqlite", "drizzle-orm@0.45.x", "dexie", "fake-indexeddb", "better-sqlite3 (only if node:sqlite is unavailable)", "expo-localization", "react-native-audio-api (config plugin only here)", "jest-expo", "@testing-library/react-native", "@playwright/test", "@axe-core/playwright", "eslint-plugin-i18next"]
owner_inputs: "none (EAS project id optional)"
---

# T16 · App shell and LocalStore

## Goal
Stand up the universal Expo app (iOS, Android, web) with the final navigation skeleton, providers, **platform ports**, a tab-badge store (so later tasks never edit the tab layout), a **store-compliant app config** (privacy manifest, localised permission strings, export-compliance flag, Android permissions, FFmpeg disabled), a web e2e harness that runs on Windows, and the **LocalStore port** with Dexie (web) and SQLite (native) adapters proven equivalent by **one shared contract suite** and declaring **every MVP collection up front**.

## Prepare (orchestrator)
Scaffold `apps/app/{package.json (@repo/app; scripts start, dev, web, test, e2e, export:web, lint, typecheck), tsconfig.json}` → `-Deps "<list, pinned>" -DepsFilter "@repo/app"` → `npx playwright install chromium webkit` (outside the sandbox) → acceptance tests → seal → run. Root scripts (`e2e:web`, `dev:app`, `dev:web`) already delegate to `@repo/app` since T10; `better-sqlite3`'s install script is already allowed by T10's `onlyBuiltDependencies`.

## Context (read first)
- Plan `03-experience-design.md` §3 (tabs and routes), §8–§9 (a11y, i18n, RTL readiness); `04-architecture.md` §1.4 (platform matrix), §3 (layout: platform code only in `src/platform/*.web.ts|*.native.ts`; generated shared files), §10 (sync, guests sync too), §13 (FFmpeg disabled), §15 (tests); decision D43 (Expo SDK, ADR 0008); `docs/codex/sandbox.md` (loopback/Chromium policy — use `--no-e2e` if blocked).
- `AGENTS.md` §6: thin UI, logic in packages, strings via your own i18n namespace (`shell`), tokens via `@repo/ui`, feedback via `FeelEvent`.
- ADR 0002 (from T07) says which native recorder/audio library is used; keep ports compatible.

## Depends on
T11.B (schemas), T15.B (primitives), T15.C (i18n).

## Run A — shell
1. `apps/app` Expo Router with `app/(tabs)/{translate,learn,speak,me}.tsx` and route stubs `onboarding/index`, `review/[sessionId]`, `deck/[id]`, `card/[itemId]`, `scene/[id]`, `scene/[id]/recap`, `tone-duel`, `paywall`, `settings/index`, `help`, `import/prototype`, `share/[token]`, `blocked` — each renders a titled placeholder from the `shell` namespace.
2. `app/(tabs)/_layout.tsx` reads badge counts from **`src/stores/badges.ts` (`useTabBadges`)**; features set counts through the store (no later task edits the layout for a badge).
3. Providers: `ThemeProvider`, `I18nProvider` (device locale → `en`/`th`; `pseudo`/`pseudo-rtl` selectable in dev), `QueryClientProvider`, `ErrorBoundary` (friendly fallback → `Reporter` port), `FeelProvider` (wires `createFeel` to the haptics port and a no-op earcon requester until T25), `SettingsStore` (Zustand; Comfort settings: largeText, reduceMotion, haptics, sounds, audioAllowed; persisted via LocalStore).
4. `src/platform/` ports + adapters: `haptics.native.ts` / `haptics.web.ts` (no-op; optional `navigator.vibrate`), `secureStore.native.ts` / `.web.ts`, `storagePersist.web.ts` (`navigator.storage.persist()` once), `reporter.ts` (console until T36.B2).
5. **`app.config.ts`** reading `BRAND` from `@repo/core`:
   - iOS: `ios.supportsTablet: false` (decision in T37's store checklist; iPad would require iPad screenshots and review), `infoPlist.ITSAppUsesNonExemptEncryption: false`, **privacy manifest** (`ios.privacyManifests`: required-reason API declarations for the APIs the app and its SDKs use — UserDefaults, file timestamp, system boot time, disk space; verify the list against the installed Expo SDK's docs; ITMS-91053), usage descriptions for microphone, camera and photo library with **localised strings** (`locales/{en,th}.json` via Expo's `locales` config).
   - Android: `permissions: ["RECORD_AUDIO", "CAMERA"]`, `blockedPermissions` for anything unneeded (e.g. `READ_PHONE_STATE`, location), `edgeToEdge` per SDK default.
   - Plugins: `["react-native-audio-api", { disableFFmpeg: true, disableStaticExternalLibs: true }]` (option names verified from the installed package).
   - `eas.json` profiles `development`, `preview`, `production`; icon/splash placeholders (the brand kit replaces them, O-33).
6. Tests: jest-expo `shell.test.tsx` (tabs render with translated titles in `en` and `th`; error boundary fallback; Comfort toggles; a badge set through `useTabBadges` appears); `app-config.test.ts` (loads the resolved config: FFmpeg disabled, permission strings present in en and th, `ITSAppUsesNonExemptEncryption === false`, `supportsTablet === false`, privacy manifest present, only the two Android permissions requested).
7. **Web e2e harness:** `playwright.config.ts` with `webServer` running `expo export -p web` then `scripts/serve-web.mjs` (tiny Node static server, SPA fallback), with `EXPO_OFFLINE=1` and `EXPO_NO_TELEMETRY=1` set in **`webServer.env`** (never inline); `e2e/smoke.spec.ts`: app loads, all four tabs reachable by accessible name, **axe: no serious/critical**, visible keyboard focus. Add an `e2e` job to `.github/workflows/ci.yml` (installs Playwright Chromium + WebKit, runs `pnpm e2e:web`).
8. ESLint: `eslint-plugin-i18next` no-literal-string for `apps/app/src/features/**` and `apps/app/app/**` in the root `eslint.config.mjs`.

## Run B — LocalStore
9. `src/platform/localStore/port.ts`: `LocalStore` with typed collections declared **now for the whole MVP** (later tasks don't touch the schema): `items`, `cards`, `reviewLogs` (outbox by ULID), `outbox` (generic upserts/tombstones for every `SYNC_TABLES` entry), `decks`, `deckItems`, `deckImports`, `translations`, `attempts` (local verdict history, no audio), `toneStats`, `sessions` (in-progress Daily session state), `packs` (downloaded pack metadata + pin state), `drafts` (Catch drafts awaiting enrichment), `aliases` (item alias map from pull), `settings`, `syncState` (cursor, foldVersion), `audioIndex` (hash → path/url, size, lastUsed, pinned); operations `get`, `put`, `bulkPut`, `delete` (tombstone for synced collections), `query` (by index), `transaction(fn)`, `clearAll()` (account deletion); errors `StorageFullError`, `StorageUnavailableError`. Migrations live in `src/platform/localStore/migrations/<nnn>-<name>.ts` (additive only; later tasks may add a file only if their brief lists it).
10. `localStore.web.ts` (Dexie schema + versioned migrations) and `localStore.native.ts` (expo-sqlite + Drizzle schema + migrations).
11. `test/localstore/contract.ts` — **one shared suite** run by `contract.dexie.test.ts` (fake-indexeddb) and `contract.sqlite.test.ts` (Drizzle over **Node 24's built-in `node:sqlite`** through a driver shim matching the expo-sqlite API used; if `node:sqlite` needs a flag or is missing on the pinned Node, use `better-sqlite3`): CRUD, bulk writes, index queries, transaction rollback on throw, tombstones, outbox ordering by ULID, quota error mapping to `StorageFullError` (inject a failing driver), migration from an empty DB, `clearAll()` leaves every collection empty.

## Out of scope
Real screens (T26+), API client (T25), sync logic (T24/T28), audio (T25), the service worker / web manifest / install prompt (T39).

## Acceptance criteria
- [ ] `pnpm --filter @repo/app test` passes (shell, app-config, both contract runs).
- [ ] The same contract suite passes on Dexie and SQLite adapters; `StorageFullError` surfaces from both.
- [ ] `pnpm e2e:web` passes on Windows (Chromium) with axe clean (or is reported `skipped` under the T01 no-loopback policy and passed by the orchestrator); the CI e2e job runs Chromium + WebKit.
- [ ] A planted literal string in `src/features/` fails lint (orchestrator check).
- [ ] `expo export -p web` succeeds on Windows.
- [ ] `pnpm verify:task T16.A` / `T16.B` pass.

## Verification commands
```powershell
pnpm --filter @repo/app test
pnpm e2e:web
pnpm verify:task T16.A   # / T16.B
```

## Owner inputs needed
None to build. Device sanity check (boot on Android emulator + EAS iOS dev build) is folded into DC1 preparation.

## Pitfalls
- `better-sqlite3`/`node:sqlite` are **test-only**; never import them from app code.
- Expo Router web export needs `web.output: "single"` (SPA) — SEO lives on `apps/site`.
- Dexie migrations must be additive; never drop user data.

## Split plan
- **T16.A** items 1–8. Scope: `app/**`, `src/{providers,platform,stores}/**` (not `src/platform/localStore/**`), `test/shell.test.tsx`, `test/app-config.test.ts`, `e2e/**`, `scripts/**`, `app.config.ts`, `eas.json`, `playwright.config.ts`, `jest.config.js`, `assets/**`, ci.yml e2e job, eslint rule, `shell` locale files. Acceptance: `shell.test.tsx`, `app-config.test.ts`, `smoke.spec.ts`.
- **T16.B** items 9–11. Scope: `src/platform/localStore/**`, `test/localstore/**`. Acceptance: both contract tests.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T16.A"` / `"T16.B"`).
