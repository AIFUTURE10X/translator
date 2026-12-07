# 05 · Roadmap

**Plan by gates, not dates.** Dates below are estimates with ranges; a milestone is done when its exit checks pass, and the **cut line** (§7) decides what slips. Task IDs (T01–T41) are the Codex briefs in `codex/tasks/` (69 planned runs with their splits); owner actions are `O-xx` (register in §10); device checklists are `DC0–DC4`; business track items are `B0–B8`.

---

## 1. Shape of the plan

```
P0 Protect prototype ──► M1 Spikes ──G0──► M2 Foundation ──► M3 API platform ──► M4 Translate ──DC1──► (web alpha)
      (wk 0–1)            (wk 1–5)          (wk 3–8)          (wk 6–13)           (wk 10–14)
                                                     M5 Content & Thai packs (wk 7–15, reviewer-bound) ─┐
                                                                    M6 Learn (wk 12–17) ◄──────────────┘
                                                                    M7 Speak (wk 13–17) ──DC2
                                                                    M8 Monetise/onboard/comply/PWA/admin (wk 14–19) ──DC3──► WEB PAID BETA (+ prototype sunset)
                                                                    Beta 4–6 wks ──G1──► M9 Hardening & stores ──DC4──► PUBLIC STORE LAUNCH (≥4–6 wks after beta opens)
M10 Landing & SEO: waitlist now (T06) ─── landing from wk 12 ─── SEO pages once verified content is published ─── live at launch
Business track B0–B8 runs in parallel from day 0.
```

---

## 2. Gates and device checklists

### 2.1 Gates

| Gate | When | Pass criteria (all) | If it fails |
|---|---|---|---|
| **G0 · Platform & audio** | End of M1 | On the owner's iPhone and a mid-range Android: streamed NDJSON PCM plays via `react-native-audio-api` (**FFmpeg disabled**) + `expo/fetch` (first audio <1 s on LAN, no audible gaps, Stop ≤100 ms, replay without request); PCM mic → valid 16 kHz WAV transcribed; RevenueCat sandbox purchase on 3 platforms (web on the D11 engine); Better Auth anonymous → linked keeps **all** progress (new user id with rows moved in one transaction, incl. linking into an existing account); guest purchase survives linking; `codex exec` shakedown passed on Windows; ADRs 0001–0006 and 0008 accepted (0007 TTS output rights may stay "pending counsel") | Streaming fails → Fallback A (unary cached MP3) or B (Expo DOM component). Web billing/auth fails → hosted checkout link + webhook into the same `entitlements` table. **Reopen the platform only if iOS fails both audio fallbacks** |
| **G1 · Beta signal** | End of the web paid beta (4–6 weeks) | ≥5% of signups start a trial; ≥30% of trials convert (if fewer than 30 trials have ended, extend the beta rather than guess); D1 ≥35%; D7 ≥15%; **≥10 paying founders or ≥10 paying web Plus subscribers** (Founders is below the cut line and may not exist); **blended AI cost ≤25% of net revenue at 2027 list prices** — at the observed paying share, or after re-projecting the beta's usage under the next step of the pre-agreed cost-fallback ladder (04 §17.4), which is then switched on before launch; learning outcomes reported (01 §9.2); crash-free ≥99.5%; no open P1 bugs | No public store launch. Fix onboarding and the first win; apply the next fallback-ladder step (config); rerun a 2-week beta cycle |
| **G2 · Product–market pull** | Store launch + 8 weeks | D30 ≥7%; trial→paid ≥30%; refunds <5%; blended AI cost within target; true retention at due within 5 points of target retention | Narrow to the best-converting segment (likely partners) and pause everything else |
| **G3 · Expansion allowed** | ~6 months after launch | ≥300 payers; ≥$2K MRR; one acquisition channel with a repeatable cost per payer | No second Tier-A language, no Pro tier, no Teacher Studio, no hotel product |
| **GT · Tone gate** | Before any tone verdict ships (v1.1) | Real-audio forced alignment works; tone verdicts agree with native raters on ≥80% of a 50-clip set including deliberately wrong-tone clips; Azure only if the M1 spike showed it catches wrong tones | Tone Mirror ships overlay-only (no verdict) or waits |

### 2.2 Device checklists (owner; mandatory; ~20–40 min each)

Codex can't feel haptics or hear audio. These never block a Codex task, but they block the milestone.

| ID | At | Checks on iPhone + mid-range Android (+ desktop browser where relevant) |
|---|---|---|
| **DC0** | G0 | Streaming audio (latency, gaps, Stop, replay) with FFmpeg disabled, mic capture, sandbox purchase/restore/cancel, guest purchase then link, sign-in deep link, session survives restart |
| **DC1** | End of M4 | Text → result → audio (fresh <1.2 s, cached <300 ms); hold-to-talk on both OSes; photo from camera and gallery; "What is this?"; Save & Learn card flight + haptic; airplane-mode phrase search; error states readable; Arabic output renders RTL; Report on a result |
| **DC2** | End of M7 | 5 full Daily sessions with no dead ends; Tone Duel audio + feel (timer off works); Say it verdicts sensible for 10 phrases; one full Scene per launch scene (AI-character disclosure visible); earcons never overlap speech; reduced motion + large text + "can't listen now"; **VoiceOver and TalkBack through a Daily session and Tone Duel**; create a deck, add a typed phrase, share it and import it on the other device; the owner imports their prototype export |
| **DC3** | Before the web beta opens | Beta invite code gate; onboarding ≤90 s (18+ first; AI-processing card); first win; paywall renders; web purchase (link account first, EU withdrawal notice) unlocks Plus; trial reminder received; account deletion completes in app (store-subscription warning shown); export downloads; Help & feedback sends diagnostics; **install the web app on Android Chrome and iOS Safari and cold-start it in airplane mode**; legal links work; VoiceOver pass of the paywall |
| **DC4** | Before store submission | TestFlight + Play internal builds: IAP sandbox purchase/restore; notifications; deep links; offline pack download + review in airplane mode; VoiceOver/TalkBack through onboarding, a session and the paywall; cold start <2.5 s on the Android; store age-signal behaviour where available |

