# 01 · Product vision

**Status:** final plan, 2026-09-29. **Working name:** Sayloop (placeholder until the checks in §6 clear; see decision D03).
**Evidence tags:** [FE] understand-frontend · [BE] understand-backend · [LRN] understand-learning · [QA] understand-quality · [MKT] research-market · [LS] research-learning_science · [STK] research-stack. Proposal tags: (Rev) revenue, (Eng) engineering, (Del) delight.

> Every model ID, price, store rule and SDK version in this plan came from web pages captured in September 2026. Treat all of them as **verify at build time** (they live in the model registry and price table, never hard-coded; see 04 §6).

---

## 1. Positioning

### 1.1 The thesis

Translation is free and everywhere: Google Translate (~1B monthly users), Papago, Gemini Live and ChatGPT voice [MKT]. AI speaking tutors for the big languages are crowded and heavily funded (Speak >$100M ARR, Praktika ~$20M, Loora raised $22M in Sep 2026) [MKT]. **None of them teaches Thai to English speakers**, and none turns what you translate into what you remember [MKT].

People pay for **structure, memory and trust on top of translation**, applied to a language they have to *live with*. That is the product.

### 1.2 Positioning statement

> **For English speakers who live with Thai** (partners and families of Thais, retirees, long-stay expats and nomads), **Sayloop is the translator that teaches you.** It turns what you needed to say today into a lesson you remember, audio you can copy, and a conversation you can practise.
> **Unlike Google Translate**, it teaches. **Unlike Ling or Duolingo**, it learns from your real life. **Unlike a free AI chatbot**, it remembers what you learned, shows you the tones, and its Thai is checked by native speakers.

- **Store / ad one-liner:** "Translate it today. Say it yourself tomorrow."
- **Three proof points on every surface:** (1) one tap turns any translation into a lesson; (2) tones you can see and hear; (3) Thai checked by native speakers.
- **Honest billing is a selling point:** "We remind you 2 days before your trial ends. Cancel in one tap." Competitors are known for surprise renewals (Praktika, Babbel, Busuu) [MKT].

### 1.3 What we are not

- Not "another Duolingo" (no Thai course; Energy backlash) [MKT].
- Not "another AI tutor" (well-funded incumbents; shallow chats with no memory) [MKT].
- Not a phrasebook, and not a raw translator (a commodity).

---

## 2. Target users and segments

Ranked by motivation × willingness to pay [MKT].

| # | Segment | Evidence of size [MKT] | Job to be done | Plan fit | How we reach them | Release |
|---|---|---|---|---|---|---|
| 1 | **Partners and families of Thais** (foreign partner first) | 10K+ Thai–foreign marriages registered in Bangkok in 2023 alone | "Talk to my in-laws; stop being the outsider at dinner" | Annual Plus now; Household plan in v1.1 | Thai–farang couple creators (TikTok/Reels), partner invite loop, expat Facebook groups | MVP (Partner & Family packs, "dinner with your partner's parents" scene, ครับ/ค่ะ forms). **Household voice gifts in v1.1** (first post-launch release) |
| 2 | **Retirees and long-stay expats** | 100K+ on retirement visas; ~115K expats in Phuket | "Handle the pharmacy, landlord, market and immigration" | High WTP, annual plans, Founders lifetime (web) | Expat Facebook groups (Pattaya, Hua Hin, Chiang Mai), Apple Search Ads "learn thai" | MVP (audio-first, large-text Comfort mode, Pharmacy, Condo & landlord, Immigration 90-day packs) |
| 3 | **Long-stay nomads (DTV visa)** | 35K+ DTV applicants in year one | "Get past survival Thai in 3 months" | Annual Plus, price-sensitive | r/Thailand, r/learnthai, coworking spaces, YouTube | MVP |
| 4 | **Tourists** | 32.9M arrivals in 2025 | "Translate now; work offline" | Trip Pass ($7.99/14 days) | SEO phrase pages, store search | Translator + offline packs at MVP; **Trip Pass in v1.1** |
| 5 | **Thai adults learning English** (the Thai partner first; hospitality later) | Thailand ranks 116/123 on EF EPI; 100K hospitality workers in government training | "English for my partner's family / my job" | Local pricing (~THB 990/yr); Household | Thai-language SEO, LINE, household invites | Tier B (save and review English phrases) at MVP; English starter deck **below the cut line** — the owner accepts it may be missing at beta (D05); full English track + Thai UI in v1.1 |
| 6 | **Tutors / teachers** (any language they teach) | Twee 500K+ teachers; Memrise left a community-course gap [LS][MKT] | "Homework that talks back" | Tutor Pro (~$15/mo) | Tutors bring students; the waitlist's "I teach" segment | **MVP: decks you can author** (type phrases in, auto-enriched), edit and reorder, share by link with **"made by"** attribution, revoke, and — when a learner opts in — see their progress; a **3–5 tutor beta pilot** with success metrics (05 B8). Tutor Lite (classes) v1.2; Teacher Studio v2 **after G3 and legal review** |
| — | **Under-18s / schools** | — | — | — | — | **Not targeted.** Gemini API terms bar apps "likely to be accessed" by under-18s [STK]. Launch 18+ (D06) |

