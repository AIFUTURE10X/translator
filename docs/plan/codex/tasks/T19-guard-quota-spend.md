---
id: "T19"
title: "Quotas, spend guard (degrade → stop), cost ledger, owner alerts, daily cost report, and the fixed AI-route pipeline"
milestone: "M3"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "api"
size: "M+split"
depends_on: ["T18.B"]
scope_paths: ["apps/api/src/middleware/{quota,spend-guard,pipeline}.ts", "apps/api/src/services/{usage,ledger,spend,entitlements}.ts", "apps/api/src/deps/{counters,spend-store}.ts", "apps/api/src/adapters/{upstash-counters,memory-counters,upstash-spend,memory-spend}.ts", "apps/api/src/routes/{usage,cron-daily-cost}.route.ts", "apps/api/vercel.json (crons only)", "apps/api/test/{pipeline-order,quota,spend-guard,ledger,daily-cost}.test.ts", "apps/api/test/factories/usage.ts"]
acceptance_tests: ["apps/api/test/pipeline-order.test.ts", "apps/api/test/quota.test.ts", "apps/api/test/spend-guard.test.ts", "apps/api/test/ledger.test.ts", "apps/api/test/daily-cost.test.ts"]
preinstalled_deps: []
owner_inputs: "none"
---

# T19 · Quotas, spend guard and cost ledger

## Goal
Make AI spend **impossible to run away**: per-plan quotas where cache hits are free, a daily spend guard that **degrades before it stops** (free users first), a list-price cost ledger that is the buyer's evidence, a once-a-day owner alert, a daily cost email, and one composition helper that fixes the pipeline order for every AI route.