---

## 3. Timeline assumptions

- Week 0 = 2026-09-29. Solo owner available ~10–15 h/week for accounts, reviews, device checks and decisions.
- Claude orchestrates **≤3 parallel Codex runs** with non-overlapping scopes (`codex/run-order.md`); **69 planned runs** (41 briefs + pre-declared splits) in 25 waves, plus ~10–15 retries.
- Per run: Codex 20–60 min (in the background); Claude's independent verification and review 15–45 min; merge. Claude's review and the owner's device checks are **serial bottlenecks** — the plan budgets for them.
- **~25% slack** is built into every range. Model IDs/prices are verified at build time; a surprise here adds days, not weeks, because of the registry.

| Weeks | Build | Business | Target date (range) |
|---|---|---|---|
| 0–1 | **P0** (T01–T05) + T06 waitlist (waves 0–3) | B0 starts (company decision O-31, accounting O-30, D-U-N-S, org accounts, domains, trademark screen, Vercel Pro for the site O-35) | P0 deployed by 2026-10-06 (≤10-10) |
| 1–5 | **M1** spikes (T07–T09) → **G0** (waves 2–6) | Reviewer recruiting; interviews start | G0 ~2026-11-03 (range 10-27 → 11-24; iOS half waits for the Apple org account) |
| 3–8 | **M2** foundation (T10–T16) | | |
| 6–13 | **M3** API platform (T17–T24) | Vercel Pro + services at the first staging deploy (T24.B1) | |
| 7–15 | **M5** content (T29) — reviewer-bound | Review rounds incl. **audio review** | ≥300 verified items (audio-verified) by wk 15 |
| 10–14 | **M4** translate (T25–T28) → **DC1** → web alpha (5–10 friendly users) | | Web alpha ~2027-01-05 (≤2027-01-26) |
| 12–17 | **M6** learn (T30–T32) | Tutor pilot recruited (B8) | |
| 13–17 | **M7** speak (T33–T34) → **DC2** | Founders offer copy + beta invites prepared | |
| 14–19 | **M8** monetise, onboard, comply, web shell, admin (T35, T36, T39, T40, T41) → **DC3** | Company, web billing engine live, legal review done, support mailbox | **Web paid beta opens ~wk 19 = 2027-02-09 (range wk 18–23 → 02-02 … 03-09)** |
| 19–25 | Beta (4–6 weeks) → **G1** | Sequential price cohorts (01 §7.2) | G1 ~2027-03-16 (≤2027-04-20) |
| 19–25 | **M9** launch hardening & store submission (T37) → **DC4**; TestFlight/Play testing run **during** the beta | Store listings, ASO, review notes | |
| 24–31 | **Public store launch** — at least 4–6 weeks after the beta opens and only after G1 | Apple Search Ads test ($300–500) | **~wk 26 = 2027-03-30 (range wk 24–31 → 03-16 … 05-04)** |
| 12–25 | **M10** landing & SEO (T38) | Creator outreach | Live with the store launch |
| launch + 4–8 wks | **v1.1 (M11)** | Household/couple campaign | |
| launch + 8 wks | **G2** | | |
| launch + ~6 months | **G3** | Hotel/tutor product only after G3 | |

### 3.1 Critical path (owner-bound items that can't be parallelised by Codex)

1. **Company jurisdiction (O-31) → company (O-11) → D-U-N-S (O-12) → Apple organisation enrolment (O-13)** (days to weeks). Blocks iOS device builds on the org account, TestFlight, IAP products and the D11 web-billing choice. Start **day 0**. (If it lags, run the Android half of M1 first; G0 waits for iOS.)
2. **Native reviewer throughput**: ~400 items + ~1,600 audio clips + 6 scenes + 50-word tone list + ~40 minimal-pair sets + Thai UI strings + a 10% second review. Two reviewers, contracts with IP assignment before the first file. Budget 2–3 review rounds.
3. **Store review** (1–7 days per submission; a rejection adds a cycle). Submit TestFlight/Play testing during the beta, not after it.
4. **Claude review + owner device checks** at each milestone (DC1–DC4).
5. **Legal review** of privacy/terms (incl. Thai versions, EU withdrawal wording, GDPR representative question) and the Gemini age terms before the first charge.

---

## 4. Phase 0 — protect the live prototype (week 0–1)