The first 12 months target segments 1–3. Tourists are a funnel (cheap pass + SEO), not the core.

---

## 3. Competitor gaps we exploit

| Alternative | What it does well | The gap (evidence) | Our answer |
|---|---|---|---|
| Google Translate, Papago (free) | Translation, camera, conversation | Doesn't remember or teach what you translate; Practice mode has no Thai; romanization has no tone marks [MKT] | **Catch → Save & Learn loop**; tone-coloured, tone-marked romanization everywhere |
| Gemini Live, ChatGPT voice (free) | Fluent open-ended voice in 40+ languages [MKT] | No curriculum, no memory of your phrases, no tone visualisation, no verified content, no politeness rules | Structure + FSRS memory + tones + native-verified Thai + ครับ/ค่ะ forms |
| Ling ($79.99/yr, ~$149 lifetime) | Default Thai course app | Unreliable voice recognition; crashes [MKT] | "Say it" never blocks progress (intelligibility verdict + "I said it" override); reliability engineered in (04 §8–§11) |
| Duolingo | Habit machine, scale | **No Thai course**; Energy system backlash [MKT] | Forgiving mechanics: Weekly Rhythm, earned streak freezes, **no hearts or energy, ever** |
| Speak, Praktika, Talkpal, Loora | Voice role-play converts to paid | No Thai (except Talkpal); shallow, repetitive; no spaced-repetition memory; trial traps [MKT] | **Scenes built from your deck**, recap feeds back into the deck; honest trials |
| StudyThai.ai, Effortless Thai, Jam Kham | Tone colours, FSRS, script-first | Tone features are becoming table stakes; no translate loop, no couple mode, no voice scenes [MKT] | We match on tones (colour + glyph + Tone Duel at MVP, Tone Mirror v1.1) and **win on the loop, scenes and the household** |
| ThaiPod101 | Big library | "Overwhelming", not interactive [MKT] | 3–7 minute Daily session, one big Start button |
| Reverso / flashcard tools | Save translations as flashcards | Save but don't teach around them [MKT] | Enrichment (syllables, tones, forms, notes, audio at two speeds) + exercises + Say it + Scenes |

**Unclaimed ground** [MKT]: (a) translate-then-learn from your real life; (b) couple/family learning in both directions; (c) Thai tones handled in a way users can trust; (d) later, Isan/Lao phrases for in-laws.

---

## 4. The product in one loop

```
   NEED ──► CATCH (translate text / voice / photo) ──1 tap──► KEEP (enriched card: tones, forms, 2-speed audio)
    ▲                                                                  │
    │                                                                  ▼
 REAL LIFE ◄── RECAP adds phrases ◄── USE (Scene role-play) ◄── PRACTISE (Daily session: FSRS, Say it, Tone Duel)
```

Every arrow is an analytics event (04 §12). Details of the experience are in 03.

### 4.1 Signature features (the demo, screenshot and landing-page moments)

