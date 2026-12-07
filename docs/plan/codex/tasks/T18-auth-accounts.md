---
id: "T18"
title: "Auth and accounts — Better Auth (anonymous→linked with row merge), attested session creation, consent middleware, rate limits; /me, export, deletion with anonymisation, web deletion request, authorization matrix"
milestone: "M3"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "api"
size: "M+split"
depends_on: ["T17.A", "T17.B", "T09.A"]  # ADR 0006 accepted
scope_paths: ["apps/api/src/auth/**", "apps/api/src/middleware/{auth,rate-limit,consent}.ts", "apps/api/src/deps/{rate-limiter,turnstile,email,revenuecat-admin,billing-admin,apple-auth-admin}.ts", "apps/api/src/adapters/{upstash-rate-limiter,turnstile,resend,apple-auth,memory}*.ts", "apps/api/src/services/{merge,identity,account,export}*.ts", "apps/api/src/routes/{session,auth,me,me-email,me-export,me-delete,account-delete,consents}.route.ts", "apps/api/test/{auth,link-merge,me,delete-me,account-delete,rate-limit,consent,authz-matrix}.test.ts", "apps/api/test/factories/{user,card,consent,profile}.ts"]
acceptance_tests: ["apps/api/test/auth.test.ts", "apps/api/test/link-merge.test.ts", "apps/api/test/rate-limit.test.ts", "apps/api/test/consent.test.ts", "apps/api/test/me.test.ts", "apps/api/test/delete-me.test.ts", "apps/api/test/account-delete.test.ts", "apps/api/test/authz-matrix.test.ts"]
preinstalled_deps: ["better-auth (same pin as T17.B)", "@better-auth/expo"]
owner_inputs: "none to build (OAuth credentials only for the owner's live check)"
---

# T18 · Auth and accounts

## Goal
Every user — including guests — is a real, synced user, created **only after the 18+ attestation**. Linking Apple, Google or email OTP keeps all their data even though Better Auth creates a **new user id** (every row is moved and merged in one transaction). AI routes can require consents (`ai_processing`, `voice_processing`). Accounts can be **exported** and **deleted** in-app or through a web request page — deleting every user-owned row and **anonymising** the ledger, billing events and consent proofs — and an **authorization-matrix test** guarantees no user can reach another user's data, for every route now and later.

## Prepare (orchestrator)
`-Stage prepare -TaskId T18.A -Repo C:\Projects\sayloop -Deps "better-auth@<same pin> @better-auth/expo@<pin>" -DepsFilter "@repo/api"` → acceptance tests → seal → run. T18.B after A merges (no deps).

## Context (read first)
- Plan `04-architecture.md` §4 (identity rules, `USER_OWNED_TABLES` merge strategies, `RETAINED_ANONYMISED_TABLES`), §5.3 (pipeline steps 3–5), §10 (auth, linking, deletion, Apple rules 4.8 and 5.1.1(v), second verified email), §13 (authorization matrix), §14 (privacy, retention); ADR 0006 (T09: Better Auth creates a new user on link and deletes the anonymous one — `onLinkAccount` must move everything).
- `@repo/db`: tables, `USER_OWNED_TABLES` (with merge strategies), `RETAINED_ANONYMISED_TABLES`, `createTestDb()`. `@repo/core`: `foldLogs`, `cardIdFor`, `dedupeKeyFor`. `apps/api`: `createApp(deps)`, route auto-registration, predeclared ports (you implement only your own factory files).
- Guest abuse: the native platform header can be faked, so guest quotas stay tiny and anonymous **session creation** is limited per IP; web requires Turnstile.

## Depends on
T17.A, T17.B, T09.A (ADR 0006). T18.B depends on T18.A.

