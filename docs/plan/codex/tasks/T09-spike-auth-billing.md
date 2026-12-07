---
id: "T09"
title: "Spike — Better Auth anonymous→linked accounts (new user id + row move) and RevenueCat purchases on iOS, Android and web"
milestone: "M1"
repo: "new — C:\\\\Projects\\\\sayloop, folders spikes/auth-billing/server and spikes/auth-billing/app (standalone, NOT part of the workspace)"
lane: "spike-auth"
size: "M+split"
depends_on: ["T01"]  # run B also needs T07.B (Expo dev-build pipeline and devices)
scope_paths: ["spikes/auth-billing/server/src/**", "spikes/auth-billing/server/test/**", "spikes/auth-billing/app/app/**", "spikes/auth-billing/app/src/**", "spikes/auth-billing/README.md", "spikes/auth-billing/fixtures/revenuecat/.gitkeep"]
acceptance_tests: ["spikes/auth-billing/server/test/link.test.ts", "spikes/auth-billing/server/test/merge.test.ts", "spikes/auth-billing/server/test/webhook.test.ts"]
preinstalled_deps: ["(server) hono, @hono/node-server, better-auth, drizzle-orm@0.45.x, drizzle-kit@0.31.x, @electric-sql/pglite, zod, vitest, typescript, tsx", "(app) expo per D43, expo-router, better-auth, @better-auth/expo, expo-secure-store, expo-linking, expo-web-browser, expo-constants, expo-network, expo-apple-authentication, react-native-purchases>=9.7.6, typescript"]
owner_inputs: "RevenueCat project + sandbox products (plus_monthly, plus_annual, founders_lifetime) in App Store Connect / Play Console + the web billing engine chosen by D11 in test mode (O-23); Apple Services ID + key and Google OAuth clients (O-24)"
---

# T09 · Spike: auth + billing

## Goal
Prove, before product code depends on it, that (1) a guest can start **anonymously**, build progress, then **link** Apple / Google / email OTP **without losing anything** — with Better Auth's real behaviour, which **creates a new user and deletes the anonymous one** (so every row must be moved in `onLinkAccount`, including when linking into an account that already has data); and (2) a **RevenueCat** sandbox purchase unlocks an entitlement on iOS, Android and web (on the web billing engine chosen by D11), with webhook payloads captured as fixtures for the rebuild.

## Context (read first)
- Plan: `04-architecture.md` §10 (auth, identity, merge), §11 (payments; webhook idempotency; event mapping), `06` D11 (web billing engine options), D12; `05-roadmap.md` G0.
- **Better Auth anonymous plugin (verify in the installed version):** signing in with another method creates a **separate** user; the plugin calls `onLinkAccount({ anonymousUser, newUser })` and then deletes the anonymous user (unless `disableDeleteAnonymousUser`). Rows not moved inside `onLinkAccount` are lost to `ON DELETE CASCADE`. Default path = **new user id + move every row in one transaction**. Sources: better-auth.com/docs/plugins/anonymous and the plugin source.
- Store rule even in the spike: Sign in with Apple is offered when Google is (4.8).
- Library APIs must be read from `node_modules` (no network). Where an API is uncertain, write the smallest code the installed docs/types support and flag it.
- There is no `verify-task` yet: the Verification commands are the definition of done.

## Depends on
T01. Run B depends on run A and on T07.B (dev-build pipeline, devices).