| ★ | Feature | Release | Why it's signature |
|---|---|---|---|
| 1 | **Catch → Save & Learn** | MVP | The loop no free translator has; turns daily utility use into paid learning |
| 2 | **Tone-coloured, tone-marked romanization with contour glyphs** | MVP | The brand's visual signature; readable by colour-blind users |
| 3 | **Say it** (intelligibility verdict, side-by-side replay, "I said it" override) | MVP | Honest speaking feedback that never blocks progress |
| 4 | **Tone Duel** ear trainer | MVP | Tone perception before production; $0 marginal cost |
| 5 | **Scenes** (turn-based AI role-play from your deck, goal cards, recap → cards) | MVP | What converts to paid in the category; none of the leaders offers Thai |
| 6 | **Household voice gifts** (partner records their own voice onto your cards) | v1.1 | The #1 segment's emotional hook and invite loop |
| 7 | **Tone Mirror** (your pitch line over the native line) | v1.1, only after the tone gate GT passes | The most visual "wow"; ships only when its verdicts are trustworthy |

---

## 5. "Any language": honest capability tiers

The owner wants to support learning **and** teaching many languages. We do it without pretending (Del, adopted by both judges):

| Tier | What the learner gets | Launch languages | How a language moves up |
|---|---|---|---|
| **A · Full course** | Native-verified situation packs, pre-rendered audio (normal + slow), tone/pronunciation tools, Scenes, reviewed UI and glosses | **Thai for English speakers.** English starter for Thai speakers (cuttable, beta) | Pass the language readiness checklist (04 §7.4) and gate G3 |
| **B · Learn what you catch** | Translate, save any pair, FSRS review, Say it (STT), exercises; machine glosses and romanization labelled **"auto"** | All ~17 translation languages in the registry, any direction | Golden-set evals + content pipeline, no new code |
| **C · Translate only** | Translation + TTS | Anything the models support that we haven't evaluated | Evaluation |

Rules: Tier-B content is **always labelled "auto"**, never gets a "verified" badge, is **excluded from SEO pages**, and is **never marketed as a course**. This avoids Google's scaled-content-abuse policy and protects trust.

Language order after Thai: English-for-Thais full track (v1.1) → **Vietnamese** as the second Tier-A course (tonal, Azure vi-VN exists; only after G3) → Mandarin, Indonesian, Filipino → Japanese, Korean, Spanish [MKT][LS].

---

## 6. Name candidates (checks required before any spend)

The current brand ("AI Crew Pilot · Thai Learning", "T" icon, "A" logo) can't be sold: inconsistent and Thai-specific [FE][QA]. The new name must be language-neutral, short, distinctive (trademarkable) and suggest the loop. Thai keywords go in the **store subtitle**, not the name. Keep the company/studio name separate from the product name so the product transfers cleanly in a sale.

| Candidate | Idea | Strengths | Watch-outs (check first) |
|---|---|---|---|
| **Sayloop** (default) | Say it, then loop it back into memory | Coined → stronger trademark; names the core mechanic and the north-star metric; any language | "Say"-prefixed marks in classes 9/41; existing small apps |
| **Homeword** | The words of your home (pun on homework) | Warm; fits partners, expats, retirees | Search confusion with "homework"; edtech marks |
| **Kinword** | Words for your kin | Strongest fit for the household story | May read as family-only; genealogy apps |
| **Saywise** | Say it, wisely | Speaking-first promise | Fairly generic; "SayWise" speech tools |
| **Phrasekeep** | Keep every phrase you needed | Describes Save & Learn | Descriptive → weaker mark; flashcard apps |
| **Pasa** | From Thai ภาษา "language"; echoes bahasa | Short, meaningful in SE Asia | Existing companies; may read Thai-only |

Avoid: anything with "-lingo", "duo", "Babel", "Tonal" (fitness brand), or starting with "Ling" (our direct Thai competitor).

**Checks (owner, ~1 day + a lawyer for the finalist; business task B0):**
1. Trademark knockout: USPTO, EUIPO, UK IPO, WIPO Global Brand Database, Thailand DIP — Nice classes 9, 41, 42.
2. App Store and Google Play name collisions (exact and near).
3. Domains: .com, .app, .co.th; social handles (TikTok, Instagram, YouTube, LINE OA).
4. Native-speaker meaning check in Thai (and Vietnamese, Indonesian, Spanish, Japanese for future markets).
5. File in the **company's** name, not personally.

Engineering is never blocked by the name: the brand lives in one constant (`packages/core/src/brand.ts`), the package scope is the neutral `@repo/*`, and the repo folder can be renamed.

---

## 7. Pricing and packaging

