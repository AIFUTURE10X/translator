---
id: "T06"
title: "Waitlist one-pager with segment, next-language and teaching questions, Van Westendorp survey (currency-aware), referral links, UTM capture and double opt-in"
milestone: "M10 (business track B1 — ships in the P0 week)"
repo: "new — C:\\\\Projects\\\\sayloop (fresh private repo; this is its first code)"
lane: "site"
size: "S"
depends_on: ["T01"]
scope_paths: ["apps/site/src/**", "apps/site/test/**", "apps/site/e2e/**", "apps/site/astro.config.mjs", "apps/site/playwright.config.ts", "apps/site/tsconfig.json", "apps/site/package.json (scripts only)", "package.json (scripts only)", ".env.example"]
acceptance_tests: ["apps/site/test/waitlist-api.test.ts", "apps/site/test/budget.test.ts", "apps/site/e2e/waitlist.spec.ts"]
preinstalled_deps: ["astro", "@astrojs/vercel", "zod", "vitest", "@playwright/test", "@axe-core/playwright"]  # pinned by the orchestrator in the scaffold
owner_inputs: "O-16 new private repo. For deploy only: Vercel Pro team (O-35), Turnstile keys, Resend key + audience id + verified domain, PostHog key, domain."
---

# T06 · Waitlist one-pager

## Goal
Start demand work on day 0: a fast, accessible single page that captures an email, **who the visitor is learning for**, **which language they'd learn (or teach) next**, **four Van Westendorp price answers in their currency**, a **founders pre-commitment signal**, the **acquisition source** (UTM, referrer, referral code), with **double opt-in** — so the owner can recruit beta users, tutors and founders while the product is built, and compare channels.

## Prepare (orchestrator — exact commands; the repo has no verify-task yet)
```powershell
# scaffold folder docs\codex\scaffolds\T06 (orchestrator-authored, committed by -Scaffold):
#   package.json            { "private": true, "packageManager": "pnpm@<x.y.z pinned>", "engines": {"node": ">=24.3 <25"},
#                             "scripts": { "dev:site": "pnpm --filter @repo/site dev", "test": "pnpm -r --if-present test" } }
#   pnpm-workspace.yaml     packages: ["apps/*", "packages/*"]
#   .gitignore (.env* + !.env.example, node_modules, dist, .astro, test-results, playwright-report, .codex/)
#   .gitattributes (* text=auto eol=lf) · .nvmrc (24) · AGENTS.md (codex/AGENTS.md)
#   apps/site/package.json  { "name": "@repo/site", "private": true, "type": "module",
#                             "scripts": { "dev": "astro dev", "build": "astro build", "test": "vitest run", "e2e": "playwright test" } }
.\codex-task.ps1 -Stage prepare -TaskId T06 -Repo C:\Projects\sayloop -Base main -Scaffold C:\Projects\sayloop-scaffolds\T06 `
   -Deps "astro@<pin> @astrojs/vercel@<pin> zod@<pin> vitest@<pin> @playwright/test@<pin> @axe-core/playwright@<pin>" -DepsFilter "@repo/site"
# orchestrator: npx playwright install chromium (outside the sandbox); writes the acceptance tests; commits
.\codex-task.ps1 -Stage seal -TaskId T06 -Repo C:\Projects\sayloop
.\codex-task.ps1 -Stage run  -TaskId T06 -Repo C:\Projects\sayloop -Spec <plan>\codex\tasks\T06-waitlist-page.md `
   -Schema <plan>\codex\task-result.schema.json -VerifyCmd "pnpm --filter @repo/site test && pnpm --filter @repo/site build"
```

## Context (read first)
- Plan: `01-product-vision.md` §1–§2 (positioning, segments), `05-roadmap.md` §6 B1–B2. Working brand name "Sayloop" (placeholder) — put it in `apps/site/src/brand.ts` only.
- This repo becomes the pnpm/Turborepo monorepo in T10; the orchestrator scaffolded the root files above. You edit only the listed scope paths (root `package.json` scripts only).
- Privacy: **never put the email (or any personal data) in a URL** or in analytics. PostHog gets only the answers + a random pseudonymous `wl_id`.
- Hosting: the page advertises a paid product, so it is **commercial use** and deploys on **Vercel Pro** (or another host whose free tier allows commercial use), never Hobby (D25).
- There is no `verify-task` yet: the Verification commands below are the definition of done (AGENTS §11).

