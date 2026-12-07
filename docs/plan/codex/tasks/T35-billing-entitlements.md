---
id: "T35"
title: "Billing and entitlements — RevenueCat webhook → entitlements (full event mapping) + server-side lifecycle analytics, founders cap, trial/renewal/habit emails, web-billing admin, link-out flag; client SDK, paywall (account-first web checkout, EU withdrawal notice), placements, usage and billing-issue UX"
milestone: "M8"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "api (A) · app (B)"
size: "M+split"
depends_on: ["T09.B", "T19.B", "T18.B"]  # run A; run B also T35.A, T16.B, T25
scope_paths: ["apps/api/src/routes/{webhooks-revenuecat,billing,cron-trial-reminders,cron-renewal-reminders,cron-reminders}.route.ts", "apps/api/src/services/billing/**", "apps/api/src/services/reminders/**", "apps/api/src/deps/{revenuecat-admin,billing-admin,server-analytics}.ts", "apps/api/src/adapters/{revenuecat,paddle,stripe,posthog-server}*.ts", "apps/api/vercel.json (crons only)", "apps/api/test/{billing,webhook,trial-reminder,renewal-reminder,web-reminders}*.test.ts", "apps/api/test/fixtures/revenuecat/** (read-only: orchestrator-provided)", "apps/api/test/factories/billing.ts", "apps/api/test/e2e-seeds/billing.ts", "apps/app/src/platform/purchases*.ts", "apps/app/app/paywall.tsx", "apps/app/src/features/{paywall,usage,billing-banner}/**", "apps/app/test/{paywall,usage}/**", "apps/app/e2e/paywall.spec.ts", "packages/i18n/locales/en/{paywall,usage}.json", "packages/i18n/locales/th/{paywall,usage}.json"]
acceptance_tests: ["apps/api/test/webhook.test.ts", "apps/api/test/billing.test.ts", "apps/api/test/trial-reminder.test.ts", "apps/api/test/renewal-reminder.test.ts", "apps/api/test/web-reminders.test.ts", "apps/app/test/paywall/paywall.test.tsx", "apps/app/test/paywall/placements.test.ts", "apps/app/test/usage/billing-banner.test.tsx", "apps/app/e2e/paywall.spec.ts"]
preinstalled_deps: ["(B) react-native-purchases>=9.7.6 (web mode per ADR 0006; @revenuecat/purchases-js only if ADR 0006 says the web mode can't use the D11 engine)", "(B) expo-notifications"]
owner_inputs: "store products (plus_monthly $12.99, plus_annual $69.99 with 7-day trial, founders_lifetime $149 web-only) + the $59.99 test-arm products, RevenueCat offerings, the D11 web billing engine, sandbox testers; O-27 (grace periods, Small Business Program)"
---

# T35 · Billing and entitlements

## Goal
Charge **honestly** on iOS, Android and web through one system: RevenueCat is the source of truth, mirrored into `entitlements` by an idempotent webhook that understands **every** event type; lifecycle events reach analytics **server-side**; a **founders lifetime** offer capped at 200 on web (if the chosen web engine supports one-time products); **our own reminders** — 48 h before a trial charge, 7–14 days before an annual renewal, and an opt-in daily practice email for web users; a paywall that appears **only where value is obvious**, asks web buyers to **link an account first**, and states the EU/UK withdrawal terms; a **billing-issue banner**; clear usage meters — so every subscription is verifiable revenue a buyer can audit.

## Prepare (orchestrator)
- Fixtures: `apps/api/test/fixtures/revenuecat/*.json` from T09's device run (redacted). **If DC0 hasn't produced them yet**, the orchestrator builds them from RevenueCat's documented sample webhook payloads, each file marked `"_source": "docs"`, and replaces them after DC0.
- The D11 engine's admin API shapes (cancel web subscription; customer portal URL) are pasted below:
```
<ORCHESTRATOR: D11 engine (paddle-via-revenuecat | stripe-managed-payments | revenuecat-billing-stripe) + the REST
 shapes to cancel a web subscription and to build the customer-portal/manage URL, with doc URLs + dates.>
```
  Placeholder → implement the `billing-admin` adapter as a stub that throws `NotImplemented` and report `partial` for that item only.

