# Rebuild plan: "AI Crew Pilot · Thai Learning" → **Sayloop** (working name)

*The translator that teaches you the language of your life.* Final plan, 2026-09-29, revised after three critic passes (completeness, executability, reality). It builds on the three strategist proposals (revenue, delight, engineering) and both judges' verdicts, and it is grounded in the seven research and audit files. The revenue plan supplies the business spine, the engineering plan supplies the build spine, and the delight plan's signature ideas are included where they pay off.

> Every model ID, price, store rule and SDK version in this plan came from web pages in September 2026. Treat each one as **"verify at build time"**. They live in the model registry, the price table and the lockfile, never in business logic.

---

## Executive summary (10 lines)

1. **What we sell:** structure, memory and trust built on top of translation, for people who *live* with Thai: partners and families of Thais, retirees, long-stay expats. The core is the loop **Catch → Keep → Practise → Use**. Translation alone is free everywhere, so it is not the product.
2. **Platform (decided):** one **Expo universal app** (iOS, Android and web with a proper service worker), a **Hono API on Vercel Pro in `sin1`**, Neon, Better Auth, RevenueCat, and an **Astro** site. An invite-gated **web paid beta** comes first; TestFlight/Play testing run during it; the **public store launch follows at least 4–6 weeks after the beta opens and only after gate G1**, through EAS cloud builds (no Mac needed). A hard **audio spike gate (G0)** comes first, with two fallbacks already agreed.
3. **MVP:** text, voice and photo translation, text first with streamed audio, every AI result reportable. **Tone-coloured, tone-marked romanization** with glyphs. **Save & Learn** for any language pair, synced across devices without duplicates. An FSRS Daily session. **Tone Duel**. **Say it** (an intelligibility verdict, never a tone score). **4 Scenes**. **Decks you can author and share** (typed phrases, "made by", opt-in learner progress) — the MVP test of teaching, with a 3–5 tutor beta pilot. ≥300 (target ~400) Thai items and their audio verified by native speakers, available offline.
4. **Any language, honestly:** Tier A is a full course (Thai). Tier B is "learn what you catch" for all 17 languages, labelled "auto". Tier C is translate only. A new language is a content job that must pass a readiness checklist.
5. **Price for margin at 2027 list prices:** Plus **$12.99/mo or $69.99/yr** (a $59.99 test arm), a 7-day trial on the annual plan only with our own reminder 48 hours before the charge and a pre-renewal email. Founders lifetime $149, web only, capped at 200 (if the web billing engine supports it). A median free user costs **≈ $0.04/month**, the mean ≈ $0.06–0.10; a **pre-agreed cost-fallback ladder** keeps G1 (AI ≤25% of net) from failing by design.
6. **Cost control is built in:** a fixed request pipeline with consent gates, quotas where cache hits are free, a spend guard that **degrades before it stops**, a list-price cost ledger, a separate production Google Cloud project, **a cross-vendor fallback for every capability**, and nightly checks that fail 180 days before a model shutdown.
7. **Phase 0, this week:** close the open AI proxy on the live prototype (provider quotas, private repo, access gate, fail-closed limits, kill switch, structured output, verified TTS shape). The model migration is already committed (`15d98b0`), so P0 branches from it and a live check decides the default provider. Protect every prototype user's progress: no audio in localStorage and "Export my deck"; a sunset release moves them over later.
8. **The build is 41 Codex briefs (T01–T41) run as 69 planned runs.** Claude writes the tests first and seals a base ref; Codex runs sandboxed with no network and fakes only; Claude verifies every run independently against that base. The owner handles accounts, reviews, device checks and gates.
9. **We move by gates, not dates:** G0 platform → G1 beta signal plus AI cost within target → G2 D30 ≥ 7% → G3 at least 300 payers and $2K MRR before a second language, the Pro tier or Teacher Studio. GT (the tone gate) guards Tone Mirror. Target: web beta around **mid-February 2027**, store launch around **late March–April 2027**, with ranges given.
10. **Built to be sold:** company-owned accounts and IP, books from day 0, verified RevenueCat revenue, cohort, CAC, AI-cost and **measured learning-outcome** reports, content with two-reviewer provenance, an audited admin CLI, support and refund runbooks, a clean private repo with notices and SBOM, and a transfer checklist. The v1.1 **Household voice gifts** release serves the most motivated segment.