## Verified shapes (pasted by the orchestrator from current docs on the run date)
```
<ORCHESTRATOR: paste with doc URL + date: (1) Resend contacts create + update (audience id, properties,
 unsubscribed flag) and send-email bodies; (2) Cloudflare Turnstile siteverify request/response;
 (3) PostHog capture API body (api_key, event, distinct_id, properties).>
```
If this block is still a placeholder, build against the ports and fakes only and list the adapters as `partial` in your report (they are verified by the orchestrator before deploy).

## Depends on
T01.

## Scope (build exactly this)
1. **Astro site** `apps/site` (static output; the API routes are server routes via the Vercel adapter with `export const prerender = false` — follow the pre-installed adapter's docs in `node_modules`).
2. **Page `/`**: headline "The translator that teaches you the language of your life."; one-paragraph pitch (translate → one tap → lesson you remember; tones you can see and hear; Thai checked by native speakers; honest billing); form with:
   - email (required), consent checkbox "Email me about early access" (required);
   - segment radio: *My partner & family · I live in Thailand · A trip · Work · I teach* (required); when *I teach*: "Which language do you teach?" (select from the 17 registry languages + "Other");
   - "Which language would you like to learn next?" (optional select: Thai (default), the other registry languages, "Isan/Lao", "Other");
   - Van Westendorp (per **year**, optional numbers 0–10,000) with a **currency selector** (USD default; THB, EUR, GBP, AUD): at what price would it be **so cheap** you'd doubt the quality? · a **bargain**? · **getting expensive** but you'd still consider it? · **too expensive** to consider?;
   - founders signal: "Would you buy a lifetime Founders pass for about $149 (web only, limited)?" *Yes · Maybe · No* (optional);
   - hidden fields captured from the landing URL / `document.referrer`: `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `referrer_host` (host only, never the full URL), `ref` (referral code);
   - Turnstile widget (see fakes); submit button; inline success/error states (no `alert()`).
3. **`POST /api/waitlist`**: validate with zod (email format; segment enum; teach-language and next-language enums; currency enum; price answers optional integers and, when all four present, non-decreasing in the order above — otherwise **drop** the price answers rather than reject; founders enum; utm fields ≤100 chars each; `ref` pattern); verify Turnstile via a `TurnstileVerifier` port; generate `wl_id` (random 16 bytes, base64url) and a referral code `ref_code = base64url(HMAC-SHA256(WAITLIST_TOKEN_SECRET, wl_id)).slice(0,10)`; create the contact **unconfirmed** via an `EmailList` port with properties (segment, answers, currency, founders, utm_*, referrer_host, `wl_id`, `ref_code`, `referred_by` = the submitted `ref` if valid); send a confirmation email via an `EmailSender` port containing `https://<site>/api/waitlist/confirm?t=<token>` where the token is **`base64url(contactId).base64url(HMAC-SHA256(WAITLIST_TOKEN_SECRET, contactId + expiry))`** with a 7-day expiry — **no email in the token**; capture PostHog event `waitlist_submitted` via an `Analytics` port with `distinct_id = wl_id` and `{ segment, teach_lang?, next_lang?, currency, vw_too_cheap, vw_bargain, vw_expensive, vw_too_expensive, founders, utm_source, utm_medium, utm_campaign, referrer_host, referred: boolean }`. Respond `{ ok: true }` (never reveal whether the email already existed).
4. **`GET /api/waitlist/confirm?t=`**: verify signature + expiry; mark the contact subscribed; increment the referrer's `referrals` property when `referred_by` is set (once per contact); redirect to `/confirmed`; invalid/expired → `/confirm-error`.
5. **Pages** `/confirmed` (shows the subscriber's **referral link** `https://<site>/?ref=<ref_code>` — fetched from a signed, short-lived `?c=` value on the redirect, never the email — and a copy button), `/confirm-error`, `/privacy` (what is collected incl. UTM/referrer/referrals, why, processors: Vercel, Cloudflare Turnstile, Resend, PostHog; the controller named in `brand.ts` (placeholder **REVIEW** until the company exists); how to delete: reply to any email or the contact address from `brand.ts`).
6. **Fakes** for the three ports, selected by `SITE_PROVIDER_MODE=fake` (default in tests and local dev); fakes record calls in memory for assertions. **In fake mode the page renders a stub Turnstile widget that yields the token `test-ok` and never injects the external `challenges.cloudflare.com` script**; the real widget loads `async` in real mode, and the form still submits with a clear error if it fails to load.
7. **Quality:** semantic HTML, labelled inputs, visible focus, 4.5:1 contrast, `lang="en"`, no layout shift, minimal JS (Turnstile + a tiny form script), meta description + Open Graph tags.
8. **Playwright config:** `webServer: { command: 'pnpm astro dev --port 4321', url: 'http://127.0.0.1:4321', env: { SITE_PROVIDER_MODE: 'fake', WAITLIST_TOKEN_SECRET: 'test-secret' } }` (the Vercel adapter does not support `astro preview`; env is set here, never inline in a script).
9. **`.env.example`** names: `TURNSTILE_SECRET`, `PUBLIC_TURNSTILE_SITE_KEY`, `RESEND_API_KEY`, `RESEND_AUDIENCE_ID`, `EMAIL_FROM`, `WAITLIST_TOKEN_SECRET`, `POSTHOG_KEY`, `POSTHOG_HOST`, `SITE_URL`, `SITE_PROVIDER_MODE`.

## Out of scope
The full landing page, pricing page, SEO pages, Thai version (all T38). Any backend beyond the two routes.

## Files and directories
`apps/site/{astro.config.mjs, tsconfig.json, src/brand.ts, src/pages/{index.astro, confirmed.astro, confirm-error.astro, privacy.astro}, src/pages/api/waitlist.ts, src/pages/api/waitlist/confirm.ts, src/lib/{ports.ts, resend.ts, turnstile.ts, posthog.ts, fakes.ts, token.ts, referral.ts, schema.ts}, playwright.config.ts}`; the acceptance tests exist from the orchestrator's commit: `apps/site/test/waitlist-api.test.ts`, `apps/site/test/budget.test.ts`, `apps/site/e2e/waitlist.spec.ts`.

## Acceptance criteria
- [ ] Vitest: valid submission → contact created unconfirmed with segment, answers, currency, founders, UTM and `wl_id` properties; confirmation email sent with a token that **does not contain the email** (assert the raw token string and decoded parts); analytics payload contains **no email** and uses `wl_id` as `distinct_id`; invalid email → 400 `INVALID_INPUT`; bad Turnstile → 401 and no contact created; inconsistent price answers are dropped, not rejected; duplicate email → still `{ok:true}`; a submission with a valid `ref` stores `referred_by`, and confirming it increments the referrer's `referrals` exactly once.
- [ ] Token: tampered → rejected; expired (injected clock) → rejected; valid → contact subscribed.
- [ ] `apps/site/test/budget.test.ts`: after `astro build`, the built `/` HTML is ≤ 60 KB and first-party JS ≤ 15 KB.
- [ ] Playwright (Chromium): form fields have accessible names; the stub Turnstile is used and no request goes to `challenges.cloudflare.com`; submitting shows "Check your inbox"; UTM parameters on the landing URL reach the fake analytics call; axe reports no serious/critical violations on `/` and `/privacy`.
- [ ] `pnpm --filter @repo/site build` succeeds on Windows.
- [ ] No secrets or real keys in the repo; `.env.example` has names only.

## Verification commands
```powershell
pnpm install --frozen-lockfile
pnpm --filter @repo/site test
pnpm --filter @repo/site build
pnpm --filter @repo/site e2e      # orchestrator runs it outside the sandbox if T01 found loopback blocked
```
(The orchestrator also runs Lighthouse on the built site: target ≥95 for performance, accessibility, best practices and SEO.)

## Owner inputs needed
To deploy (not to build): a **Vercel Pro** team project for `apps/site` (O-35), domain, Turnstile site/secret keys, Resend API key + audience id + verified sending domain, PostHog project key. Until then everything runs on fakes.

## Pitfalls
- Resend's contacts/audience API may have changed — code against the port and the pasted shape; flag uncertainty in `open_questions`.
- Never store the full referrer URL (it can contain tokens or personal data) — host only.
- Don't use cookies or analytics before consent beyond the Turnstile check.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T06"`).
