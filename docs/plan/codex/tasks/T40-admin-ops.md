---
id: "T40"
title: "Admin and operations — owner CLI (report triage, entitlement grant/revoke, user lookup, share takedown, registry overrides, flags, invites) with an audit log; report/feedback digest; beta invites + public config; support, admin and triage runbooks"
milestone: "M8"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "api + ops"
size: "M"
depends_on: ["T24.A2", "T35.A", "T18.B", "T29.C"]
scope_paths: ["apps/api/src/admin/**", "apps/api/src/routes/{beta,config-public,cron-report-digest}.route.ts", "apps/api/src/deps/beta-tokens.ts", "apps/api/src/services/{beta,digest}*.ts", "apps/api/test/{admin,beta,report-digest}*.test.ts", "apps/api/test/factories/beta.ts", "apps/api/test/e2e-seeds/beta.ts", "apps/api/vercel.json (crons only)", "apps/api/package.json (scripts only)", "docs/runbooks/{support,admin,reports-triage}.md"]
acceptance_tests: ["apps/api/test/admin.test.ts", "apps/api/test/beta.test.ts", "apps/api/test/report-digest.test.ts"]
preinstalled_deps: []
owner_inputs: "support mailbox on the company domain (O-29); ADMIN_ACTOR (the owner's company email) in the owner's local env"
---

# T40 · Admin and operations

## Goal
Give the owner (and a future buyer) a **safe, audited way to operate the service without raw SQL**: triage content and AI-output reports within the 72 h promise (R07), grant or revoke entitlements for refunds and goodwill, look a user up by verified email, take down a shared deck, override the model registry during an outage, flip server flags (unreviewed scenes, plan variant / cost-fallback ladder, beta gate, feedback prompts, incident notice), create beta invite codes — plus a daily digest of new reports and feedback, and the runbooks that explain support, refunds and triage.