---

## Index

| File | What it contains |
|---|---|
| [01-product-vision.md](01-product-vision.md) | Positioning, segments, competitor gaps, signature features, capability tiers, **name candidates (with the checks each needs)**, pricing and packaging, the **price-experiment protocol**, business model, metrics incl. **measured learning outcomes**, gates, what makes it sellable |
| [02-feature-catalog.md](02-feature-catalog.md) | Every worthwhile idea, grouped into 8 pillars, with effort, release (MVP / MVP·cut / v1.1 / v1.2 / v2 / Later) and the task that builds it; ★ marks the 7 signature features; §9 lists what was rejected or deferred and why |
| [03-experience-design.md](03-experience-design.md) | The Feel Contract, the core loop, screens and flows (incl. decks, reporting, help), onboarding (18+ first, ≤90 seconds, language-aware), what "super interactive" means in practice, gamification rules, accessibility, i18n/RTL, `th-tmr` romanization |
| [04-architecture.md](04-architecture.md) | The platform decision, stack, monorepo layout, data model (incl. **two-device identity** and anonymised retention), API and pipeline (incl. consent), AI ports and registry (cross-vendor fallbacks, sunsets), the content pipeline and QA (incl. audio review), audio caching, quotas and spend guard, auth/sync/offline (incl. the web service worker), payments, analytics, security, privacy, testing (with the **per-test mapping of the 44 prototype tests**), CI/CD, the **env inventory**, and a cost model per user incl. free-user P50/P90 |
| [05-roadmap.md](05-roadmap.md) | Gates and device checklists, timeline assumptions, critical path, **Phase 0**, milestones M1–M10, business track B0–B8, cut line, v1.1/v1.2/v2, budget, and the **owner-actions register** (O-01…O-39) |
| [06-decisions-and-risks.md](06-decisions-and-risks.md) | 44 owner decisions, each with a **recommended default** so Codex is never blocked; a 37-item risk register; the legal checklist for before the first charge |
| [codex/AGENTS.md](codex/AGENTS.md) | The `AGENTS.md` for the root of the new repo: stack, Windows-safe commands, sandbox rules (no git writes, no installs, e2e policy), generated shared files, conventions, Feel Contract, content rules, testing, security, definition of done, status report |
| [codex/AGENTS.prototype.md](codex/AGENTS.prototype.md) | The `AGENTS.md` committed to the **old prototype repo** for Phase 0 runs (npm, `npm test`, no deps, no network) |
| [codex/run-order.md](codex/run-order.md) | The per-run loop (prepare → tests first → seal → run in background → verify → merge; reset before a retry), the ordered run list, lanes, dependency graph, 25 parallel waves, owner inputs per task (with the fallback when missing), and the gates within the order |
| [codex/task-result.schema.json](codex/task-result.schema.json) | JSON schema for every Codex final message (`--output-schema`) |
| [codex/codex-task.ps1](codex/codex-task.ps1) | PowerShell runner: `-Stage prepare` (worktree, scaffold, deps; standalone folders via `-WorkDir -IgnoreWorkspace`), `-Stage seal` (base ref), `-Stage run` (UTF-8 stdin, transcript log, timeout, pinned model/effort, independent verification), `-Stage reset` (retry) |
| [codex/tasks/](codex/tasks/) | **T01–T41** self-contained briefs (front matter plus Goal, Prepare, Context, Depends on, Scope, Acceptance criteria, Verification commands, Owner inputs, Pitfalls, Split plan) |

