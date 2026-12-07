---
id: "T38"
title: "Landing page (Astro) and programmatic SEO phrase pages from native-verified content; deep links (AASA/assetlinks), share pages with OG images and reporting, web account-deletion request page, UTM → PostHog"
milestone: "M10"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "site (B also app deep-link files)"
size: "M+split"
depends_on: ["T06", "T10", "T11.B"]  # run A; run B needs T29.C, T24.A2, T18.B (app ids come from env placeholders until the owner provides them)
scope_paths: ["apps/site/src/**", "apps/site/test/**", "apps/site/e2e/**", "apps/site/public/**", "apps/site/astro.config.mjs", "apps/site/package.json (scripts only)", "apps/app/app/save.tsx", "apps/app/app.config.ts (associated domains / intent filters only)", "apps/app/test/deeplink/**", "packages/i18n/locales/en/site.json", "packages/i18n/locales/th/site.json"]
acceptance_tests: ["apps/site/test/pricing.test.ts", "apps/site/e2e/landing.spec.ts", "apps/site/test/seo-pages.test.ts", "apps/site/test/deeplink-files.test.ts", "apps/site/test/share-page.test.ts", "apps/site/test/account-delete-page.test.ts", "apps/app/test/deeplink/save-route.test.tsx"]
preinstalled_deps: ["satori", "@resvg/resvg-js", "@astrojs/sitemap"]
owner_inputs: "domain + DNS; Search Console; Apple Team ID + iOS bundle id; Android package + signing-cert SHA-256; store URLs once live; the website-craft design pass (optional)"
---

# T38 · Landing page and programmatic SEO

## Goal
The public face and a durable organic channel: a fast, honest **landing page** that shows the loop and the tones, prices generated from the **same plan catalog the app enforces**, and **programmatic phrase pages built only from native-verified items** ("How to say X in Thai"), each with audio, tone breakdown and a deep link to save the phrase in the app — plus universal/app links and share pages with Open Graph images.