**Situation:** the GitHub repo is public; `/api/translate/{text,tts,voice,image}` accept anonymous POSTs with no auth, rate limit, quota, input caps or language validation (PIN removed in d2b76ae); `targetLang` is interpolated into the prompt and raw model text is returned, so `/text` works as a free general chat API; ten scripted requests could burn ~$5–15/min until Google's quota stops them — and then real users get 429s [BE][QA]. The model migration work is **already committed and pushed** (`15d98b0` "Switch translation to OpenAI and update Google TTS", on `origin/master`): translation runs on OpenAI `gpt-6-luna`, unary and streamed TTS on `gemini-3.8-flash-tts` with an **unverified** voice field, vision still on `gemini-2.5-flash`, STT on Groq `whisper-large-v3`. Vercel deploys `master`, so production **probably already serves** that code (verify). Only the `.gitignore` `.env*` line is uncommitted; `.claude/` is untracked.

### 4.1 Owner actions — today (~1–2 hours, no code)

| ID | Action |
|---|---|
| **O-01** | Google Cloud (project behind `GOOGLE_AI_API_KEY`): restrict the key to the Generative Language API; **lower per-model quotas** (e.g. 60 requests/min and 2,000/day) — quotas cap, budgets only alert; budget alerts at $10/$25/$50; confirm billing is on (paid-tier data terms); review 30 days of usage; if you rotate the key, **stay in the same project** (a new project may lose 2.5-model access) |
| **O-02** | Groq and OpenAI (production translation uses the OpenAI key): set spend limits / project budget; review usage |
| **O-03** | GitHub: make `AIFUTURE10X/translator` **private** (no secrets were found in history [QA]); Vercel keeps deploying from a private repo |
| **O-04** | **Branch and live check:** `git switch -c p0/base 15d98b0`; commit **only** `.gitignore` (`git add .gitignore`, never `git add -A` — `.claude/` must stay out); run `npm test` and note the result in `docs/phase0.md`. Then **check production**: translate EN→TH and TH→EN on the live site and note in `docs/phase0.md` which provider/model Vercel's env and logs show and whether it works (this decides T03's default provider, D28). Claude commits `codex/AGENTS.prototype.md` to `p0/base` as `AGENTS.md` before T02 |
| **O-05** | Create an Upstash Redis database (free, Singapore); choose an access code; set in Vercel production: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `ACCESS_CODE_SHA256`, `ACCESS_COOKIE_SECRET`, `DAILY_AI_CALL_CAP`, `AI_ENABLED=true` |
| **O-06** | **Emergency brake:** if P0 code can't be deployed within 48 h, remove `GOOGLE_AI_API_KEY`, `OPENAI_API_KEY` and `GROQ_API_KEY` from Vercel production and redeploy (the app stops translating but can't be abused) |
| **O-09** | For local prototype use after T02: put `ACCESS_CODE_SHA256` and `ACCESS_COOKIE_SECRET` in your own `.env.local` (Codex never touches it); file mode (`file://`) no longer works for gated calls |

### 4.2 Codex tasks on the old repo (worktrees from `p0/base`)