## Prepare (orchestrator)
No new deps. Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T40 -Repo C:\Projects\sayloop -Base main
```

## Context (read first)
- Plan `04-architecture.md` §4.5 (`reports` status workflow, `feedback`, `admin_actions`, `beta_invites`, `app_flags`, `model_registry_overrides`), §5.1 (beta + public config routes), §10 (entitlements), §16.3 (`ADMIN_ACTOR`, `BETA_TOKEN_SECRET`, `SUPPORT_EMAIL`); `06` D42 (support channel, SLA, refunds), D44 (admin surface = CLI), R07; `05` M8 (beta invite gating).
- **Decision D44:** the admin surface is a **CLI run on the owner's machine** (`pnpm admin <command>`, tsx) against the production database via `DATABASE_URL` — no public admin routes at MVP. (The `admin` auth kind stays in the route registry for later.)
- The session route (T18.A) already asks the `betaTokens` port (predeclared by T17.A) to verify `x-beta-token` when the `beta_gate` flag is on for web; you implement the real port in `deps/beta-tokens.ts`.
- Content re-render for bad audio: `content:audio:rerender` (T29.C).

## Depends on
T24.A2 (reports, feedback, share), T35.A (entitlements model), T18.B (accounts), T29.C (audio re-render command).

## Scope (build exactly this)
1. **`apps/api/src/admin/cli.ts`** (+ `package.json` script `admin`), commands — every mutating command requires `--yes` (otherwise prints a dry run) and writes one `admin_actions` row (`actor` = `ADMIN_ACTOR`, action, target, params, created_at):
   - `reports:list [--status new|triaged|…] [--kind …] [--since …]`; `reports:triage <id> --status triaged|fixed|wontfix|duplicate [--note …] [--patch <content release/version or PR ref>]` (sets `triaged_at`, `resolution_note`, `content_patch_ref`); `reports:rerender-audio <reportId>` (for `bad_audio` on an item: runs the content CLI's `content:audio:rerender` for that item and marks the report triaged).
   - `entitlement:grant --user <id|email> --entitlement plus|founder --until <date> --reason <text>` and `entitlement:revoke --user … --reason …` (writes `entitlements` with `store: 'manual'`, visible in `/v1/me`; never touches store-billed subscriptions).
   - `user:find --email <email>` (matches verified primary or second email) → id, created, anonymity, plan, entitlement summary, row counts per table — **no content**.
   - `share:revoke --deck <id> | --token <token> --reason …` (sets `share_revoked_at`).
   - `registry:override set --capability … --lang … --tier … --provider … --model … [--priority] [--disable]` / `registry:override clear …` (rows in `model_registry_overrides`; takes effect on the next request).
   - `flag:get <key>` / `flag:set <key> <json>` for `scenes_unreviewed`, `plan_variant` (`default|hard_paywall|fallback_1|fallback_2`), `beta_gate`, `beta_feedback_prompts`, `incident_notice`, `founders_enabled` (unknown keys refused).
   - `invites:create --count <n> --max-uses <n> [--expires <date>] [--note …]` → prints codes; `invites:list`.
2. **Beta routes:** `beta.route.ts` — `POST /v1/beta/redeem { code }` (public; Turnstile; ≤10/hour/IP) → checks `beta_invites` (uses < max_uses, not expired), increments uses, returns a token `base64url(payload).base64url(HMAC(BETA_TOKEN_SECRET, payload))` with a 90-day expiry; `deps/beta-tokens.ts` verifies it. `config-public.route.ts` — `GET /v1/config/public` (public, cacheable 60 s) → `{ betaGate, incidentNotice?, minAppVersion? }` from `app_flags`.
3. **Digest** `cron-report-digest.route.ts` — `GET /v1/cron/report-digest` (cron secret; `0 1 * * *`): emails `SUPPORT_EMAIL` the new reports since the last digest (counts by kind and target type, the 10 most-reported items/translations/scene turns, anything older than 48 h still `new` highlighted against the 72 h promise) and new feedback (count by category, messages truncated to 200 chars, request ids).
4. **Runbooks:**
   - `docs/runbooks/support.md`: channels (support mailbox, in-app Help & feedback), SLA per D42 (first response ≤2 business days; billing ≤1), **refunds per platform** (App Store: the user requests via Apple's report-a-problem flow — we can't refund; Google Play: refunds in Play Console within the policy window; web: through the D11 engine's dashboard/API; afterwards the webhook revokes access automatically), goodwill grants via `entitlement:grant`, **lost-progress recovery** (sync pull, check aliases, point-in-time restore of a single user's rows via a Neon branch + export/import), account deletion by email (point to the web deletion page), a support log CSV format used by `report:dataroom`.
   - `docs/runbooks/admin.md`: every CLI command with examples, the audit log, who may run it.
   - `docs/runbooks/reports-triage.md`: daily routine; 72 h target; status workflow; from a confirmed content error → fix in sources → review → `content:publish` new version → `reports:triage --status fixed --patch <version>`; bad audio → `reports:rerender-audio` → audio review; offensive AI output → note the prompt/model, consider a registry or prompt change, never edit the user's history.

## Out of scope
A web admin UI (later, if a buyer or support hire needs it), Tutor dashboards, refunds through store APIs.

## Acceptance criteria
- [ ] `admin.test.ts` (PGlite, CLI functions invoked in-process): each command's effect is correct; without `--yes` nothing changes and a dry-run summary prints; every mutating command writes exactly one `admin_actions` row with the actor; `user:find` never prints item text or emails other than the matched one; unknown flag keys are refused; a manual `plus` grant makes `planFor` return `plus` until `--until`.
- [ ] `beta.test.ts`: redeem → token; max uses and expiry enforced; tampered token rejected by `betaTokens.verify`; with `beta_gate` on, web `session/anonymous` without a valid token → `FORBIDDEN`, with one → 200; native unaffected; `/v1/config/public` reflects the flags.
- [ ] `report-digest.test.ts`: digest contents on a seeded fixture (counts, top items, overdue highlight); cron secret required; no digest email when nothing is new.
- [ ] Runbooks exist with the sections above; `pnpm verify:task T40` passes.

## Verification commands
```powershell
pnpm --filter @repo/api test -- admin beta report-digest
pnpm verify:task T40
```

## Owner inputs needed
Support mailbox (O-29) and `SUPPORT_EMAIL`; `ADMIN_ACTOR` and a production `DATABASE_URL` in the owner's local `.env` (never committed); the owner or Claude runs the CLI only on the owner's machine.

## Pitfalls
- Never print secrets, emails of other users, or user content in CLI output or logs.
- Keep commands idempotent where possible (re-running a grant with the same `--until` changes nothing).

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T40"`).