## Context (read first)
- Plan `01-product-vision.md` §7 (plans, prices, trial on annual only, experiment protocol, hard-paywall arm), `03-experience-design.md` §4.7 (paywall placements and never-show rules; copy), `04-architecture.md` §11 (webhook handling, event mapping, MVP products, honest billing, fees, link-out flag default off), §4.5 (`entitlements`, `revenuecat_events`, `product_caps`), §12 (server-side billing events); `06` D07, D08, D10, D11, D37, D42 (refunds); ADR 0006.
- `@repo/core` `effectivePlan`, plans, analytics event schemas (`trial_started`, `trial_converted`, `subscription_renewed`, `subscription_cancelled`, `refund_issued`, `billing_issue`), `planReminder`; T19 `planFor` reads `entitlements`; T18 `email`, `revenuecatAdmin`, `billingAdmin` ports (you implement their factory files).
- **RevenueCat event semantics (verify against the fixtures):** there is **no `REFUND` event** — a refund arrives as `CANCELLATION` with `cancel_reason: CUSTOMER_SUPPORT`; `REFUND_REVERSED` restores it; `TEST` is sent from the dashboard; types include `SUBSCRIPTION_PAUSED`, `SUBSCRIPTION_EXTENDED`, `TEMPORARY_ENTITLEMENT_GRANT`, `SUBSCRIBER_ALIAS`, `INVOICE_ISSUANCE` and others. Source: RevenueCat "Event types and fields".

## Depends on
Run A: T09.B (ADR 0006, fixtures), T19.B, T18.B. Run B: T35.A, T16.B, T25.

## Run A — server
1. `webhooks-revenuecat.route.ts` — `POST /v1/webhooks/revenuecat` (auth `webhook`): constant-time check of `Authorization` against `REVENUECAT_WEBHOOK_AUTH` → insert `revenuecat_events` (`event_id` PK; duplicates → 200 no-op) → map to `entitlements` (`plus` for `plus_*`, `founder` for `founders_lifetime`): `INITIAL_PURCHASE`, `RENEWAL`, `PRODUCT_CHANGE`, `UNCANCELLATION`, `NON_RENEWING_PURCHASE`, `TRANSFER` → grant/update; `CANCELLATION` → keep access until `expiration_at` (auto-renew off), **except `cancel_reason = CUSTOMER_SUPPORT` → revoke now (refund)**; `REFUND_REVERSED` → restore; `EXPIRATION` → revoke; `BILLING_ISSUE` → keep access through the store grace period, set `billing_issue = true`; `SUBSCRIPTION_PAUSED` → access until the pause starts; `SUBSCRIPTION_EXTENDED` → extend `active_until`; `TEMPORARY_ENTITLEMENT_GRANT` → grant until its expiry; **`TEST` → 200, no change**; **any other or unknown type → stored, 200, no entitlement change**. Unknown `app_user_id` or ambiguous state → confirm via `revenuecatAdmin.getCustomer(userId)`. Store trial info (`period_type: TRIAL`, `expiration_at`).
2. **Server-side lifecycle analytics:** from the same events, `serverAnalytics.capture({ distinctId: userId, event, properties })` for `trial_started`, `trial_converted`, `subscription_renewed`, `subscription_cancelled`, `refund_issued`, `billing_issue` (typed schemas; no PII); PostHog capture adapter (`posthog-server`) with a fake.
3. **Founders cap:** `product_caps` row (`founders_lifetime`, cap 200); `billing.route.ts` — `GET /v1/billing/config` (session) → `{ foundersAvailable, foundersRemaining, linkoutStorefronts: [], trialDays: 7, webPurchaseRequiresAccount: true, euWithdrawalNotice: true, manageUrls }`; on a founders purchase increment `sold`; a race to #201+ still **grants** (the customer paid), emails the owner once, and reports `foundersAvailable: false`. If ADR 0006 found the web engine can't sell a lifetime product, `foundersAvailable` is always false (cut line; G1 uses its alternative criterion).
4. **`billing-admin` adapter** for the D11 engine: `cancelWebSubscription(userId)` (used by account deletion, T18.B) and `manageUrl(userId)`.
5. **Emails (crons, cron secret, idempotent):**
   - `cron-trial-reminders.route.ts` (hourly): trials whose `expiration_at` is 47–49 h away and not yet reminded → email (en/th: plan, price, charge date, one-tap cancel instructions) → `trial_reminded_at`.
   - `cron-renewal-reminders.route.ts` (daily): **annual** subscriptions renewing in 7–14 days (default 10) and not yet reminded this cycle → email (price, renewal date, how to cancel) → `renewal_reminded_at`.
   - `cron-reminders.route.ts` (hourly): **opt-in web habit reminder** — users with `reminder_email = true` (and the `reminder_email` consent), no native device registered for local notifications, whose local reminder time falls in this hour → `planReminder` (from `@repo/core`, using their due forecast and rhythm) → at most one email per local day with a no-guilt template and a one-click unsubscribe link.