| Task | What | Size |
|---|---|---|
| **T01** | Codex shakedown on Windows (throwaway repo, `node --test`, exact commands): stdin spec, worktree, output schema, `-o`; measures network, write boundary, temp dirs, **loopback**, **headless Chromium**, AGENTS pickup; decision table (WSL2 / `--no-e2e` / schema fallback) | S |
| **T02** | Server guard: HMAC access cookie via `POST /api/unlock` (`Secure` only over https), `AI_ENABLED` kill switch, Upstash per-IP limits (30/min, 300/day) + date-keyed global daily cap, **fail closed**; language enums; caps; voice/media allowlists by magic bytes; stable error codes; key in `x-goog-api-key`; `server.cjs` gets `/api/unlock`, no CORS `*`, no crash on bad URLs; one sanctioned test change (tts-streaming #2) | M |
| **T03** | Models & structured output: `TRANSLATE_PROVIDER` flag with the default recorded by O-04 (expected OpenAI); Gemini path on `gemini-3.5-flash-lite` (minimal thinking; no 2.5 access issue); vision thinking off per the verified field; TTS request shape **verified** (voice field) for both paths; retry only for translate/vision (injectable delay); Groq `whisper-large-v3-turbo` + language hint + real MIME; **no raw-text fallback** | M |
| **T04** | Client hardening (after T03): unlock screen; `apiFetch` tolerates non-JSON and maps codes; `AbortSignal.any` fallback for older Safari; voice/photo send `tts:false`; client image downscale; MediaRecorder MIME detection + track cleanup; **stop persisting base64 audio in localStorage and guard every write**; **"Export my deck (JSON)"**; a banner telling every prototype user that Export works without the code | M |
| **T05** | `vercel.json` (`sin1`, CSP, Permissions-Policy, nosniff, Referrer-Policy; drop the no-op rewrite); GitHub Actions running `npm test`; `.env.example` + `!.env.example`; `.codex/` and `.claude/` ignored; engines `>=22` + `.nvmrc` 24; LICENSE (all rights reserved) | S |

### 4.3 Deploy and freeze

| ID | Action |
|---|---|
| **O-07** | Merge T02–T05 into `p0/base` → `master`; deploy; live smoke (`npm run smoke` from T03): TH↔EN text, Play audio, a 12 MP photo, a voice clip; verify 401 without the cookie and 429 after the limit with curl; record in `docs/phase0.md`. Only then consider switching `TRANSLATE_PROVIDER` by env |
| **O-08** | **Freeze** prototype feature work. It stays live, gated, as the owner's personal tool and demo until the new web app replaces it; the sunset release (T41, M8) and the redirect (O-38) move every user over (D29) |

**P0 exit:** production returns 401 without the cookie; limits and kill switch verified; no provider text in any error; the 44 original tests (one sanctioned update) + new tests green; export JSON downloaded and stored safely.

---

## 5. Build milestones

Each milestone lists **automated exit checks** (Codex/CI-verifiable) separately from the **device checklist** (owner).

### M1 · Spikes and evals (weeks 1–5) → G0

- **Goal:** replace guesses with numbers before committing product code.
- **Runs:** T07.A/B native audio spike · T08.A/B AI bake-off harness (translation golden set incl. `gemini-3.5-flash-lite` vs `gemini-3.1-flash-lite` vs `gpt-6-luna`; TTS blind test incl. Azure HD `MAI-Voice-2` and ElevenLabs; STT CER incl. `gpt-transcribe`; Azure wrong-tone check; YIN pitch prototype; verify-models with sunsets) · T09.A/B auth + billing spike (new-id link + merge; D11 engine incl. lifetime product).
- **Deliverables:** runnable code in `spikes/`; **ADRs** 0001 platform, 0002 native audio & recorder (react-native-audio-api vs `expo-audio` PCM stream), 0003 model defaults (translate/enrich/STT/vision + fallbacks + sunsets), 0004 TTS voices & fallback vendor, 0005 tone-scoring feasibility, 0006 auth & billing, **0007 TTS output rights**, **0008 Expo SDK (D43)**; model registry seed values with verified IDs and prices.
- **Automated exit:** spike unit tests green (NDJSON parser, WAV encoder, resampler, chrF, CER, YIN on synthetic sweeps, PGlite link and merge tests).
- **Device:** **DC0**.
- **Owner actions:** O-13, O-15, O-17, O-21, O-22, O-23, O-24.
- **Depends on:** T01; P0 deployed (T07's "stream from prototype" screen).

### M2 · Foundation (weeks 3–8)

- **Goal:** a monorepo Codex can work in safely, with the core logic and shells.
- **Runs:** T10 scaffold (verify-task with base refs, overlap and env checks, SPDX/native license gate, NOTICE) · T11.A/B core model & registry · T12 FSRS + deck logic + identity (L1–L12) · T13 audio Player (A1–A7) · T14 AudioController (U1–U14, E1–E3) · T15.A/B/C UI tokens, Feel kit, i18n namespaces · T16.A/B app shell (store-compliant config) + LocalStore.
- **Automated exit:** `pnpm install --frozen-lockfile && pnpm verify` green on Windows PowerShell and Ubuntu CI; gitleaks + license check green; Playwright smoke on the web export with no serious axe issues; LocalStore contract suite green on both adapters; app-config test (FFmpeg off, permission strings, privacy manifest).
- **Device:** app shell boots on Android emulator, web, and an EAS iOS dev build (quick check, part of DC1 prep).
- **Owner actions:** O-16 branch protection after T10.

### M3 · API platform (weeks 6–13)

- **Goal:** every AI call authenticated, consented, rate-limited, validated, metered, costed and able to fail over to another vendor; learner data that syncs and merges correctly.
- **Runs:** T17.A/B API scaffold + DB schema (identity, decks, anonymised retention) · T18.A/B auth, merge, consents, deletion/export, authorization matrix · T19.A/B quotas, spend guard, ledger, daily cost report · T20.A/B AI ports, registry, prices, fakes · T21.A/B Gemini + cross-vendor fallback adapters · T22 `@repo/storage` + `/v1/tts` (S1–S9) · T23 translate/voice/image/enrich · T24.A1/A2 sync, decks, sharing, reports, feedback, retention · T24.B1 deploy + nightly · T24.B2 eval suites.
- **Automated exit:** pipeline-order test (incl. consent); authorization matrix; deletion leaves zero user-owned rows and no identifying data; capability matrix incl. cross-vendor fallbacks; S1–S9; sync convergence and **two-device identity** property tests; `pnpm smoke:deploy` green against the preview in fake mode; eval suites run on fakes.
- **Owner actions:** O-15 (Vercel Pro, Neon, R2 + CDN domain, Upstash, Sentry, Resend, PostHog; separate production Google Cloud project), O-25; approve the first `smoke:live` run.

### M4 · Translate experience (weeks 10–14) → DC1 → web alpha

- **Goal:** the best Thai translator a learner has used; every result is a learnable, reportable object.
- **Runs:** T25 app client, lazy attested session, audio adapters, e2e server · T26 translate screen (tone chips, report, AI-processing consent) · T27 voice + photo input · T28.A sync engine + offline · T28.B history + Catch.
- **Automated exit:** Playwright (fake API): type → result → play → stop → replay without a request; Arabic renders `dir="rtl"`; swap after auto-detect; fake-mic voice flow; 12 MP photo uploads ≤1.5 MB; reverse-direction save stores target-side audio (L12); aliases applied on pull; offline phrase search; axe clean; 375 px layout.
- **Device:** **DC1**, then share the web alpha with 5–10 friendly users.

### M5 · Content engine and Thai packs (weeks 7–15, parallel)

- **Goal:** ≥300 native-verified, audio-verified Thai items (target ~400), as data not code.
- **Runs:** T29.A (tone calculator, legacy import, lint) · T29.B (generate, check with back-translation, judge, review with a 10% second review) · T29.C (audio batch, per-clip audio review, publish).
- **Automated exit:** `content:lint` green; publish refuses unreviewed items and un-reviewed clips; re-running `content:audio` uploads nothing new; manifest checksum verifies.
- **Owner/reviewer exit:** 100% of MVP items `native_verified` with reviewer + date; 10% second-reviewed with disagreements resolved; every clip `audio_verified`; IP assignments signed; 4 launch scenes reviewed; tone golden list reviewed (no `provisional` entries).
- **Owner actions:** O-18, O-26; run `content:*` with real keys on the owner's machine (Claude can drive it).

### M6 · Learn core (weeks 12–17)

- **Goal:** a daily session people come back for, and decks people can teach with.
- **Runs:** T30.A/B exercise engine, composer, rhythm/streak (pause, weekend mode), reminders · T31.A session · T31.B1 pack upgrade + prototype import · T31.B2 packs + offline downloads · T31.B3 decks (create, add typed phrases, edit, reorder, share with "made by", revoke, recipient progress), card actions (suspend, delete + Undo, report) · T32 Tone Duel (timer adjustable).
- **Automated exit:** composer within ±20% of 2/5/10 min; distractors never equal the answer; tone-minimal distractors for Thai; DST/timezone rhythm tests; offline session with zero network requests; pack v1→v2 keeps progress; prototype import counts; **create deck → add phrase → share → import in a second context**; Tone Duel convergence in simulation.
- **Device:** part of **DC2**.

### M7 · Speak (weeks 13–17) → DC2

- **Goal:** the paid "I actually said it" experience.
- **Runs:** T33 Say it (intelligibility, override, side-by-side replay, voice consent) · T34.A/B Scenes (server + content; UI with AI-character disclosure and per-reply Report).
- **Automated exit:** Say it verdicts match golden fixtures; **no audio persisted**; consent gates; drift detector regenerates once; minute cap ends a scene gracefully; recap creates cards with `source=scene`; ledger ≤$0.02 per scene-minute at 2027 prices; p50 turn latency measured on staging (<2.5 s).
- **Device:** **DC2**.

### M8 · Monetise, onboard, comply, web shell, operate (weeks 14–19) → DC3 → **web paid beta**

- **Goal:** able to charge honestly on all three platforms; operable without SQL; web beta opens to invited waitlist users; prototype users are moved over.
- **Runs:** T35.A/B billing & entitlements (full event mapping, lifecycle analytics, trial/renewal/habit emails, account-first web checkout, EU withdrawal notice, billing-issue banner) · T36.A/B1/B2 onboarding (18+ first; AI-processing consent; language-aware), account & privacy, Help & feedback, analytics (explicit config), Sentry, legal + acknowledgements · **T39** web PWA shell (offline cold start, update prompt, manifest/icons, install guidance, **beta invite gate**) · **T40** admin CLI, report triage + digest, beta invites, support runbooks · **T41** prototype sunset release (old repo).
- **Automated exit:** RevenueCat payloads (every type incl. refund-as-cancellation and TEST) update entitlements idempotently; founders counter refuses the 201st; reminders scheduled correctly; onboarding ≤90 s and ≤10 screens; **"No" at 18+ leaves zero server rows**; deletion leaves an empty account and anonymised retained records; export contains every category; event schema lint (no PII); offline cold reload completes a session; admin commands audited.
- **Device:** **DC3**.
- **Owner actions:** products live in RevenueCat and stores + D11 engine live; O-27 grace periods + SBP; Vercel Pro confirmed; legal review done (O-19); company exists and owns billing; support mailbox (O-29); uptime monitor (O-36); **O-39 open the beta** (invite codes via `pnpm admin invites:create`, beta gate on, founders flag, waitlist emails with invite links); in-app beta feedback prompts on (flag); deploy T41 the same day; tutor pilot starts (B8).
- **Exit:** **web paid beta opens** (Plus + Founders-if-available on web). Beta runs 4–6 weeks → **G1**.

### M9 · Launch hardening and store submission (weeks 19–25) → DC4 → public launch

- **Runs:** T37.A (Maestro flows, full Playwright + axe incl. RTL pseudo-locale, a11y fixes ≤15 files, performance budgets) · T37.B (k6 abuse/load, runbooks incl. maintenance calendar and incident notice, uptime + Sentry alerts + Renovate, restore drill, **unit-economics, data-room (P&L, CAC/payback, support/refunds) and learning-outcome reports**, transfer checklist, store assets and compliance checklist, release workflow).
- **Automated exit:** Maestro green on iOS + Android preview builds (EAS Starter); axe no serious/critical; Lighthouse (web app) perf ≥85 mobile, a11y ≥95, PWA installable; k6: 1,000 req/min from one IP blocked, session farming blocked, simulated list-price spend <$1; restore drill documented with timings; store metadata within limits (title "Sayloop: Thai Translator").
- **Device:** **DC4**.
- **Owner actions:** O-28 store submission (privacy labels incl. AI processing, Data safety form, **18+ via Apple's "Override to Higher Age Rating"**, review notes + demo account, account-deletion URL); TestFlight/Play testing during the beta; O-34 Apple Search Ads + attribution.
- **Exit:** **public store launch after G1 passes, at least 4–6 weeks after the beta opened.**

### M10 · Landing page and programmatic SEO (T06 now; T38 weeks 12–25)

- **Runs:** T06 waitlist one-pager (P0 week; UTM, referral links, next-language and teaching questions, currency-aware pricing survey, founders signal; Vercel Pro) · T38.A landing (pricing from `plans.ts`, FAQ, honest-billing promise, legal pages en/th, incident line) · T38.B programmatic phrase pages from **native-verified items only**, deep links (AASA, assetlinks), share pages with OG images + report link, **web account-deletion page**, UTM → PostHog.
- **Automated exit:** Lighthouse ≥95 (perf, a11y, best practices, SEO); CI check that no `auto`/Tier-B item appears in SEO pages; every page has audio + reviewer; canonical + hreflang; sitemap; share pages `noindex`.
- **Owner/business exit:** 300 pages submitted in Search Console, ≥70% indexed within 4 weeks.
- The owner's `website-craft` workflow can drive the design pass (three motion tiers: full, lite, reduce), using the brand kit (O-33).

---

## 6. Business track (parallel)

| ID | When | What | Metric / exit |
|---|---|---|---|
| **B0 · Company & accounts** | Day 0 → wk 6 | O-31 jurisdiction decision (D04 criteria) → O-11 company + company email; O-30 **accounting system + business bank account from day 0**; O-10 trademark knockout (01 §6) + domains + handles; O-12 D-U-N-S; O-13 Apple **organisation** account; O-14 Google Play **organisation** account; O-15 every vendor account under the company; O-16 new private repo; O-17 test devices; O-29 support mailbox; O-33 **brand kit** (logo, app icon incl. maskable/adaptive, splash, OG template, colour tokens handed to `@repo/ui`; also satisfies Apple's check for a website showing the legal entity) due before T37/T38/T39 finals; `docs/transfer-checklist.md` started | Accounts owned by the company; checklist populated; books open |
| **B1 · Demand from day 0** | Wk 0–2 onward | T06 waitlist (segment, next language, "I teach" language, Van Westendorp in the visitor's currency, founders signal, UTM/referrer, referral links, double opt-in) on Vercel Pro; owner posts in expat Facebook groups (Pattaya, Hua Hin, Chiang Mai), r/Thailand, r/learnthai, Thai–farang couple groups — each with its own UTM | ≥1,000 emails by beta (target); channel comparison by UTM |
| **B2 · Interviews & founders** | Wk 1–16 | O-20: 20 interviews (segments 1–3); recruit 50–100 beta users from the waitlist (invite codes); founders offer (web-only lifetime, ≤200) at beta open if the web engine supports it | ≥10 paying founders **or** ≥10 web Plus subscribers during the beta |
| **B3 · Content supply** | Wk 2–15 | O-18: 2 freelance Thai reviewers under contractor + IP assignment; review rounds (items, **audio clips**, scenes, tone list, minimal pairs, Thai UI and legal strings) with a 10% second review | ≥300 verified, audio-verified items by wk 15 |
| **B4 · Web paid beta & pricing** | Wk 19–25 | Invite-gated beta; Plus (+ Founders) on web; **sequential price cohorts** (2-week cycles, 01 §7.2 protocol), weekly ledger review, in-app feedback prompts and Help & feedback triage (D42 SLA) | **G1** |
| **B5 · Store launch & paid acquisition** | Wk 24–31 | ASO (title **"Sayloop: Thai Translator"** (24 chars) placeholder; subtitle "Learn Thai tones & phrases"; keywords learn thai, thai translator, speak thai, thai phrases, thai tones); **Apple Search Ads** first paid channel, $300–500 test with RevenueCat AdServices attribution (O-34) | Cost per trial / per payer; CAC payback in the data room |
| **B6 · Landing, SEO & creators** | Wk 12 → launch + 3 months | T38 site; 300 SEO pages → scale to 3,000 only from verified items; TikTok/Reels formats; affiliate codes (v1.1) | Organic signups; share rate; cost per payer by creator |
| **B7 · B2B pilots** | **After G3** | Tutor Lite pilots at scale; 2–3 **manual** hotel pilots (Pattaya/Phuket/Hua Hin; adult staff) before building anything; legal review of provider terms before any school/teen use | Signed LOIs |
| **B8 · Tutor pilot (beta)** | Wk 12–25 | O-32: recruit **3–5 tutors** from the waitlist's "I teach" segment (any language they teach; Thai first); they build decks (typed phrases, "made by"), share links with their students (adults, 18+), and see opted-in progress | **Success:** ≥3 tutors share a deck with ≥3 students each; ≥50% of those students complete ≥3 Daily sessions in 2 weeks; ≥2 tutors say they'd pay for Tutor Lite. Result decides the v1.2 Tutor Lite scope |

---

## 7. The cut line (enforced)

**Above the line — required for the web paid beta:**
Translate (text, voice, photo, "What is this?") with text-first streamed + cached audio (normal/slow) · tone-coloured, tone-marked romanization with glyphs · Save & Learn (any pair; Tier B labelled "auto") · history & favourites · FSRS Daily session with the core exercise ladder · **≥300** native-verified, audio-verified Thai items (incl. Partner & Family, Pharmacy, Condo & landlord, Immigration packs) · offline packs + zero-network review · **web PWA shell** (offline cold start, update prompt, install) · Tone Duel · Say it (intelligibility + override) · **4** Scenes with recap · **decks: create, add typed phrases, edit, reorder, share with "made by", revoke, import, opt-in recipient progress; card suspend/delete/report** · **reporting of AI output and shared decks** · household/voice-gift/class **schema** · accounts + guest sync + identity merge · Plus monthly/annual + trial and renewal reminders · quotas, rate limits, spend guard, ledger, cost-fallback ladder · 18+ first, AI-processing and voice consents, export, in-app and web deletion, legal pages · analytics (explicit config) + Sentry · **Help & feedback, admin CLI, report triage, beta invite gate** · onboarding with first win · prototype sunset release.

**Below the line — may slip to v1.1 without breaking the paid proposition:**
Items 300→400 · Scenes 5–6 (market, condo landlord) · English starter for Thai speakers (flag; **the owner accepts that the reverse direction may be missing at beta**, D05 — Thai speakers can still save and review English phrases as Tier B) · Founders lifetime (if the web engine can't sell it or billing complexity bites; G1 uses its alternative) · tap-a-word chips · web keyboard shortcuts · weekly recap email · store age-signal native module (self-attestation + 18+ rating stand in).

**Not in MVP (enforced "no" list):** Tone Mirror verdicts, Azure scoring, realtime voice, Script Academy, stories, Pocket Drive, leagues, Life Map, conversation interpreter, Trip Pass, top-ups, Household plan, Tutor classes/assignments, marketplace, hotel B2B, second Tier-A language, custom CMS, Inngest, AI Gateway, web admin UI.

---

## 8. After launch

### v1.1 — M11 (launch + 4–8 weeks): the partner release

- **Household:** create/invite by link (free for 2), shared deck, **voice gifts** (consent from the person recorded; never to AI; never cloned; deletable; **R2 versioning or nightly backup of the private bucket**), phrase of the day, "Say it back", reactions, report/block between members, **Household plan $99/yr** with server-side shared entitlement.
- **Tone Mirror** record-then-overlay (pitch reference extracted at pre-render; low-confidence guard). **Per-syllable verdicts and "right words, check tone" only if GT passes.** Azure th-TH only with GT evidence.
- Thai UI polish + **full English track for Thai speakers** + Thai local pricing.
- **Trip Pass**, **scene top-ups**, 6 more scenes, trip packs.
- Words-at-risk rescue, "Why?" explain, weekly recap card + email, effort milestones, affiliate codes, auto-offer save, server push (incl. web push), App Attest / Play Integrity, store age-signal module (if not at MVP), a flagged low-quality **device-TTS fallback** for Tier-B languages when offline.

### v1.2 — M12 (launch + ~3 months)

Conversation interpreter + recap → Catch · camera menu mode · live Tone Mirror · Shadowing Studio · karaoke highlighting · shareable "Say it right" clips · **Tutor Lite** (class code, assign a deck, progress view; free ≤5 students; scope set by the B8 pilot) · mistake notebook · can-do missions · "Did you use it for real?" check-in · widget · learner dashboard · Life Map · co-op goals · target-retention slider.

### v2 (only after G3)

Vietnamese Tier A (readiness checklist end to end) · Pro tier with realtime scenes (`gemini-3.8-live` / `gpt-realtime-2.1-mini`; ephemeral tokens; caps) · Teacher Studio + AI Lesson Builder (after legal review of provider terms for any minors) · Script Academy · Graded Story Studio · Pocket Drive · adaptive placement · per-user FSRS fitting · Isan/Lao pack (registry entries `lo`/`km` already exist, hidden) · hotel B2B pilots → product only with signed pilots.

---

## 9. Budget snapshot (estimates; verify; excludes the owner's time)

| One-time (or build-period) | Amount |
|---|---|
| Apple Developer (yearly) / Google Play (once) | $99 / $25 |
| Company formation (depends on O-31: Thai company or Singapore entity) + accountant setup | ~$800–3,500 |
| Trademark (US, per class, verify) + Thai DIP filing | ~$350/class + local fee |
| Legal: privacy/terms, EU/UK withdrawal wording, GDPR Art. 27 representative check, PDPA, **Thai versions** | ~$800–2,500 |
| Native reviewers: items + scenes + tone list (~$500–1,500) + **audio review (~40–60 h, ~$400–900)** + Thai UI/legal translation review (~$200–500) | ~$1,100–2,900 |
| Brand kit (designer or tooling) | ~$0–800 |
| Apple Search Ads test | $300–500 |
| Pack audio pre-render / evals / ElevenLabs trial | <$10 / <$50 / ~$5 |
| **Codex usage** for ~69 runs + retries (ChatGPT plan with Codex, or API credits; ~5–6 build months) | ~$20–200/month (verify plan limits) |
| **Claude usage** for orchestration (~5–6 build months) | ~$20–200/month (verify) |

| Monthly at launch | Amount |
|---|---|
| Vercel Pro (API + site; per seat) | $20–40 |
| Neon | $5–20 |
| EAS **Starter** + Maestro/CI usage | $19 + usage |
| Sentry | $0–26 |
| Upstash | $0–10 |
| GitHub private repo: Actions minutes (Playwright Chromium + WebKit per PR, nightly) + Secret Protection | ~$10–60 (verify) |
| Domain + company email hosting | ~$10 |
| Accounting software | ~$15–40 |
| Uptime monitor | $0 (free tier) |
| R2, PostHog, RevenueCat, Resend | ~$0 at launch |
| AI (variable) | Per 04 §17, watched daily via the cost email |

---

## 10. Owner actions register

| ID | Action | Owner | Due | Blocks |
|---|---|---|---|---|
| O-01 | Google Cloud key restriction, lowered quotas, budget alerts, paid tier confirmed | Owner | Day 0 | P0 safety |
| O-02 | Groq/OpenAI spend limits and budgets | Owner | Day 0 | P0 safety |
| O-03 | Make the prototype repo private | Owner | Day 0 | R21 |
| O-04 | `p0/base` at `15d98b0` + commit `.gitignore` only + production live check in `docs/phase0.md` | Owner (+Claude) | Day 0 | T02, T03 default (D28) |
| O-05 | Upstash + access-code env in Vercel production | Owner | Day 0–2 | O-07 |
| O-06 | Emergency key removal (standby) | Owner | If P0 isn't live in 48 h | — |
| O-07 | Deploy P0 + live smoke + curl checks | Owner (+Claude) | After T02–T05 | O-08, T07 prototype screen |
| O-08 | Freeze the prototype | Owner | After O-07 | — |
| O-09 | Local `.env.local` access values for the prototype | Owner | After T02 | Local prototype use |
| O-10 | Trademark knockout, domains, handles | Owner (+lawyer for the finalist) | Wk 0–2 | D03, B5, T37.B, T38 |
| O-11 | Form the company + company email | Owner | Wk 0–6 | O-12–O-15, D11 |
| O-12 | D-U-N-S number | Owner | Day 0 | O-13 |
| O-13 | Apple organisation developer account | Owner | Wk 1–6 | iOS DC0, TestFlight, IAP |
| O-14 | Google Play organisation account | Owner | Wk 1–6 | Play testing |
| O-15 | Vendor accounts under the company (EAS, RevenueCat, web billing engine, OpenAI, Vercel Pro, Neon, R2 + CDN, Upstash, Sentry, Resend, PostHog; production GCP project) | Owner | Wk 1–10 | T09.B device run, T24.B1 deploy |
| O-16 | New private repo; branch protection after T10 | Owner | Wk 0 | T06, T10 |
| O-17 | Test devices (iPhone 12+, mid-range Android 13+) | Owner | Wk 1 | DC0 |
| O-18 | Two Thai reviewers under contract + IP assignment | Owner | Wk 2 | T29 review rounds |
| O-19 | Lawyer review (privacy, terms, subscription terms incl. EU withdrawal, Thai versions, age terms, D04) | Owner | Before DC3 | Beta opening |
| O-20 | 20 interviews; 50–100 beta users | Owner | Wk 1–16 | B2, B4 |
| O-21 | Bake-off runs with 3 native raters (T08) | Owner (+Claude) | M1 | ADRs 0003–0005 |
| O-22 | Device runs for T07/T09 | Owner | M1 | DC0 |
| O-23 | RevenueCat sandbox products (incl. test-arm products) + web engine test mode | Owner | M1 | T09.B, T35 |
| O-24 | OAuth credentials (Apple Services ID + key, Google clients) | Owner | M1 | T09.B, T18 live check |
| O-25 | GitHub secrets for nightly dev keys | Owner | M3 | T24.B1 nightly |
| O-26 | Review rounds (items, audio clips, scenes, tone list, minimal pairs, Thai UI strings) | Owner + reviewers | Wk 6–16 | M5 exit, T34 scenes visible |
| O-27 | App Store Billing Grace Period, Play grace period + account hold, Apple Small Business Program enrolment | Owner | Before live products | T35, DC4, 04 §17.3 margin |
| O-28 | Store submission (privacy labels, Data safety, 18+ rating override, review notes, demo account, deletion URL) | Owner | M9 | Public launch |
| O-29 | Support mailbox on the company domain (`SUPPORT_EMAIL`) | Owner | Before DC3 | T36.B1, T40, D42 |
| O-30 | Accounting system + business bank account | Owner | Day 0 (after O-11) | Data-room P&L |
| O-31 | Company jurisdiction decision with an accountant (D04 criteria) | Owner | Day 0–wk 2 | O-11, D11 |
| O-32 | Recruit 3–5 tutors for the beta pilot | Owner | Wk 12–19 | B8 |
| O-33 | Brand kit (logo, icons incl. maskable/adaptive, splash, OG template, tokens) | Owner (+designer) | Before T37/T38/T39 finals | Store assets, PWA icons |
| O-34 | Apple Search Ads account + RevenueCat AdServices attribution + monthly ad-spend CSV | Owner | Before store launch | Data-room CAC/payback |
| O-35 | Vercel Pro team for the site (T06) | Owner | Wk 0 | Waitlist deploy |
| O-36 | External uptime monitor + alert routing | Owner | Before DC3 | SLO monitoring |
| O-37 | App identifiers: Apple Team ID, bundle id, Android package + signing SHA-256 | Owner | After EAS credentials | T38.B deep links live |
| O-38 | Prototype domain redirect (≥4 weeks after T41; keep `/export.html` and `/sw.js`) | Owner | M8 + 4 weeks | D29 |
| O-39 | Open the web beta: invite codes, beta gate, founders flag, invite emails to the waitlist | Owner (+Claude) | DC3 | B4 |