### Task list

| Phase / milestone | Briefs (runs) |
|---|---|
| **P0** protect the prototype (old repo) | T01 codex-shakedown · T02 p0-api-guard · T03 p0-models-structured-output · T04 p0-client-hardening · T05 p0-headers-ci |
| **B1 / M10** demand from day 0 | T06 waitlist-page |
| **M1** spikes → G0 | T07 spike-native-audio (A, B) · T08 spike-ai-evals (A, B) · T09 spike-auth-billing (A, B) |
| **M2** foundation | T10 monorepo-scaffold · T11 core-model-registry (A, B) · T12 core-srs-deck · T13 audio-player · T14 audio-controller · T15 ui-feel-i18n (A, B, C) · T16 app-shell-localstore (A, B) |
| **M3** API platform | T17 api-scaffold-db (A, B) · T18 auth-accounts (A, B) · T19 guard-quota-spend (A, B) · T20 ai-ports-registry (A, B) · T21 ai-adapters (A, B) · T22 tts-audio-cache (+ `@repo/storage`) · T23 translate-endpoints · T24 sync-share-ops (A1, A2, B1, B2) |
| **M4** translate | T25 app-client-audio-adapters · T26 translate-screen · T27 voice-photo-input · T28 history-save-offline (A, B) |
| **M5** content | T29 content-pipeline (A, B, C) |
| **M6** learn | T30 exercise-session-engine (A, B) · T31 learn-ui (A, B1, B2, B3) · T32 tone-duel |
| **M7** speak | T33 say-it · T34 scenes (A, B) |
| **M8** monetise, comply, operate → web paid beta | T35 billing-entitlements (A, B) · T36 onboarding-account-privacy (A, B1, B2) · **T39 web-pwa-shell** · **T40 admin-ops** · **T41 prototype-sunset** (old repo) |
| **M9** launch | T37 launch-hardening (A, B) |
| **M10** landing and SEO | T38 landing-seo (A, B) |

### ID conventions (used consistently in every file)