## Prepare (orchestrator)
Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T38.A -Repo C:\Projects\sayloop -Base main
.\codex-task.ps1 -Stage prepare -TaskId T38.B -Repo C:\Projects\sayloop -Base main -Deps "satori@<pin> @resvg/resvg-js@<pin> @astrojs/sitemap@<pin>" -DepsFilter "@repo/site"
```

## Context (read first)
- Plan `01-product-vision.md` §1 (positioning, proof points, honest billing line), §5 (Tier-B content is **never** in SEO pages), §7 (prices); `05-roadmap.md` M10; `03-experience-design.md` §10 (tone colours/glyphs, th-tmr); `04-architecture.md` §7.1 (only `native_verified` items in SEO), §8 (CDN audio), §5.1 (`GET /v1/share/:token`); risk R33 (auto content leaking into SEO) — this task adds the CI guard.
- `apps/site` exists from T06 (waitlist). `@repo/core` exports `plans`, `BRAND`, tone systems, `th-tmr`; published packs/manifest from T29.C (use `packages/content/fixtures/packs` in tests).
- The owner's `website-craft` workflow can drive the visual design pass (three motion tiers: full, lite, reduce) — keep markup/styles structured so that pass can restyle without logic changes.

## Depends on
Run A: T06, T10, T11.B (plans, brand). Run B: run A, T29.C (published or fixture packs), T24.A2 (share preview/report API), T18.B (web deletion request API); deep-link files use app ids from env placeholders until the owner provides them (O-37).
- Loopback: if T01 found local servers blocked in the sandbox, Codex runs `verify:task --no-e2e` and the orchestrator runs `landing.spec.ts`.

## Scope (build exactly this)
**Run A — landing**
1. Pages `/` (en) and `/th/` (th) with `hreflang`: hero ("The translator that teaches you the language of your life"), the loop in 3 frames (Catch → Keep → Practise/Use), an **interactive tone demo** (Astro island: a Thai phrase with tone-coloured syllables + glyphs, tap to hear CDN audio; respects reduced motion), the three proof points, **honest-billing promise** ("We remind you 2 days before your trial ends. Cancel in one tap."), household teaser (clearly "coming soon" until v1.1), FAQ (incl. privacy: voice not stored; 18+), download buttons (store URLs from env, hidden until set) + "Use on the web" link to `app.<domain>`, the waitlist form (kept from T06 until launch).
2. `/pricing` generated from `@repo/core` plans + displayed prices config (`$12.99/month`, `$69.99/year` shown as "$5.83/mo", 7-day trial on annual only, free tier contents). The Founders card uses a **build-time** value from env `FOUNDERS_AVAILABLE` (or `BILLING_CONFIG_FIXTURE` in tests) — no network at build — and a small runtime island may refresh it from `GET /v1/billing/config` (mocked with `page.route` in e2e).
3. `/legal/{privacy,terms,ai-disclosure,subscription-terms}` (en) and `/th/legal/…` rendered from `docs/legal/*.md` (Thai versions show the REVIEW banner until counsel signs off).
3b. **Incident notice:** when `SITE_INCIDENT_NOTICE` is set at build/deploy, every page shows a calm status line (used by `docs/runbooks/incident.md`).
4. Motion tiers: `full` (default), `lite` (reduced animation on low-power/slow devices via `navigator.connection`/`deviceMemory` heuristics), `reduce` (`prefers-reduced-motion`) — CSS/JS structured so the design pass can tune them.
5. UTM capture → PostHog (site) → passed to the app link (`?utm_*`); no PII.

**Run B — SEO pages, deep links, share pages**
6. **Phrase pages** at build time from the published release manifest (env `CONTENT_MANIFEST_URL`; fixture in tests): only items with `verification: 'native_verified'` **and** in verified packs; routes `/th/how-to-say/<slug>` (English pages about Thai phrases; slug from `gloss_en`, deduped deterministically); each page: phrase in Thai (learning font), `th-tmr` romanization with tone colours + glyphs + screen-reader tone names, audio players (normal + slow, female/male from CDN), usage and culture notes, related phrases from the same pack, **"Save in the app"** CTA deep link `https://app.<domain>/save?item=<id>`; canonical URL, `hreflang`, JSON-LD (`LearningResource` or `DefinedTerm`), OG image (satori + resvg at build), sitemap (`@astrojs/sitemap`). Thai-language pages for English phrases are behind a build flag (enabled when the English track ships in v1.1).
7. **CI guard:** the build **fails** if any page is generated for an item that isn't `native_verified` or if an item lacks audio refs in the manifest; a test asserts the page count equals the verified-item count.
8. **Deep-link files** generated from env: `/.well-known/apple-app-site-association` (`applinks` for `/save` and `/s/*` paths; `APPLE_TEAM_ID`, `IOS_BUNDLE_ID`) and `/.well-known/assetlinks.json` (`ANDROID_PACKAGE`, `ANDROID_SHA256`), served with correct content types; app side: `app.config.ts` associated domains / intent filters for `app.<domain>` (or the chosen link domain) and `app/save.tsx` route that adds the item to the deck (Catch flow) or opens it; web fallback: the same route on the web app.
9. **Share pages** `/s/[token]` (server-rendered on Vercel): fetches `GET /v1/share/:token` preview → title, "made by", language, item count, sample phrases, OG image (satori at request, cached), CTA to import in the app/web app, and a **"Report this deck"** link (Turnstile → `POST /v1/share/:token/report`); invalid or **revoked** token → friendly "This deck is no longer shared" page (404, `noindex`); share pages are `noindex` by default (user content is never part of SEO).
10. **Web account-deletion request** `/account/delete` (Play's required web URL; also linked from the store listing): explains what is deleted and what is anonymised (04 §14) → email + Turnstile → `POST /v1/account/delete-request` → code entry → `POST /v1/account/delete-confirm` → confirmation; never reveals whether an email has an account.

## Out of scope
Blog/CMS, paid ads pages, Thai pages for English phrases (flagged off), app store listings (T37).

## Files and directories
As in `scope_paths`.

## Acceptance criteria
- [ ] Pricing page values come from the plan catalog + price config (test changes a fixture price and sees the page change); trial text says annual only; Founders card hidden when unavailable.
- [ ] SEO: with a fixture manifest containing verified, `ai_checked` and `auto` items, pages are generated **only** for the verified ones; the build fails when a verified-pack item lacks audio; every page has canonical, `hreflang`, JSON-LD, audio elements with CDN URLs from the manifest, tone glyphs with accessible names, and the deep-link CTA.
- [ ] Deep-link files validate (JSON shape, content type, app ids from env); the app `save` route adds the item via the Catch flow (jest-expo) and handles a missing item gracefully.
- [ ] Share page: valid token renders preview + OG meta + made-by + report link; invalid or revoked token → the "no longer shared" 404; pages are `noindex`; no owner ids or emails leaked; the report form posts the token.
- [ ] Account-deletion page (`account-delete-page.test.ts`): request → code → confirm flow against a mocked API; identical response for unknown emails; accessible labels.
- [ ] Playwright + axe on `/`, `/th/`, `/pricing`, one phrase page: no serious/critical violations; reduced-motion mode disables animations; the tone demo plays audio on tap.
- [ ] Lighthouse (orchestrator) ≥95 in all four categories on `/` and a phrase page; `pnpm verify:task T38` passes.

## Verification commands
```powershell
pnpm --filter @repo/site test
pnpm --filter @repo/site build
pnpm --filter @repo/site e2e
pnpm --filter @repo/app test -- deeplink
pnpm verify:task T38
```

## Owner inputs needed
Domain/DNS, Search Console submission (300 pages first; ≥70% indexed within 4 weeks is the business exit), store URLs and app ids, optional design pass with the `website-craft` workflow. **If absent:** env placeholders; deep-link files generated but not deployed.

## Pitfalls
- Google's scaled-content policy: never generate pages from unverified or machine-only content; keep each page genuinely useful (audio, tones, notes).
- Keep first-party JS minimal on SEO pages (islands only where interactive).
- AASA must be served without a redirect and with `application/json`.

## Split plan
- **T38.A** Run A (items 1–5 incl. 3b). Acceptance: `pricing.test.ts`, `landing.spec.ts`.
- **T38.B** Run B (items 6–10). Acceptance: `seo-pages.test.ts`, `deeplink-files.test.ts`, `share-page.test.ts`, `account-delete-page.test.ts`, `save-route.test.tsx`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T38.A"` or `"T38.B"`).