### 7.1 Plans

Default prices are set for margin **at 2027 list prices** (Gemini 3.x Flash and Flash TTS prices double on 2027-01-01 [STK], verify). Buyers discount margins that rely on promotional prices [MKT].

| Plan | Price | Contents | Release |
|---|---|---|---|
| **Guest** (anonymous, after the 18+ answer) | $0 | Tiny caps (04 §9.2); **cached audio only** (link an account to hear new phrases); everything syncs; prompted to link an account to keep progress | MVP |
| **Free** (linked account) | $0 | 25 text + 5 voice/photo translations a day; **20 s/day of freshly generated audio** (pack and cached audio unlimited); Survival pack + 1 pack of choice; **50 saved phrases**; **unlimited review and Tone Duel**; 10 Say it checks a day; **3 taster Scenes, lifetime** (≤3 min each); no ads, no energy | MVP |
| **Plus** | **$12.99/month or $69.99/year** (shown as "$5.83/mo, save 55%") | Fair-use translation (2,000 text + 300 voice/photo per month), all packs, offline downloads, Say it 400/month, **Scenes 30 min/month**, Tone Mirror when it ships | MVP |
| **Trial** | 7 days, **annual plan only** | Our own reminder 48 h before the charge (push + email); one-tap cancel links | MVP |
| **Founders lifetime** | $149, **web only, capped at 200 units**, launch window only | Plus for life; Scenes capped at 30 min/month; keep lifetime revenue <15% of total [MKT]; only if the D11 web engine can sell a one-time product | MVP (behind a flag; cuttable) |
| **Household** | $99/year, up to 6 people | Plus for every member; shared decks; voice gifts. (Household linking + voice gifts themselves are free for 2 people because they cost no AI) | v1.1 |
| **Trip Pass** | $7.99 for 14 days, non-renewing | Plus for a trip; afterwards "annual at 30% off" | v1.1 |
| **Scene top-up** | $4.99 per 100 minutes (consumable) | Protects margin on heavy users | v1.1 |
| **Thai local pricing** | ~THB 149/month or THB 990/year | English track for Thai speakers | v1.1 |
| **Pro** | $19.99–24.99/month | Realtime voice (Gemini Live / `gpt-realtime-2.1-mini`) with a larger, capped allowance | v2 (after G3) |
| **Tutor Pro** | Free ≤5 students; ~$15/month ≤30 | Classes, assignments, dashboard | v1.2 (Lite) / v2 (after G3 + legal) |

**MVP SKUs are deliberately few:** `plus_monthly`, `plus_annual` (trial), `founders_lifetime` (web-only, flag). Everything else waits for v1.x so billing and ops surface stay small until G1.

### 7.2 Price experiments (protocol; RevenueCat Offerings + PostHog flags)

**Queue (in order):**
1. **Annual price:** $69.99 (default) vs **$59.99**.
2. **Paywall type:** soft (after the first win, skippable; default) vs **hard-paywall arm** — Scenes, extra packs and saves beyond 20 need a trial; **review, Tone Duel, the Survival pack and the translator stay free** (consistent with 03 §7: review is never paywalled). Benchmarks: hard 10.7% conversion by day 35 vs 2.1% freemium [MKT].
3. **Trial length:** 7 vs 14 days (longer trials 42.5% vs 25.5% conversion) [MKT].
4. **Monthly anchor:** $12.99 vs $9.99.
5. **Founders lifetime:** shown vs hidden to web visitors (hard stop at 200 units).
6. **Scene allowance:** 30 vs 45 minutes (only if the ledger shows headroom).