6. **Link-out flag:** `LINKOUT_STOREFRONTS` env (default empty) surfaced in `/v1/billing/config`; nothing links out unless listed.
**Acceptance (A)** — `webhook.test.ts` (each fixture event type updates `entitlements` as specified; the same event twice → one row; wrong auth → 401; unknown user → `getCustomer` called; `BILLING_ISSUE` keeps access and sets the flag; `CANCELLATION`+`CUSTOMER_SUPPORT` revokes; `REFUND_REVERSED` restores; `TEST` changes nothing; an unknown type is stored with 200; lifecycle events captured server-side with the right names and no PII), `billing.test.ts` (`planFor` returns `plus`/`founder` after the purchase fixtures; founders counter; the 201st grants and emails once; `cancelWebSubscription` called with the engine's shape), `trial-reminder.test.ts`, `renewal-reminder.test.ts` (exactly one email per cycle for an annual renewal 10 days out; none for monthly), `web-reminders.test.ts` (≤1 per local day; none without opt-in; none for users with a native device; unsubscribe link present).

## Run B — client
7. `src/platform/purchases.native.ts` (`react-native-purchases`: configure with the platform key; `logIn(userId)` after session creation **and again after account linking** (T18 returns the new id); offerings, purchase, restore, customer-info listener) and `purchases.web.ts` (web mode per ADR 0006); a `Purchases` port with a fake. **Restore is hidden on web** (not supported there) — a "Manage subscription" link to the engine's customer portal replaces it.
8. **Paywall** `app/paywall.tsx?placement=`: annual card highlighted ("$5.83/mo · save 55%", computed from offering prices), monthly card, **trial terms stated plainly** ("7 days free, then $69.99/year. We'll remind you 2 days before."), founders card on **web only** when available, **Restore purchases** (native only), Terms and Privacy links, headline copy by onboarding goal (remote-configurable; defaults in i18n). **Web checkout:** if the session is anonymous, a "Save your progress first" sheet links an account (email code / Apple / Google, T36.B1 components or the Better Auth client) **before** the purchase; for EU/UK storefronts (locale/storefront) a required checkbox with the withdrawal-right wording ("Your subscription starts immediately. You agree that you lose your 14-day right of withdrawal once it starts." — **REVIEW by counsel; verify the engine's own checkout handles the notice**). Purchase → wait for the entitlement (poll `/v1/me` up to 5 s, then "processing") → success.
9. **Placements** `features/paywall/placements.ts`: `after_first_win`, `save_51` (`save_21` under `hard_paywall`), `locked_pack`, `taster_exhausted`, `quota_wall`, `rhythm_7`, `say_it_quota`, `quota_translate`, `tts_guest` — replaces earlier stubs; **guard: never while a review session is active, while audio plays, or right after a wrong answer** (defer to the next safe moment).
10. **Usage and billing UX** `features/usage/`, `features/billing-banner/`: Me → plan + meters from `/v1/me/usage`; a one-time toast at 80% of any limit; `QUOTA_EXCEEDED` anywhere → contextual upsell card; guests prompted to link an account to keep progress; **billing-issue banner** (from `entitlements.billing_issue`) with the store/web manage link; **Manage subscription** links (App Store / Play subscription pages; web → customer portal from `/v1/billing/config`).
11. On trial start, schedule a **local notification** 48 h before the trial ends (expo-notifications; web relies on email).
**Acceptance (B)** — `paywall.test.tsx` (annual highlighted with the computed monthly equivalent; trial text; restore calls the port on native and is absent on web; founders card only on web when available; anonymous web user sees the link-account sheet before purchase; EU locale requires the checkbox), `placements.test.ts` (a request during an active session or while audio plays is deferred; `save_51` opens after the session ends), `billing-banner.test.tsx` (banner shows for `billing_issue` with the right manage link), `paywall.spec.ts` (web, fake offerings: paywall renders; legal links work; link-account step then purchase with the fake port unlocks Plus within 5 s via an e2e webhook seed; usage meters update).

## Out of scope
Trip Pass, Household, top-ups, Thai local pricing (v1.1), Pro (v2), store console setup (owner).

## Verification commands
```powershell
pnpm --filter @repo/api test -- webhook billing trial-reminder renewal-reminder web-reminders
pnpm --filter @repo/app test -- paywall usage
pnpm e2e:web -- paywall.spec.ts
pnpm verify:task T35.A   # / T35.B
```

## Owner inputs needed
Products and offerings in App Store Connect, Play Console and RevenueCat (incl. the $59.99 test arm as **separate store products** and a separate offering), the D11 web engine live, sandbox testers, **O-27: enable App Store Billing Grace Period and Play grace period + account hold; enrol in Apple's Small Business Program**. **If absent:** everything runs on fakes; DC3 waits for live products.

## Pitfalls
- Never trust the client's plan; the server reads `entitlements`.
- RevenueCat field names vary by version — code against the captured fixtures, not memory.
- Apple requires restore purchases and clear subscription terms on the paywall (3.1.2).

## Split plan
- **T35.A** items 1–6. Acceptance: `webhook.test.ts`, `billing.test.ts`, `trial-reminder.test.ts`, `renewal-reminder.test.ts`, `web-reminders.test.ts`.
- **T35.B** items 7–11. Acceptance: `paywall.test.tsx`, `placements.test.ts`, `billing-banner.test.tsx`, `paywall.spec.ts`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T35.A"` / `"T35.B"`).