## Run A — ports, session, consent, linking and merge
1. **Adapters** (own factory files only): `rate-limiter` (sliding window; Upstash REST via `fetch` with bearer header; memory; **fails closed** when production config is missing), `turnstile` (Cloudflare siteverify; fake accepts `"test-ok"` only when `AI_PROVIDER_MODE=fake` and not production), `email` (Resend adapter; fake captures messages).
2. **Better Auth** in `src/auth/`: Drizzle adapter on `@repo/db` (generated auth schema); plugins `anonymous`, `emailOTP` (via `email`), Apple + Google social providers from env, Expo plugin (trusted app scheme origins). **`onLinkAccount({ anonymousUser, newUser })` calls `mergeUserData(anonymousUser.id, newUser.id, tx)`** in one transaction and returns `{ previousUserId, userId, aliases }` to the client (the client then calls RevenueCat `logIn(userId)`).
3. **`services/identity.ts`:** `aliasUserItem(tx, userId, item)` — on a `dedupe_key` conflict keeps the canonical item (earliest `created_at`, tie by id), writes `item_aliases`, re-points `deck_items`, `translations.saved_item_id` and cards (card ids recomputed with `cardIdFor(canonical, skill)`), re-points review logs to the canonical card ids (storing the original in `client_card_id`), then refolds the affected cards with `foldLogs`. Reused by sync push (T24.A1).
4. **`services/merge.ts`:** `mergeUserData(fromId, toId, tx)` walks `USER_OWNED_TABLES` and applies each table's strategy (`move`, `keep_target_merge_fields`, `sum_by_key`, `cards_merge`, `logs_ignore_conflicts`, `items_dedupe` via `aliasUserItem`, `default_deck_merge` — the source default deck's items move into the target's default deck), then refolds every touched card. Nothing is left owned by `fromId`.
5. **Middleware:** `auth` (bearer on native, cookie on web → `c.var.user = { id, isAnonymous }`), `requireSession`, `rateLimit(config)` (per user **and** per IP, `Retry-After`), **`requireConsent(kinds[])`** (latest record per kind must be granted, else `FORBIDDEN`; used by `aiRoute` from `meta.consents`).
6. **Routes:**
   - `session.route.ts` — `POST /v1/session/anonymous` — body `{ ageAttested: true, locale?, timezone? }` (**400 `INVALID_INPUT` without it — no user row is created before attestation**); web: requires a valid Turnstile token **and, when the `beta_gate` flag is on, a valid `x-beta-token` (`deps.betaTokens.verify`; else `FORBIDDEN`)**; native: requires `x-client-platform: ios|android`; ≤5 creations/hour/IP → `RATE_LIMITED`; creates the user, `learner_profiles.age_attested_at = now`, and the **default "My phrases" deck** (`kind: 'user_default'`); returns `{ token, userId, defaultDeckId }`.
   - `auth.route.ts` — `ALL /v1/auth/*` → Better Auth handler.
   - `consents.route.ts` — `POST /v1/consents` (`ConsentInput`: `ai_processing | voice_processing | analytics | marketing | reminder_email | partner_voice`) → append-only record (grant or revoke) with `subject_hash`.
**Acceptance (A)** — `auth.test.ts`, `link-merge.test.ts`, `rate-limit.test.ts`, `consent.test.ts`:
- [ ] Session: no `ageAttested` → 400 and **zero rows** in every user table; web without/invalid Turnstile → 401; native without `x-client-platform` → 400; 6th creation from one IP in an hour → 429 + `Retry-After`; success creates exactly one `user_default` deck and sets `age_attested_at`.
- [ ] Link (PGlite): anonymous session → card + review log + profile + a user item → link email OTP (code from the fake sender) → **all progress owned by the linked id, anonymous row gone, row counts unchanged**; not anonymous any more; response has `previousUserId` and `userId`.
- [ ] Link **into an existing account** with an overlapping item (same `dedupe_key`), the same card (same `cardIdFor`), overlapping `daily_activity` and a profile → one item (alias recorded), one card per skill, every log attached to the canonical card and folded, activity summed, profile merged by rule, one default deck containing both decks' items.
- [ ] Rate limiter: per-user and per-IP windows independent; production without Upstash env → every limited route denied.
- [ ] Consent: `requireConsent(['ai_processing'])` → `FORBIDDEN` until granted; revoke → forbidden again; records append-only; latest state derivable.