## Prepare (orchestrator)
Per run; no new deps (ports were predeclared by T17.A). Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T19.A -Repo C:\Projects\sayloop -Base main
.\codex-task.ps1 -Stage prepare -TaskId T19.B -Repo C:\Projects\sayloop -Base main
```

## Context (read first)
- Plan `04-architecture.md` §5.3 (pipeline order: requestId → CORS → auth → rate limit → **consent** → validate → quota → spend guard → handler → ledger (waitUntil) → error mapper), §9.2 (plan catalog — already in `@repo/core/plans`, incl. `PLAN_VARIANTS`), §9.3 (spend states table), §4.5 (`ai_calls`, `entitlements`), §12 (daily cost report), §17.4 (free-user cost rows).
- `@repo/core`: `limitFor(plan, capability, variant)`, `effectivePlan(entitlements, now)`, error codes. `apps/api`: auth, rate limit and `requireConsent` middleware (T18.A), predeclared ports (`counters`, `spendStore` — you implement only those two factory files), route auto-registration (add `*.route.ts` files; never edit `app.ts` or a registry), env names already declared in `env.ts` by T17.A (`SPEND_DAILY_BUDGET_USD`, `SPEND_HARD_DAILY_USD`, `OWNER_ALERT_EMAIL`, `CRON_SECRET`, `BLENDED_NET_PER_PAYER_USD`).
- Cost is computed by `@repo/ai` middleware (T20) and passed in; this task **persists and aggregates** it (no dependency on T20).

## Depends on
T18.

## Scope (build exactly this)
**Run A — quotas + pipeline**
1. The `counters` port (predeclared by T17.A: `incrBy(key, n, ttlSec | null)`, `get(key)`) gets Upstash REST and memory adapters wired in `deps/counters.ts`. Keys: `q:{userId}:{capability}:{periodKey}` (`day` = user-local date from profile timezone, default UTC; `month` = UTC `YYYY-MM`; `lifetime` = no TTL).
2. `services/entitlements.ts`: `planFor(userId)` from `entitlements` rows + anonymity (`guest` if anonymous and no entitlement, `free` if linked) via `effectivePlan`; `variantFor()` reads `deps.flags.get('plan_variant')` (`default` | `hard_paywall` | `fallback_1` | `fallback_2`; default `default`) — the cost-fallback ladder and the hard-paywall arm are config, never code.
3. `middleware/quota.ts`: `requireQuota(capability, estimateUnits)` checks remaining ≥ estimate using `limitFor(plan, capability, variant)` (else `QUOTA_EXCEEDED` with `upgrade: { plan: 'plus', placement: capability }`); a limit of 0 (guest fresh TTS) short-circuits to the cached-only path the handler signals; exposes `c.var.quota.consume(units)` which handlers call **only after a provider-billed action** (cache hits call nothing); per-session caps (e.g. free scene ≤180 s) via `maxPerSession`.
4. `routes/usage.route.ts`: `GET /v1/me/usage` → per capability `{ used, limit, period, resetsAt }`.
5. `middleware/pipeline.ts`: `aiRoute({ capability, estimate, schema, consents }, handler)` composes, **in order**: auth `requireSession` → `rateLimit` → `requireConsent(consents)` (default `['ai_processing']`) → zod `validate(schema)` → `requireQuota` → `spendGuard` → handler → ledger flush (via `waitUntil`) — and records a trace for tests.

**Run B — spend guard + ledger + reports**
6. The `spendStore` port (predeclared: daily UTC micros counter + state-change log) gets Upstash/memory adapters wired in `deps/spend-store.ts`.
7. `services/spend.ts`: `stateFor(totalMicros)` → `normal` (<80% of `SPEND_DAILY_BUDGET_USD`), `degraded` (≥80%), `free_stopped` (≥100%), `all_stopped` (≥`SPEND_HARD_DAILY_USD` or `AI_ENABLED=false`).
8. `middleware/spend-guard.ts`: `all_stopped` → `SERVICE_PAUSED` for everyone; `free_stopped` → `SERVICE_PAUSED` for guest/free, Plus/Founder pass; `degraded` → sets `c.var.routingTier = 'degraded'` for guest/free (registry routes cheaper / cached-only) and passes; `normal` → `routingTier = plan`.
9. `services/ledger.ts`: `recordAiCall(row)` inserts into `ai_calls` (request_id, user_id/device_id, capability, provider, model, units_in/out, unit_type, **cost_micros_list**, price_row_id, cache_hit, fallback_depth, latency_ms, status) and adds `cost_micros_list` to the spend store — via `waitUntil`; batching allowed.
10. **Owner alert:** on the first transition into `free_stopped` or `all_stopped` each UTC day, send exactly one email to `OWNER_ALERT_EMAIL` via `EmailSender` with the state, spend, budget and a pointer to `docs/runbooks/spend-spike.md`.
11. **Daily cost report** `GET /v1/cron/daily-cost` (`cron-daily-cost.route.ts`; requires `Authorization: Bearer ${CRON_SECRET}`): aggregates the previous UTC day and the trailing 30 days from `ai_calls`: total list cost and **cost at the 2027 price rows**, cost per active user, **free-user cost per MAU (P50, P90, mean) vs payer cost (mean, P90)**, **blended AI share of net revenue** (payers × `BLENDED_NET_PER_PAYER_USD`) and the **paying share it implies is needed** (`f / (0.25·net − payerCost + f)`, 04 §17.4), top 10 users by cost (**hashed** ids), cache hit rate, fallback rate, p50/p95 latency per capability, spend-state transitions, current `plan_variant`; returns JSON and emails the owner. Add the cron to `apps/api/vercel.json` (`10 0 * * *`).

## Out of scope
Provider calls and price computation (T20/T21), specific AI routes (T22/T23), billing webhooks (T35).

## Files and directories
As in `scope_paths`.

## Acceptance criteria
- [ ] **Pipeline order:** a test route built with `aiRoute` records the trace `auth → rateLimit → consent → validate → quota → spendGuard → handler → ledger`; a rate-limited call never touches consent/validate/quota; a user without `ai_processing` consent gets `FORBIDDEN` before validation; an invalid body never touches quota; `QUOTA_EXCEEDED` happens before any handler/provider call.
- [ ] Quotas: free user blocked after 25 text translations in their local day with `QUOTA_EXCEEDED` + `upgrade`; with `plan_variant = fallback_2` the same user is blocked after 10; Plus gets the monthly limit; **a handler path that doesn't call `consume` (cache hit) leaves the counter unchanged**; guest limits smaller than free and guest fresh TTS = 0; free fresh TTS 20 s/day; free scene lifetime limit enforced across months; month rollover at UTC boundary (fake clock).
- [ ] Spend guard with a fake clock and store: <80% normal; at 80% guest/free get `routingTier: 'degraded'` and Plus `plus`; at 100% guest/free `SERVICE_PAUSED` and Plus passes; at the hard cap everyone `SERVICE_PAUSED`; `AI_ENABLED=false` → all stopped.
- [ ] Owner alert sent once per day per state (two crossings the same day → one email; next day → again).
- [ ] Ledger rows written with all fields; spend counter increases by `cost_micros_list`; recording happens through `waitUntil` (test injects a synchronous `waitUntil`).
- [ ] Daily report: correct aggregates on a seeded `ai_calls` fixture incl. free P50/P90/mean, 2027 projection, blended share and implied paying share; user ids hashed; requires the cron secret (401 otherwise).
- [ ] `pnpm verify:task T19` passes.

## Verification commands
```powershell
pnpm --filter @repo/api test -- quota spend ledger pipeline daily-cost
pnpm verify:task T19
```

## Owner inputs needed
None. Production values later: `SPEND_DAILY_BUDGET_USD`, `SPEND_HARD_DAILY_USD`, `OWNER_ALERT_EMAIL`, `CRON_SECRET`.

## Pitfalls
- User-local "day" needs the profile timezone; fall back to UTC and document it.
- Don't count cache hits; the handler decides when to `consume`.
- Spend state must be computed from the store on each request (serverless instances share nothing else).

## Split plan
- **T19.A** items 1–5. Acceptance: `pipeline-order.test.ts`, `quota.test.ts`.
- **T19.B** items 6–11. Acceptance: `spend-guard.test.ts`, `ledger.test.ts`, `daily-cost.test.ts`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T19"` or `"T19.A"`/`"T19.B"`).