**Protocol (every test):**
- **Hypothesis** written first (e.g. "$59.99 raises trial starts per paywall view by ≥50% without lowering revenue per paywall view").
- **Primary metric:** revenue per paywall view at D35 (web; RevenueCat + PostHog), with trial-start rate per paywall view as the fast proxy. Annual-plan elasticity can't be observed before renewal — renewal effects are a G2+ question.
- **Guardrails** (a test stops early if any breaks): refunds <5%; D30 not worse by >2 points; AI cost per MAU within the §7.3 targets; **learning outcomes** (§9.2: true retention at due, Understood-rate change) not worse.
- **Sample size per arm** (two-sided α = 0.05, power 80%, conversion from paywall view): baseline 5% → +30% needs ~3,800, +50% ~1,500, +100% ~430; baseline 10% → +30% ~1,800, +50% ~680, +100% ~200. **The beta (50–100 users, ~1,000-email waitlist) cannot reach these**, so beta price tests run as **sequential cohorts** (two weekly cycles per price, the same invite channel, one change at a time) and are read as direction, not proof. Proper splits start after the store launch, minimum 2 weekly cycles, stopping only at the pre-set sample size.
- **Van Westendorp (waitlist, per currency):** compute the acceptable range (point of marginal cheapness → point of marginal expensiveness) and the optimal price point per segment. **Decision rule for D07:** keep $69.99 if it sits inside the acceptable range for segments 1–2; if it is above the point of marginal expensiveness, run the $59.99 cohort first; never price below the point of marginal cheapness.
- **Store products per arm:** each price is a separate product in App Store Connect and Play Console (e.g. `plus_annual` $69.99, `plus_annual_5999` $59.99, `plus_monthly`, `plus_monthly_999`) and on the web engine; RevenueCat Offerings `default`, `annual_5999`, `monthly_999`; the arm is assigned by a PostHog flag and the offering id is logged with `paywall_viewed`.

### 7.3 Why $69.99 / $12.99 (not the category-median $59.99 / $9.99)

Summary (full model in 04 §17): at 2027 list prices, with translation and vision on `gemini-3.5-flash-lite`, the designed-average payer costs **≈ $1.08/month** in AI and a heavy payer at caps **≈ $4.17**. Blended net revenue per payer (65% annual, 60% via stores, web on the D11 engine) is **≈ $7.33** at $69.99/$12.99 vs **≈ $5.92** at $59.99/$9.99. A heavy annual iOS payer at $59.99 would cost ~98% of their net (84% at $69.99). $69.99 sits inside the Thai-specific price band (Ling $79.99, Speak $84, StudyThai $69.99) [MKT].

**The real margin risk is free users**, not payers. A median free MAU costs **≈ $0.04**, the P90 **≈ $0.31**, the mean **≈ $0.06–0.10** at launch caps (04 §17.4). Blended AI ≤25% of net therefore needs **≥ 3.8% of MAU paying at a $0.03 free mean, ≥ 6.2% at $0.05, ≥ 9.6% at $0.08** — above the ~2% freemium benchmark. So the plan pre-agrees a **cost-fallback ladder** (config, not code): free fresh TTS → cached only; then free text 10/day and voice/photo 3/day; then the hard-paywall arm.

| Guardrail | Target |
|---|---|
| Free-user AI cost | **P50 ≤ $0.04, mean ≤ $0.05 per MAU per month** (mean ≤ $0.035 after ladder step 2) |
| Payer AI cost | **≤ 20% of net revenue** |
| Blended AI cost (all users) | **≤ 25% of net revenue** at the observed paying share |
| P90 cost per payer | Watched weekly; caps and top-ups are the ceiling |
| **Public sales gate (G1)** | No store launch until beta ledger data shows blended AI cost ≤25% at 2027 list prices — directly, or after re-projecting the beta's usage under the next ladder step, which is then switched on |

---

## 8. Business model