## Run B — profile, email, export, deletion, web deletion request, authorization matrix
7. **Adapters** (own factory files): `revenuecat-admin` (`deleteSubscriber`, `getCustomer`), `billing-admin` (`cancelWebSubscription(userId)` — the real adapter is implemented by T35.A for the D11 engine; here a fake and the call site), `apple-auth-admin` (`revokeToken(refreshToken)` → Apple's `/auth/revoke` REST endpoint with a client-secret JWT from `APPLE_*` env — verify the current endpoint; fake records calls).
8. **Routes:**
   - `me.route.ts` — `GET /v1/me` (id, anonymity, linked providers, profile, `defaultDeckId`, plan placeholder, **`subscription: { active, store: 'app_store'|'play_store'|'web'|null, manageUrl }`** so the client can warn before deletion); `PATCH /v1/me/profile` — upsert `learner_profiles` (native_lang, ui_lang, goal, speaker_form, **speaker_gender**, romanization_pref, show_script, rhythm, streak_enabled, **streak_paused**, comfort, **audio_allowed**, **duel_timer**, timezone (IANA-validated), reminder_time, **reminder_email**).
   - `me-email.route.ts` — `POST /v1/me/email` + `POST /v1/me/email/verify` (second verified email for Apple private-relay users; stored in `user_extras`).
   - `me-export.route.ts` — `GET /v1/me/export` → builds a JSON archive of every category (profile, cards, review_logs, items owned, decks, translations, attempts, scene_sessions, consents, entitlements, feedback, households, voice_gifts metadata, devices), gzips it, `objectStore.put('exports/<userId>/<ulid>.json.gz')` (private) and returns `{ url: presignGet(…, 900 s), expiresAt }` — never a >4.5 MB response body. (The retention purge deletes export objects after 24 h, T24.A2.)
   - `me-delete.route.ts` — `DELETE /v1/me` → `services/account.ts deleteAccount(userId)`: if a **web** subscription is active, `billingAdmin.cancelWebSubscription`; for Apple-linked accounts `appleAuthAdmin.revokeToken`; `revenuecatAdmin.deleteSubscriber`; then **one transaction**: delete every `USER_OWNED_TABLES` row (plus Better Auth rows) and **anonymise** every `RETAINED_ANONYMISED_TABLES` row (user_id → null, `subject_hash` kept, free-text columns nulled); then `objectStore.deletePrefix('users/<id>/')` and `('exports/<id>/')`; revoke sessions; 204. (Store subscriptions can't be cancelled server-side — the app warns and links to the store's manage page first, T36.B1.)
   - `account-delete.route.ts` — **web deletion request** for Play's requirement: `POST /v1/account/delete-request { email }` (public, Turnstile, per-IP limit; always 200; if a user has that verified email, sends a 6-digit code) and `POST /v1/account/delete-confirm { email, code }` → `deleteAccount` → 204.
9. **Authorization matrix** `test/authz-matrix.test.ts`: enumerates `ROUTE_META` (generated); **fails if the running app exposes a route missing from `ROUTE_META`**; for every `session` route with `ownerCheck: true`, uses the factory named in `meta.factory` from `test/factories/*.ts` (collected with `import.meta.glob`) to create user A's resource and calls the route as user B → `NOT_FOUND` or `FORBIDDEN`; `admin` routes reject normal users; `cron` routes require `CRON_SECRET`; routes with `meta.consents` reject a user without them.
**Acceptance (B)** — `me.test.ts`, `delete-me.test.ts`, `account-delete.test.ts`, `authz-matrix.test.ts`:
- [ ] Profile patch validates timezone and enums; `/v1/me` reports the subscription store for a seeded entitlement.
- [ ] Export returns a presigned URL; the stored archive contains every category key (empty arrays allowed) and nothing from another user.
- [ ] `DELETE /v1/me` leaves **zero rows** for that user in **every** table returned by `listTablesWithUserColumn` that is user-owned, and in every retained table **no row with that `user_id` and no identifying text** (rows kept with `subject_hash`); calls `cancelWebSubscription` only for an active web entitlement, `revokeToken` only for Apple-linked users, `deleteSubscriber` and `deletePrefix` for users/ and exports/; the session no longer works.
- [ ] Web request: unknown email → 200 and no email sent; known email → code sent; wrong code → 401; right code → account deleted as above; 6 requests/hour from one IP → 429.
- [ ] Authorization matrix passes; an unregistered route in a test app makes it fail (meta-test).

## Out of scope
Quotas and spend (T19), AI routes, entitlements from RevenueCat and the real web-billing cancel adapter (T35.A), app UI (T36), sync (T24.A1).

## Verification commands
```powershell
pnpm --filter @repo/api test
pnpm verify:task T18.A   # / T18.B
```

## Owner inputs needed
None to build. Owner live check later (DC3): Apple/Google sign-in on devices with real credentials; deleting an Apple-linked test account revokes it (Settings → Apple ID → Sign in with Apple shows it removed).

## Pitfalls
- Read the installed Better Auth version's plugin APIs from `node_modules`; don't guess option names — if unsure, stop and report.
- Cookie settings on web: `HttpOnly`, `Secure`, `SameSite=Lax`, parent-domain scope from env.
- Never log OTP codes or emails; the fake sender stores them only in memory for tests.
- The merge must be one transaction on the `neon-serverless` Pool (PGlite in tests): never partial.

## Split plan
- **T18.A** items 1–6. Acceptance: `auth.test.ts`, `link-merge.test.ts`, `rate-limit.test.ts`, `consent.test.ts`.
- **T18.B** items 7–9. Acceptance: `me.test.ts`, `delete-me.test.ts`, `account-delete.test.ts`, `authz-matrix.test.ts`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T18.A"` / `"T18.B"`).