`T01–T41` Codex briefs, run as `Txx` or pre-declared splits `Txx.A`, `Txx.B`, `Txx.B1` … (69 planned runs) · `P0`, `M1–M10` build milestones, then `M11` (v1.1) and `M12` (v1.2) · `G0–G3` business and platform gates, plus `GT` the tone gate · `DC0–DC4` owner device checklists · `B0–B8` business track · `O-01…O-39` owner actions (register: 05 §10) · `D01–D44` decisions · `R01–R37` risks · ADRs `0001–0008` · spec IDs `A1–A7`, `U1–U14`, `E1–E3`, `S1–S9`, `L1–L12` (the prototype's 44 tests plus new regressions; per-test mapping in 04 §15.3).

---

## How the owner and Claude run Codex through this plan

### Roles

| Who | Does |
|---|---|
| **Owner** | Owner actions `O-xx` (05 §10): accounts, keys, money, store consoles, company setup, native reviewers. Answers decisions (or accepts the defaults). Runs the **device checklists DC0–DC4** on an iPhone and a mid-range Android. Makes the gate decisions. Handles the business track (waitlist, interviews, tutors, founders, beta, launch). |
| **Claude (orchestrator)** | Keeps `docs/progress.md`. For each run: ready check (dependencies, owner inputs, **scope-overlap check**), prepares the worktree (**scaffolds new packages and pre-installs dependencies — Codex has no network**), writes the **acceptance tests first** and confirms they fail, records provider fixtures and pastes verified request shapes, **seals the base ref**, runs Codex **in the background**, **verifies independently** (`pnpm verify:task Txx` against the base ref, plus a diff review for scope, secrets, model IDs and provider-text leaks; runs Playwright outside the sandbox if T01 says loopback is blocked), opens the PR, merges when Linux CI is green. Runs `eval`, `smoke:live`, the content CLI and the admin CLI with the owner's keys on the owner's machine when needed. |
| **Codex CLI 0.156.1** | Implements one brief per run inside its own worktree (`-s workspace-write`, no network, `AI_PROVIDER_MODE=fake`, never touches `.env`, never runs git writes or installs). Changes only the paths in scope. Ends with the JSON status report. |

### The loop (details in [codex/run-order.md](codex/run-order.md) §1)

```powershell
# 1. prepare: worktree + branch + scaffold + pre-installed deps (network is used here, by Claude)
.\codex-task.ps1 -Stage prepare -TaskId T12 -Repo C:\Projects\sayloop -Base main -Deps "ts-fsrs@<pin> fast-check@<pin>" -DepsFilter "@repo/core"
# 2. Claude writes the failing acceptance tests into C:\Projects\sayloop-wt\T12 and commits them
# 3. seal: refs/codex/T12/base = the acceptance commit (verify-task diffs against it)
.\codex-task.ps1 -Stage seal -TaskId T12 -Repo C:\Projects\sayloop
# 4. run IN THE BACKGROUND and poll C:\Projects\sayloop-wt\_out\T12.log
.\codex-task.ps1 -Stage run -TaskId T12 -Repo C:\Projects\sayloop -Spec C:\Projects\sayloop\docs\tasks\T12-core-srs-deck.md
# 5. Claude reviews the diff → PR → CI green → squash merge → docs/progress.md   (retry: -Stage reset, then run again)
```

- **Never trust Codex's self-report.** A run counts only when Claude's independent verification and CI pass.
- **Retry once** (after `-Stage reset`) with the failure log. **Split** after a second failure. Briefs marked "M+split" always run as their pre-declared runs.
- **At most 3 runs in parallel, with non-overlapping scopes.** Shared hot files are generated (route index, i18n namespaces, test factories, e2e seeds, tab badges), so feature runs in the same package can proceed side by side. Linux CI decides disputes. Windows quirks are covered by T01, `.gitattributes`, UTF-8 stdin files, and WSL2 as a fallback.
- **Device-only behaviour** (audio feel, microphone, in-app purchases, haptics, deep links, screen readers) is never a Codex acceptance criterion. It goes on the owner's checklist at the milestone gate.

### What happens first (this week)

1. **Owner, today** ([05-roadmap.md](05-roadmap.md) §4.1):
   - O-01 lower the Google Cloud quotas and set budget alerts (rotate only within the same project).
   - O-02 set spend limits for Groq and OpenAI.
   - O-03 make the repo private.
   - O-04 `git switch -c p0/base 15d98b0`, commit **only** `.gitignore` (never `.claude/`), and check which translation provider production serves and whether it works.
   - O-05 set up Upstash and the access-code environment variables.
   - Keep O-06 (emergency key removal) ready.
2. **Claude and Codex:** T01 shakedown (applies its decision table) → T02 + T05 (+ T06 in the new repo) → T03 → T04 → owner **O-07 deploy + smoke** → **O-08 freeze** the prototype. The owner then clicks **Export my deck** and keeps the file.
3. **Owner, business track B0 (day 0):**
   - Decide the company's country with an accountant (O-31, D04 criteria), then form the company (O-11) and open the books and a business bank account (O-30).
   - Trademark knockout for the name.
   - Apply for a **D-U-N-S** number, then Apple and Google **organisation** accounts. This is on the critical path.
   - Open vendor accounts under a company email; put the waitlist site on Vercel Pro (O-35).
   - Create the new private repo.
   - Recruit 2 Thai reviewers under **IP assignment**.
4. **M1 spikes** (T07–T09) start as soon as T01 passes, and lead to **G0**.

### Where to start reading

Owner: this README → 01 → 05 (incl. the §10 register) → 06 (decisions). Claude: 04 → codex/run-order.md → codex/AGENTS.md → the next brief.