1. **B2C subscriptions** (Plus, later Household and Trip Pass) through RevenueCat across App Store, Google Play and web (the D11 engine: Paddle as merchant of record, or Stripe). Web checkout first: no store fee (the web engine takes ~5–7%), captures the customer's email, works from share links and SEO.
2. **Capped lifetime** (Founders, web-only, ≤200 units): early cash and advocates, kept under 15% of revenue because buyers value recurring revenue [MKT].
3. **Consumable top-ups** (v1.1) to protect margin on heavy Scene users.
4. **B2B2C tutors** (v1.2 Lite, v2 Studio, after G3): tutors bring students; lower CAC.
5. **B2B hospitality** (later): 2–3 **manual** pilots with hotels in Pattaya/Phuket/Hua Hin before building anything [MKT]. Adult staff only.
6. **Owned content IP**: native-verified item library with provenance (two-reviewer sample), a **pre-rendered, native-reviewed TTS audio library** whose redistribution rights per provider are recorded in ADR 0007 (verify before calling it owned; there are no human recordings at MVP — partners' voice gifts from v1.1 are excluded from IP sold), and the review-log dataset. This is what makes it more than an "AI wrapper" in a buyer's eyes.

Go-to-market order (details in 05 business track): waitlist + interviews + founders (now) → web paid beta → stores + Apple Search Ads (first paid channel) → built-in sharing + creators with affiliate codes → programmatic SEO from verified items → tutors → hotel pilots.

---

## 9. Success metrics

| Type | Metric | Target / use |
|---|---|---|
| **North star** | **Weekly learners who said at least one phrase they saved from real life** | Ties need (translate), memory (learn) and speaking (what people pay for) together |
| Loop health | Save-to-learn rate (cards saved per 100 translations) | Rising week over week |
| Habit | Weekly Rhythm met (e.g. 5 of 7 days) | Primary habit metric; the daily streak is optional |
| Activation | First win completed; first Catch + first Daily session within 24 h | ≥50% of new users |
| Retention | D1 / D7 / D30 by channel and goal | D1 ≥35%, D7 ≥15% (G1); D30 ≥7% (G2; category is 2–3% [MKT]) |
| Monetisation | Trial start rate; trial→paid; annual share; refunds | ≥5% of signups start a trial; ≥30% of trials convert; refunds <5% |
| Unit economics | AI cost per MAU and per payer **at list prices**; P90 cost per payer; cache hit rate | Guardrails in §7.3 |
| Reliability | Crash-free sessions; first-audio latency; "I said it" override rate; zero raw provider errors shown | ≥99.5% crash-free; audio p50 <1.2 s fresh / <300 ms cached; override rate trending down |
| Learning outcome | **Measured** outcomes (§9.2): true retention at due, FSRS calibration, items mastered per active week, tone-perception change, Say-it Understood-rate change | Buyer evidence and experiment guardrails. FSRS *predicted* retention is a model output shown to learners as a forecast — never presented as outcome evidence |

### 9.1 Stage gates (full definitions in 05 §2)

| Gate | When | Pass | If it fails |
|---|---|---|---|
| **G0** Platform & audio | End of M1 spikes | Native streamed audio + PCM mic work on a real iPhone and a mid-range Android (or a pre-agreed fallback is chosen) | Apply the fallback; reopen the platform only if iOS fails both fallbacks |
| **G1** Beta signal | End of the web paid beta | ≥5% signups start a trial; ≥30% of trials convert; D1 ≥35%; D7 ≥15%; **≥10 paying founders or ≥10 paying web Plus subscribers**; **blended AI cost ≤25% of net at 2027 prices** (directly or after the next pre-agreed ladder step); learning outcomes reported | Fix onboarding and the first win before store launch; apply the next ladder step |
| **G2** Product–market pull | Store launch + 8 weeks | D30 ≥7%; trial→paid ≥30%; refunds <5%; blended AI cost within target | Narrow to the best segment (likely partners), pause other work |
| **G3** Expansion allowed | ~6 months after launch | ≥300 payers, ≥$2K MRR, one repeatable acquisition channel | No second Tier-A language, Pro tier or Teacher Studio until it passes |
| **GT** Tone gate | Before any tone verdict ships | Tone verdicts agree with native raters on ≥80% of a 50-clip set that includes deliberately wrong-tone clips | Tone Mirror ships as overlay-only (no verdict) or waits |

### 9.2 Learning-outcome metrics (measured, not predicted)

Computed server-side by `pnpm report:learning` (T37.B) from `review_logs`, `attempts`, `tone_stats` and `cards`; shown on the dashboards, in the data room, and used as **required guardrails for every experiment** (gamification and pricing tests are judged against learning as well as DAU).

| Metric | Formula | Target / use |
|---|---|---|
| **True retention at due** | Share of reviews made at or after the card's due date with rating ≥2 (Hard/Good/Easy), per cohort, compared with the learner's target retention (default 0.90) | Within ±5 points of target (G2) |
| **FSRS calibration** | RMSE between predicted retrievability at review time and the observed recall rate, in 10 equal-width bins (plus the calibration curve) | RMSE ≤ 0.05; drift triggers per-user parameter fitting (v2) |
| **Items mastered per active week** | Cards that became mastered (Review state, stability ≥21 days) ÷ weeks with ≥1 session | Rising over the first 8 weeks |
| **Tone-perception change** | Tone Duel accuracy in a learner's 4th active week minus their 1st (same difficulty level), cohort median | Positive and ≥10 points for learners with ≥8 rounds |
| **Say-it Understood rate on saved items** | Understood share of first vs latest attempts on `origin: 'user'` items (overrides excluded) | Rising; override rate falling |
| Real-world use (v1.2) | "Did you use it for real?" check-in rate after scenes | North-star corroboration |

---

## 10. What makes it sellable

Buyers pay ~3–5x profit (Acquire.com SaaS median 3.9x; Flippa mobile median ~2.9x, top quartile ≥5.4x) and mark down thin AI wrappers, single-provider dependence and promo-price margins [MKT]. Rough value: **$5K MRR ≈ $125–190K; $20K MRR ≈ $500–750K** [MKT]. Target: band 1 within 12 months of launch.

| What a buyer checks [MKT] | What we provide | Built in (task / owner action) |
|---|---|---|
| 12+ months of verified revenue, MRR trend, churn, annual mix | RevenueCat + the D11 web engine from the first charge; read-only buyer access | T35; business track B4 |
| **Books: P&L and seller's discretionary earnings** | Accounting system + business bank account from day 0 (O-30); monthly P&L export feeds the data room | B0; T37.B (`report:dataroom`) |
| Retention and cohorts | PostHog cohorts by channel and goal; monthly data-room export | T36, T37 (`pnpm report:dataroom`) |
| **CAC and payback by channel** | Manual ad-spend CSV + Apple Search Ads attribution via RevenueCat's AdServices integration (O-34) + UTM/referral/creator codes | T06, T37.B, B5 |
| AI margin at list prices; P90 cost per payer; free P50/P90 | `ai_calls` ledger with `cost_micros_list` and effective-dated prices; unit-economics report with store/web fees, infrastructure and reviewer costs | T19, T20, T37 |
| **Learning outcomes** | Measured metrics of §9.2 (`report:learning`) | T37.B |
| No single-provider lock-in | Model registry with a **cross-vendor** fallback per capability; nightly `smoke:live` + `ai:verify-models` (incl. 180-day sunset alerts); monthly failover drill report | T20, T21, T24 |
| Owned IP | Company-owned code, content, domain, trademark; **organisation** Apple and Google developer accounts; reviewer **IP assignments**; the pre-rendered audio library with rights recorded per provider (ADR 0007); private repo with clean history; proprietary LICENSE; license allowlist (SPDX, native-binary scan, no GPL/AGPL shipped) + SBOM + `NOTICE.md` and in-app acknowledgements | B0, T10, T29, T36.B2 |
| Content that's more than prompts | Native-verified items with provenance (`reviewer_id`, `reviewed_at`, 10% second review), audio-verified content-addressed audio library | T29 |
| Founder independence | AGENTS.md, ADRs, runbooks (incl. support, admin, triage, maintenance), admin CLI with audit log, `docs/transfer-checklist.md` from day one, automated jobs, one-command setup (`pnpm verify` on day 1) | T10, T37, T40 |
| Clean transfer | Transfer checklist: App Store/Play app transfer, RevenueCat, web billing engine, domains, provider accounts, accounting. **Sign in with Apple user IDs are tied to the developer team** → we always store a verified email as a second identifier. The privacy policy has a **business-transfer clause** | T18, T36.B2, T37 |
| Compliance | Privacy policy (PDPA, GDPR) with processors, locations and transfer basis, DPAs, retention schedule, AI-processing consent, export + in-app and web deletion working **before any charge**; 18+ policy | T36, T38.B |
| **Support and refunds** | Support mailbox + in-app Help & feedback; SLA and refund policy (D42); support and refund statistics in the data room | T36.B1, T40, T37.B |
| Diversified acquisition | ASO, Apple Search Ads, SEO phrase pages, household invites, creators, tutors | T38; business track |
| Honest growth | No dark patterns; trial and renewal reminders; refund policy page | T35 |

**Structure:** form the company before the first dollar (jurisdiction per D04); every vendor account under a company email; lifetime sales <15% of revenue; when listing, price at or slightly below fair value (20% below draws ~92% serious interest vs ~2% at 20% above) [MKT].