## Run A — server (Codex; PGlite tests)
**Prepare (orchestrator):** `-Stage prepare -TaskId T09.A -Repo C:\Projects\sayloop -WorkDir spikes\auth-billing\server -IgnoreWorkspace -Scaffold C:\Projects\sayloop-scaffolds\T09.A -Deps "<server deps, pinned>"`. The orchestrator also runs `npx @better-auth/cli generate` (outside the sandbox, against the pinned version) and commits the generated Drizzle auth schema as `src/db/auth-schema.ts` in the scaffold — Codex does not generate it. Test env (dummy values, set in `vitest.config.ts` by the scaffold): `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`, `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `REVENUECAT_WEBHOOK_AUTH`.
1. Hono + `@hono/node-server` (port 8788; tests use `app.request()`, never a port); Better Auth with the Drizzle adapter on **PGlite** (tests) or `DATABASE_URL` (manual); plugins: anonymous, email OTP (sender = console + in-memory capture), Apple, Google, Expo.
2. Toy progress tables with realistic conflict keys: `notes (id, user_id, text)`, `cards (user_id, id, reps)` PK `(user_id, id)` (deterministic card ids, as in the rebuild), `profiles (user_id PK, native_lang, goal)`.
3. **`onLinkAccount`** moves every row of every toy table from the anonymous id to the new id **in one transaction**; conflicts when the target account already has rows: `cards` same `(user_id,id)` → keep the target's row and add `reps`; `profiles` → keep the target's non-null fields, fill nulls from the anonymous profile; `notes` → move. Returns the old→new id mapping for RevenueCat aliasing.
4. `POST /webhooks/revenuecat`: require `Authorization: Bearer ${REVENUECAT_WEBHOOK_AUTH}`; store raw events in `rc_events(event_id PK, type, body, received_at)` idempotently; write each distinct event type once to `fixtures/revenuecat/<TYPE>[__<cancel_reason>].json` with user ids and emails replaced by placeholders; toy `entitlements(user_id, active_until)`.
5. `GET /me` returns user id, anonymity, linked providers, entitlement.

**Acceptance (run A)**
- [ ] `link.test.ts`: anonymous sign-in creates a user; notes/cards/profile saved; linking via email OTP (code from the fake sender) → **all progress is owned by the linked id, the anonymous user row is gone, and no row was lost to cascade** (row counts before = after); the user is no longer anonymous. (If the installed version keeps the same id, the test still passes and ADR 0006 records it.)
- [ ] `merge.test.ts`: linking a guest into an **existing** account with overlapping cards and a profile → one row per card key with summed reps, profile merged per the rule, notes moved, nothing lost.
- [ ] `webhook.test.ts`: missing/wrong Authorization → 401; the same event twice → one row; a sample payload updates the toy entitlement; the fixture writer redacts user ids and emails (no `@` addresses or original ids remain).
- [ ] `pnpm exec tsc --noEmit` passes.

## Run B — app (Codex; tsc-verified; device run by the owner)
**Prepare (orchestrator):** create the Expo project for `spikes/auth-billing/app` at the D43 SDK with the pinned app deps above (including `expo-web-browser`, `expo-constants`, `expo-network` — Better Auth's Expo peers — and `expo-apple-authentication`; add a Google native sign-in module **only** if ADR 0006 chooses the native idToken flow instead of the browser flow), commit as the scaffold; `-Stage prepare -TaskId T09.B … -WorkDir spikes\auth-billing\app -IgnoreWorkspace -Scaffold …`.
6. Screens: start anonymous → add a note/card → link via Apple, Google or email OTP → show `user_id` before/after (**expected to change**) and that the data is still there → kill and relaunch (session persists via `expo-secure-store`) → "Paywall" listing RevenueCat offerings → purchase → restore (native) → entitlement from `/me` → purchase **as a guest, then link**, and show the entitlement follows the linked id.
7. Web: `react-native-purchases` ≥9.7.6 in web mode (verify it supports the D11 engine; if not, `@revenuecat/purchases-js` directly — record in ADR 0006). **Restore is hidden on web** (not supported there); show the customer-portal/manage link instead.

**Acceptance (run B)**
- [ ] `pnpm exec tsc --noEmit` passes in `app`; run A's tests still pass.

## Out of scope
Production schema/routes (T17–T18, T35), UI polish, email delivery (console only), ADR writing (the orchestrator drafts `docs/adr/0006-auth-billing.md` from the results).

## Verification commands
```powershell
pnpm -C spikes/auth-billing/server install --ignore-workspace --frozen-lockfile; pnpm -C spikes/auth-billing/server test; pnpm -C spikes/auth-billing/server exec tsc --noEmit
pnpm -C spikes/auth-billing/app install --ignore-workspace --frozen-lockfile; pnpm -C spikes/auth-billing/app exec tsc --noEmit
```

## Owner inputs needed (device run, part of DC0)
RevenueCat project with iOS/Android/web apps and a `plus` entitlement; products `plus_monthly`, `plus_annual` (7-day trial), `founders_lifetime`; sandbox testers; the web billing engine from D11 in test mode (Paddle sandbox via RevenueCat, or Stripe test); Apple Services ID + key, Google OAuth client IDs; expose the local server to devices (LAN IP or a tunnel the owner chooses). ADR 0006 records per platform: anonymous→link keeps data (and whether the id changed), session persists, purchase, restore, guest-purchase-then-link keeps the entitlement (RevenueCat transfer/alias behaviour — verify the project's "restore behavior" setting), cancel/expire/refund seen in the webhook (refunds arrive as `CANCELLATION` with `cancel_reason` `CUSTOMER_SUPPORT`; `REFUND_REVERSED` exists), webhook latency, **whether the chosen web engine supports the lifetime (non-subscription) Founders product**, and the fallback if web billing fails (hosted checkout link + webhook into the same entitlements table). Commit the captured fixtures.

## Pitfalls
- Don't commit real webhook bodies with personal data — redaction is mandatory.
- Sign in with Apple may return a private-relay email; the rebuild asks for a verified second email.
- RevenueCat only aliases automatically from an RC-anonymous id; with custom app user ids, guest purchases rely on the transfer/restore behaviour — test it, don't assume it.

## Split plan
- **T09.A** Run A. Scope: `server/src/**`, `server/test/**`, `README.md`, `fixtures/revenuecat/.gitkeep`. Acceptance: `link.test.ts`, `merge.test.ts`, `webhook.test.ts`.
- **T09.B** Run B. Scope: `app/app/**`, `app/src/**`. Acceptance: `tsc --noEmit`; device checks at DC0.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T09.A"` or `"T09.B"`), device steps in `owner_actions_needed`.
