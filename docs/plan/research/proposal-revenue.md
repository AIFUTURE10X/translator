# Proposal #1: Revenue & Sellability First

**Product:** rebuild of the "AI Crew Pilot · Thai Learning" prototype (C:\Projects\translator)
**Strategist lens:** the fastest credible path to paying users, and a clean asset a buyer will pay for
**Date:** 2026-09-29
**Status:** proposal for owner decision. Nothing in the prototype repo was modified.

**Source key.** Claims taken from the research files are tagged:

| Tag | File (scratchpad/phase1/) |
|---|---|
| [MKT] | research-market.json |
| [STK] | research-stack.json |
| [LSCI] | research-learning_science.json |
| [FE] | understand-frontend.json |
| [BE] | understand-backend.json |
| [LRN] | understand-learning.json |
| [QA] | understand-quality.json |

Model IDs, prices and store rules marked **(verify)** come from web pages captured in September 2026 and must be re-checked at build time. Numbers marked **(my estimate)** are my own modelling from the research's unit prices.

---

## 0. The short version

1. **Sell to people who live with Thai, not hobby learners.** The first wedge is English speakers learning Thai: partners and families of Thais, retirees and long-stay expats, and long-stay nomads. Tourists pay through a short Trip Pass. The first expansion is Thai speakers learning English (adults and hospitality workers). The second is other Southeast Asian relocation languages on the same engine [MKT].
2. **The product is a translate-to-learn loop, not a translator.** You translate what you need, save it in one tap, review it with FSRS spaced repetition, say it out loud, and use it in a short AI role-play scene. Mistakes go back into the deck. Translation is free everywhere, so the loop is what people pay for and what a buyer is buying [MKT][LSCI].
3. **Platform: an Expo universal app (iOS, Android, web from one TypeScript codebase), a Hono API on Vercel Pro, and Neon Postgres, plus a separate static Astro site for the landing page and SEO.** Release the web build first as a paid beta that opens with a link, then the stores about two weeks later. Section 2 has the full reasoning. In short: the owner can ship iOS from Windows through EAS cloud builds, the product depends on audio, buyers value store listings and revenue verified by RevenueCat, and a Capacitor wrapper risks rejection under App Store guideline 4.2.
4. **The MVP takes about 14 weeks and has no extras:**
   - Translate: text, voice and photo, with streamed audio and tone-coloured romanization.
   - Save & Learn, and a Daily session scheduled by FSRS.
   - "Say it" speaking checks and 6 AI Scenes.
   - About 400 Thai phrases checked by native speakers, with cached audio.
   - Accounts and sync, RevenueCat billing, quotas and a cost ledger, and analytics.
   - Everything else waits until paying users show which way to go.
5. **Price for margin at 2027 AI prices:**
   - Free: a capped translator, unlimited review, and the Survival pack.
   - Plus: **$12.99/month or $69.99/year**. The 7-day trial applies to the annual plan only, with a reminder 48 hours before the charge.
   - Trip Pass: $7.99 for 14 days.
   - Founders lifetime: $149, sold on the web only, capped at 200 units.
   - Scene-minute top-ups.
   - Run $59.99/year as a test arm. This departs from the research's recommendation of $9.99 and $59.99; section 6.2 explains why.
6. **Today:** close the open AI proxy. Set provider quota caps, restrict the API keys, add an invite gate, a rate limit and a kill switch. Move off the deprecated models and make the repo private (section 7).
7. **Build for the sale from day one.** That means:
   - The company owns every account.
   - Revenue is verified in RevenueCat or Stripe.
   - Cohort metrics are tracked.
   - AI cost per paying user, at 2027 list prices, stays at or below 20% of net revenue.
   - A fallback provider is wired in and tested.
   - Native-reviewed content has signed IP assignments.
   - Docs and tests mean a buyer doesn't need the owner.
8. **What the business could be worth:** about **$125-190K at $5K MRR** and **$500-750K at $20K MRR** (roughly 3-4.5x profit) [MKT]. The roadmap aims at the first band within 12 months of launch and gives the second a credible path.

---

## 1. Positioning and target users

### 1.1 Thesis

Translation has become a free commodity. Google Translate has about 1B monthly users, and Papago and Gemini Live are free. AI speaking tutors for the major languages are crowded and heavily funded: Speak has passed $100M ARR and Praktika is at about $20M. Nobody in that group teaches Thai [MKT].

People will pay for **structure, memory and trust on top of translation**, applied to a language they have to live with [MKT]. The unclaimed ground has three parts:

- **Translate-then-learn from your real life.** Reverso and flashcard tools save translations but don't teach around them [MKT].
- **Couple and family learning in both directions.** Nobody targets this segment directly [MKT].
- **Thai tones handled in a way users can trust.** Ling's voice recognition gets poor reviews, and romanization without tone marks is the standard failure [MKT][LSCI].

### 1.2 Who pays, in priority order

| # | Segment | Evidence of size [MKT] | What they are trying to do | Willingness to pay and plan | How to reach them |
|---|---|---|---|---|---|
| 1 | **Partners and families of Thais** (foreign partner first; Thai partner joins in v1.x) | 10K+ Thai-foreign marriages registered in Bangkok in 2023 alone | "Talk to my in-laws, stop being the outsider at dinner" | Highest emotional motivation. Annual Plus now; Couple/Family $99/yr in v1.x | Thai-farang couple creators on TikTok and Reels, partner invite loop, expat Facebook groups |
| 2 | **Retirees and long-stay expats** | 100K+ on retirement visas; about 115K expats in Phuket | "Handle the pharmacy, landlord, market and immigration; keep my brain sharp" | High. Responds to lifetime deals and annual plans. Wants audio first and large text | Expat Facebook groups (Pattaya, Hua Hin, Chiang Mai), Apple Search Ads on "learn thai" |
| 3 | **Long-stay nomads (DTV visa)** | 35K+ DTV applicants in the first year | "Get by, be polite, learn efficiently" | Mid and price-sensitive. Annual plan | r/Thailand, r/learnthai, coworking spaces, YouTube and TikTok |
| 4 | **Tourists** | 32.9M arrivals in 2025 | "Translate now, and it has to work offline" | Low and short-lived. Trip Pass $7.99 | SEO phrase pages, App Store search |
| 5 (v1.x) | **Thai adults learning English** | Thailand ranks 116/123 on EF EPI; 100K hospitality workers in government training | "English for my job" | Low per user. Local pricing around THB 990/yr; B2B hotel seats later | Thai-language SEO, LINE, hotel pilots |

The first 12 months target segments 1-3. They are the ones with a recurring need and the money to pay for it. Tourists get a cheap pass and SEO pages. They are a funnel, not the core of the business.

### 1.3 Competitive frame

| Alternative | What it does well | Why our user still pays us |
|---|---|---|
| Google Translate, Papago (free) | Translation, camera and conversation, all free. Google's Practice mode has no Thai yet [MKT] | They don't remember or teach what you translated, and they don't mark tones in romanization |
| Gemini Live, ChatGPT voice (free) | Open-ended voice conversation in 40+ languages [MKT] | No curriculum, no memory of your phrases, no tone visualisation, no verified content, no politeness rules |
| Ling ($79.99/yr, about $149 lifetime) | The default Thai course app [MKT] | Unreliable voice recognition and crashes. It doesn't learn from your real translations |
| Duolingo, Speak, Praktika | Huge scale and polish | **None of them teaches Thai** to English speakers [MKT] |
| StudyThai.ai, Effortless Thai, Jam Kham | Tones, script, FSRS [MKT] | They are course apps with no translate loop, no couple mode and no voice scenes. Tone features alone are no longer enough to stand out |
| ThaiPod101 | Large content library | Users call it overwhelming, and it isn't interactive |

### 1.4 Positioning statement and messaging

> **For English speakers who live with Thai** (partners, expats, retirees), **[Name] is the translator that teaches you**. It turns what you actually needed to say today into lessons you remember, audio you can copy, and conversations you can practise. **Unlike Google Translate**, it teaches. **Unlike Ling or Duolingo**, it learns from your real life. **Unlike a free AI chatbot**, it remembers what you've learned and its Thai is checked by native speakers.

- Tagline options: *"Translate it today. Say it yourself tomorrow."* or *"Learn the language of your life."* [MKT]
- Three proof points to use on every surface:
  1. One tap turns any translation into a lesson.
  2. Tones you can see and hear.
  3. Thai checked by native speakers.
- Honest billing is itself a selling point. Competitors are known for surprise renewals (Praktika, Babbel, Busuu) [MKT]. Use this line: *"We remind you 2 days before your trial ends. Cancel in one tap."*

### 1.5 Name direction

The current brand ("AI Crew Pilot · Thai Learning", a "T" icon and an "A" logo) can't be sold. It is inconsistent and too specific to Thai [FE][QA]. The new name should be **language-neutral**, so it survives expansion, **short and distinctive**, so it can be trademarked, and it should **suggest the loop** of translate, say and keep. Thai-specific keywords belong in the store **subtitle**, which is where App Store and Play search ranking comes from. They don't need to be in the name.

| Candidate | Idea | Pros | Watch-outs |
|---|---|---|---|
| **Sayloop** (my pick if it clears) | Say it, then loop it back into memory | Names the core mechanic. Coined, so stronger as a trademark. Works for any language | Check "Say" marks in the education class |
| **Phrasekeep** | Keep every phrase you needed | Describes Save & Learn directly | More descriptive, so weaker to trademark. Check for flashcard apps with similar names |
| **Kinspeak** | Speak with the people you love | Fits the partner and family wedge | Could read as family-only. Check "Kin" marks |
| **Homeword** | The language of home, with a pun on homework | Warm, fits expats and retirees | Common English compound. Education brands may already use it |
| **Tonemate** | A companion for tones and voice | Signals our tonal strength | Too narrow for non-tonal languages later. Consider it for a feature name (e.g. "Tonemate coach") instead |

Deliberately avoided: anything with **"-lingo"** or "duo" (Duolingo guards its marks aggressively), and anything starting with **"Ling"** (Ling is our direct Thai competitor, so confusion risk is high; that rules out names like "Linger").

**Trademark and naming checks before committing (owner, about 1 day):**
1. USPTO search in classes 9 (software) and 41 (education). Base fee is about $350 per class per application (verify).
2. EUIPO and the WIPO Global Brand Database.
3. Thailand DIP trademark search (Thailand is our first market).
4. App Store and Google Play name collisions.
5. Availability of .com and .app domains and TikTok, Instagram and YouTube handles.
6. A plain-meaning check in Thai (does the name sound like a rude or odd Thai word?).
7. File in the company's name, not personally (see section 6.7).

---

## 2. Platform and stack decision

### 2.1 Decision

**Build an Expo universal app (iOS, Android and web from one TypeScript codebase) in a pnpm/Turborepo monorepo.** Around it:

- A Hono API on Vercel Pro in region sin1.
- Neon Postgres with Drizzle.
- Self-hosted Better Auth.
- RevenueCat for app store purchases, with Web Billing on Stripe.
- Cloudflare R2 for audio.
- Upstash for rate limits.
- Sentry and PostHog.
- A separate Astro static site for the landing page and programmatic SEO.

**Release order:** web paid beta first, then TestFlight and Play testing, then public store launch.

This follows the stack research's recommendation [STK], changed in one respect to keep the market research's web-first advantages [MKT]. Web ships on day one from the same codebase and carries Stripe checkout and SEO traffic. The stores follow within weeks, with no second codebase and no wrapper.

### 2.2 Options scored for this owner

The owner works alone on Windows 11, Codex writes the code, and the goal is to sell the business.

| Criterion (weight) | A. Web PWA only (Vite+TS) | B. PWA now, Capacitor wrapper later | **C. Expo universal + Astro site** |
|---|---|---|---|
| Time to first paid user (high) | **Fastest** (Stripe link-out) | Fast | Fast for the web beta, then stores 2-4 weeks later |
| iOS shipping from a Windows PC (high) | No stores | **Needs Xcode on a Mac** or paid macOS CI for every native build | **EAS Build and Submit compile and upload iOS in the cloud; no Mac needed** [STK] |
| Store presence: search ranking, trust, what buyers value (high) | None. On iOS there's no install prompt, push only works after install, and EU standalone PWAs were removed [MKT][STK] | Yes, but at risk of **guideline 4.2 "repackaged website" rejection** [STK] | Yes, fully native |
| Audio and mic reliability, which the whole product depends on (high) | Weak on iOS: limited background audio, autoplay blocks, MediaRecorder quirks [FE][STK] | Same WebView limits unless native plugins are added | expo-audio or react-native-audio-api: native capture, background playback, lock-screen controls, PCM streams for pitch detection [STK] |
| One subscription system across platforms (high) | Stripe only | RevenueCat can do it, with more plumbing | react-native-purchases runs on iOS, Android and web with shared entitlements [STK] |
| How well Codex works with it (medium) | Good | Good | **Official Expo Codex plugin, MCP server and skills**; create-expo-app generates AGENTS.md [STK] |
| SEO and web acquisition (medium) | Good | Good | Handled by the **separate Astro site**; the app's own web build doesn't need to rank |
| Reuse of current code (low) | Medium | Medium | Low, but the front end is only about 2.7K lines and needs a componentised rebuild anyway [FE][STK]. The server streaming code, the web audio player and the tests carry over |
| **Verdict** | Weak asset to sell, and iOS limits undermine an audio product | Two build worlds plus review risk, and a Mac problem | **Recommended** |

**Also rejected:**
- **Flutter.** It doesn't share code with the TypeScript API, its web output is weak for our needs, and nothing carries over.
- **Separate native Swift and Kotlin apps.** Three codebases is too many for one person.

### 2.3 Honest costs of the Expo choice, and mitigations

| Cost | Mitigation |
|---|---|
| Expo web is heavier and less polished than a hand-built PWA | Treat the web app as a secondary client for the beta, desktop users and checkout. Acquisition pages live on Astro. Set a performance budget and check it with Lighthouse CI |
| The streaming audio player currently exists only for the web | Keep `public/streaming-audio.js` as the `AudioPlayer.web.ts` implementation (it is production-grade and tested [FE]). Write `AudioPlayer.native.ts` on react-native-audio-api. Both share one state machine and one test suite |
| No iOS simulator on Windows | Install EAS development builds on the owner's own iPhone. Run Maestro end-to-end tests on EAS Workflows. Use the Android emulator locally |
| Store review adds lead time | The web paid beta keeps revenue and learning moving while review happens |

### 2.4 Stack

All versions and prices are from [STK] and need re-checking before the M2 scaffold (verify).

| Layer | Choice | Notes |
|---|---|---|
| Monorepo | pnpm + Turborepo | `apps/mobile`, `apps/api`, `apps/site` (M11), `packages/{core,db,ai,content,ui,i18n}` |
| Client | Expo SDK (57 per [STK], verify), Expo Router, Reanimated, expo-haptics, expo-sqlite + Drizzle, i18next + expo-localization | TypeScript strict, Zod at every boundary |
| Audio | react-native-audio-api (native streaming PCM) + expo-audio (recording); web uses the existing Player | Decided by the M1 spike |
| API | Hono on Vercel **Pro** (Hobby is non-commercial only [STK]), Fluid compute, region **sin1** | Hono RPC gives typed clients end to end |
| Database | Neon Postgres + Drizzle | A database branch per pull request |
| Auth | Better Auth (anonymous → linked account, email OTP, Sign in with Apple, Google) | Apple guideline 4.8 requires Sign in with Apple if Google sign-in is offered, and 5.1.1(v) requires in-app account deletion [STK] |
| Billing | RevenueCat (App Store, Play, Web Billing on Stripe) | Free until $2.5K monthly tracked revenue, then 1% [STK] |
| Storage and CDN | Cloudflare R2 | No egress fees; audio stored under content-addressed keys |
| Rate limits | Upstash Redis + @upstash/ratelimit | |
| Jobs | Inngest | Audio pre-generation, trial reminders, account-deletion purges |
| Observability | Sentry + PostHog (analytics, feature flags, experiments) | |
| Landing and SEO | Astro static site on Vercel (M11) | Built from the reviewed content database |

---

## 3. Feature set by release

Rule for every release: **a feature ships only if it moves activation, conversion or retention, or if a buyer checks for it.**

### 3.1 By product area

| Area | **MVP** (launchable and chargeable, about 14 weeks) | **v1.x** (months 4-6) | **v2** (months 7-12) | **Later** |
|---|---|---|---|---|
| **Translate** | Text, voice (hold to talk, 30 s cap) and photo (camera or gallery, downscaled on the phone, OCR and translation in one call) plus "What is this?". Streamed audio at 0.6-1.2x without pitch shift, male and female voice. **Tone-coloured, tone-marked romanization** for each syllable. Polite particle (khrap/kha) set from the user's profile. Detected-language chip, persisted language pair, history and favourites | Face-to-face **conversation interpreter** with a recap of the 5 phrases worth learning (Trip Pass hero feature). Translated text overlaid on the photo | Live Translate premium mode (Gemini Live Translate, about $0.037/min [STK], verify) | On-device offline translation |
| **Learn** | One-tap **Save & Learn** that builds an enriched card (syllables, tones, register note, example, audio from the correct side of the translation). **FSRS** scheduling with a day-based queue and a cap on new cards. **Daily session** of 3-7 minutes. Exercise ladder: listen and pick, see script and pick, tile builder, speak or type the answer. About 400 native-verified phrases in 14 situation packs, including **Partner & Family** packs | "Why?" explain button on any card. Tone calculator for any word. Consonant-class colours. **Mistake notebook**. Graded mini-stories (text plus audio) for Plus | Full Script Academy. Personalised graded stories and audio episodes. Adaptive placement test | CEFR certificates |
| **Any language, any native language** | Data model, language registry and interface strings are language-neutral from day one. **Content ships for English → Thai only** | **Thai → English** direction: Thai interface, English packs, and the Thai partner's side of Couple mode | Second target language if the metrics gate passes (my default: Vietnamese, since tonal, with Azure vi-VN scoring [LSCI]) plus an Isan/Lao "in-laws" pack [MKT] | Indonesian, Tagalog, Khmer, Japanese, Korean, Spanish, all on the same engine |
| **Speak** | **"Say it"** check on any card: record, transcribe with a Thai hint, compare. Result shown as *Understood / Close / Not yet*, with your recording and the native audio side by side. **6 AI Scenes**, turn-based: taxi/Grab, street food, market, pharmacy, meeting your partner's parents, landlord. Each has goal cards, hint and rescue buttons, and a recap that adds phrases to the deck | **Azure pronunciation scoring** (th-TH) as a syllable heatmap [STK]. **Tone Mirror** pitch overlay and **Tone Ear Trainer** [LSCI]. Shadowing mode. 6 more Scenes | **Pro tier** with low-latency Live voice, capped [STK]. Hands-free drill mode | Scenes written by the community or tutors |
| **Teach (people teaching through the app)** | Share a single card or pack as a link (read-only import) | **Couple/Family mode**: shared household, the Thai partner **records their own voice** on cards ("Mum's voice"), sends a phrase of the day and sees progress. Family plan | **Tutor mode**: class code, assign packs and scenes, progress dashboard, tutor-recorded audio, AI lesson builder. Tutor Pro | Marketplace (15-25% revenue share, strict QA [LSCI]). Hospitality English B2B. Schools (blocked by provider age terms, see section 9) |
| **Engagement** | Daily goal, **forgiving streak** (earned freeze, one-day repair), reminder push, session summary, weekly recap email | Home-screen widget, **shareable "Say it right" cards**, couple/friend streaks, words-at-risk rescue | Weekly co-op quests | Opt-in effort leagues only. **No energy or hearts, ever** [MKT][LSCI] |
| **Offline** | Pack text and audio, saved cards, reviews and history all work offline. The translator falls back to **offline phrase search** over packs and saved cards | Downloadable trip packs (airport, allergies, hospital) | Offline audio episodes | On-device models |
| **Business and platform** | Accounts and sync, RevenueCat (Plus, Trip Pass, Founders web-only), quotas and cost ledger, PostHog, Sentry, legal pages, 18+ gate, account deletion and export | Local Thai pricing, Couple/Family plan, minute top-ups, affiliate codes | Pro tier, Tutor Pro | Hotel seats, school contracts |

### 3.2 Deliberately NOT in the MVP

Each of these is an effort sink with no proven revenue yet:
- Realtime Live voice.
- Tone Mirror. It is the signature feature for v1.1, and the M1 spike de-risks it first.
- Script Academy.
- Graded stories.
- Leagues.
- Marketplace, classes and schools.
- More than one target language.
- The hotel B2B product. Run 2-3 manual pilots first [MKT].
- A custom CMS. Content review uses a CSV or Sheets round trip.
- Custom analytics.

### 3.3 Why these MVP choices

- **Scenes are in the MVP** because voice practice is what gets people to pay at Speak, Praktika and Duolingo Max, and none of them offers Thai [MKT].
  - They are cheap to build because they reuse the existing pipeline of STT, translation and streamed TTS.
  - They run turn-based at about **$0.011-0.017 per minute** [STK].
  - The learner sees the transcript and romanization, which suits teaching better than realtime.
- **"Say it" is framed as intelligibility, not a score.**
  - Comparing a speech-to-text transcript against the target tends to *auto-correct* tone errors, so an MVP score would be dishonest.
  - Azure's prosody scoring is **en-US only**, so it won't grade Thai tones [LSCI].
  - "Would a Thai speaker understand you?" is honest, useful and cheap. Real tone scoring (Azure segmental scores plus our own pitch contour) ships in v1.1 once the M1 spike confirms it works.
- **Partner & Family packs are in the MVP** because that segment is our highest-intent buyer and no competitor covers them [MKT].

---

## 4. What "super interactive" concretely means

Interactivity is local UI work, so it costs **nothing per user in AI spend**. It is the cheapest way to raise retention and conversion. That makes it a revenue lever, not decoration.

### 4.1 The core loop

```
   NEED ─────────► TRANSLATE ───(1 tap)───► SAVE & LEARN ──► card flies into deck
    ▲               text/voice/photo            enrichment + cached audio
    │                                                    │
    │                                                    ▼
 REAL LIFE ◄── RECAP adds mistakes ◄── SCENE (use it) ◄── DAILY SESSION (FSRS + "Say it")
 "Did you use it?"   as new cards        goal cards tick      3-7 min, ends with a win
```

Every arrow above is an analytics event (section 5.9). The **north-star metric** is *weekly learners who said at least one phrase they had saved from real life*. It ties together translation (need), learning (memory) and speaking (the thing people pay for).

### 4.2 Signature moments (designed, scripted, instrumented)

| Moment | What happens | Why it sells |
|---|---|---|
| **First words in 60 seconds** (onboarding) | The user hears "sa-wat-dee khrap" with tone-coloured syllables, holds the mic, says it, and gets *"A Thai speaker would understand you"* with a success haptic. The card then flies into their deck | Most trials are cancelled on day 0 [MKT], so the first win has to come before the paywall |
| **Card flight** | Tapping Save sends the card along an arc into the Learn tab badge, with a light haptic tick and the badge counting up | Makes the loop physical and visible, every time |
| **Tone colour language** | Every syllable everywhere is coloured by tone (mid, low, falling, high, rising), with a small contour glyph. Tap a syllable to hear it alone; long-press to hear it slowed | This is the brand's visual signature. It shows well in screenshots and short videos |
| **Scene goal cards** | Goals such as "Get the price under 200 baht" tick off live during the role-play with a success haptic. The recap then shows 3 fixes | Gives the practice an ending and a sense of winning. The recap feeds the deck |
| **Words-at-risk rescue** | "4 words you'll forget this week. Rescue them in 2 minutes" | Uses FSRS predictions and has a guilt-free tone [LSCI] |
| **Weekly recap card** | "You learned 23 phrases from your real life this week", shareable to LINE, Instagram and TikTok | Free distribution [MKT] |
| **Partner's voice** (v1.x) | "Nok recorded this phrase for you." The card plays the partner's voice | Emotional hook and the invite loop for Couple mode |

### 4.3 Micro-interactions and feedback

| Event | Motion (Reanimated) | Haptic (expo-haptics; none on web) | Sound (optional, muted by default when the phone is on silent) |
|---|---|---|---|
| Tap any control | Scale to 0.97 with spring, under 50 ms | Selection tick on key controls | None |
| Translation in progress | Stage text inline: "Listening… Translating… Speaking…"; skeleton result card; **no full-screen blocking overlay** [FE] | None | None |
| Result arrives | Result card fades and slides up; syllables reveal left to right | None | None |
| Audio playing | Karaoke highlight on each syllable, synced to audio | None | Audio itself |
| Hold to talk | Live level meter, countdown ring at 30 s | Light impact on press and release | Soft start and stop blips |
| Correct answer | Green pulse, card flips to the next | Success notification | Short bright earcon |
| Wrong answer | Gentle 6 px horizontal shake, correct answer plays automatically | Warning notification | Low soft earcon (not punishing) |
| Save & Learn | Card-flight arc and badge count-up | Light impact | Paper "tuck" sound |
| Streak kept or freeze used | Small flame grows, or a frost overlay shows | Success notification | Chime |
| Grading a review | Swipe right for Good, left for Again, up for Easy (buttons remain) | Selection tick | None |

**Rules:**
- Honour the reduce-motion setting.
- Never hide state behind animation.
- Every error is an inline card with a Retry action, never `alert()` [FE].

**Latency budgets** (checked in M9):
- Tap feedback under 50 ms.
- Text translation p50 under 1.2 s and p95 under 3 s.
- Cached audio starts under 300 ms; streamed audio under 1.2 s.
- "Say it" verdict under 2 s.
- A Scene turn (end of speech to start of the character's audio) under 2.5 s p50.

### 4.4 Onboarding (90 seconds or less; every step is a PostHog event)

1. **"Who are you learning Thai for?"** The choices are Partner & family, Living here, A trip, or Work. This sets the pack order, which Scenes are featured, and the paywall wording.
2. **"How will you speak?"** The choices are "I'll say khrap (male)" or "I'll say kha (female)". This sets the politeness particle and the default voice [LSCI].
3. **"Read Thai script?"** Yes, or Later (romanization first).
4. **First win.** The user says a greeting and gets the "understood" moment (section 4.2).
5. **"What do you need to say this week?"** Suggestions are pre-filled by goal. The user translates one, saves it, and sees the card flight.
6. **Reminder time.** Ask for notification permission here, in context, never cold.
7. **Soft paywall.** "Start your 7-day free trial (annual). We'll remind you 2 days before." The user can skip to Free. An experiment arm tests a hard paywall (section 6.4).

---

## 5. Architecture sketch

### 5.1 Shape

```
apps/mobile (Expo: iOS/Android/web) ──HTTPS/NDJSON──► apps/api (Hono @ Vercel sin1)
     │ expo-sqlite (Drizzle): cards, review_log, history, packs, audio files        │
     │ AudioPlayer.web.ts (ported streaming-audio.js) / .native.ts                  │
     ▼                                                                              ▼
 R2/CDN audio (content-addressed) ◄── Inngest jobs (pregen, transcode, reminders, purge)
                                                                                     │
 guard pipeline: session → Turnstile(anon web) → rate limit → quota → zod → handler │
                  → packages/ai (ports + registry + fallback) → cost ledger → error map
                                                                                     ▼
                         Neon Postgres (Drizzle)   Upstash Redis   RevenueCat webhooks
                         PostHog (events/flags)    Sentry          apps/site (Astro, M11)
```

### 5.2 Language-neutral data model (Drizzle, abbreviated)

This extends the content model proposed in [LRN] and [LSCI]. **Content**, **user progress** and **billing** are kept strictly separate. Content fixes then reach users without losing their progress, which is the core flaw of today's copy-into-card design [LRN].

| Table | Key fields | Notes |
|---|---|---|
| `languages` | `code` (BCP-47), `name_native`, `script`, `dir`, `tone_system` (none/thai5/viet6/…), `romanization_scheme`, `segmenter`, `tts_voices[]`, `stt_locale`, `pa_locale`, `politeness_rules` jsonb, `status` | Replaces the two copies of the 17-language list [BE][FE] |
| `concepts` | `id`, `gloss_en`, `category`, `cefr`, `situation_tags[]` | The 121 current phrases become the seed concept list [LRN] |
| `items` | `id` (stable ULID, never derived from the text), `concept_id?`, `lang`, `text`, `romanization {scheme, text, syllables[{text, rom, tone}]}`, `variants[{register, speaker_gender, text}]`, `tokens[]`, `usage_note`, `culture_note`, `source` (curated/user/ai/scene), `verification` (ai_draft/ai_checked/**native_verified**), `reviewer_id`, `reviewed_at`, `version` | Removes the "ครับ/ค่ะ" slash-in-text bug [LRN] |
| `glosses` | `item_id`, `native_lang`, `text`, `verification` | Supports any learner native language |
| `audio_assets` | `hash` (PK), `item_id?`, `lang`, `voice`, `style`, `speed`, `provider`, `model`, `url`, `duration_ms`, `format` | Content-addressed (section 5.6) |
| `packs` | `id`, `owner` (system/user/household/tutor), `target_lang`, `title` i18n, `level`, `item_ids[]` in authored order, `version`, `visibility`, `license` | Fixes the reversed teaching order [LRN] |
| `profiles` | `user_id`, `native_lang`, `ui_lang`, `speaker_gender`, `targets[{lang, level, daily_new}]`, `romanization_pref`, `show_script`, `age_confirmed_18`, `goal` | |
| `cards` | `id` (client ULID), `user_id`, `item_id`, `origin` (pack/translation/scene/partner), `favorite`, `deleted_at` | The user's link to an item. User-created items are owned by the user |
| `review_states` | `user_id`, `card_id`, `skill` (recognize/recall/listen/speak), FSRS fields, `due_on` (date in the user's timezone) | Derived: rebuilt by replaying the log |
| `review_logs` | `id` (client ULID), `user_id`, `card_id`, `skill`, `rating`, `exercise_type`, `latency_ms`, `reviewed_at`, `device_id` | **Append-only.** Used for sync, fitting FSRS parameters, analytics and later tutor dashboards |
| `history` | `user_id`, `src_lang`, `tgt_lang`, `src_text`, `result` jsonb, `created_at` | Kept for 90 days by default, and the user can clear it |
| `scenes`, `scene_sessions` | persona, goals, vocab item ids, level; per session: seconds used, recap, transcript (kept 30 days) | |
| `households`, `household_members` (v1.x); `classes`, `assignments` (v2) | Roles are designed in now so v2 doesn't need a rewrite [LSCI] | |
| `entitlements` | `user_id`, `entitlement` (plus/trip/founder/family), `store`, `expires_at`, `rc_app_user_id` | Mirrored from RevenueCat webhooks |
| `usage_ledger` | `user_id`, `period`, `meter` (translate/voice/photo/tts_s/stt_s/scene_s/pa_checks/explain), `qty` | Quota checks read this |
| `ai_calls` | `request_id`, `user_id`, `capability`, `provider`, `model`, `units_in/out`, **`cost_usd_list`**, `latency_ms`, `cache_hit`, `fallback_used`, `status` | **The buyer-facing cost evidence** |
| `model_registry` | `capability`, `lang` or `*`, `tier`, `priority`, `provider`, `model`, `params`, `unit_prices`, `enabled` | Section 5.4 |
| `content_reports` | `user_id`, `item_id`, `reason` | Feeds the QA queue |

### 5.3 The engine is multi-language; the content ships Thai-first

- **Adding a language** means adding a `languages` row, a content pack produced through the pipeline (LLM draft, rule checks, native review, batch audio), glosses for each native language, and interface strings. **It needs no code change** [LSCI].
- **Launch gate for a language:**
  - TTS quality has passed a blind native-speaker test.
  - Speech-to-text passes its golden set.
  - A pronunciation-scoring route exists.
  - At least 300 verified items are ready [LSCI].
- **Thai-specific logic** lives in pluggable rule modules: a tone calculator from the spelling (consonant class, open or closed syllable, vowel length, tone mark) and particle rules. Other languages add their own module or none.

### 5.4 AI provider abstraction and model registry

**Ports** live in `packages/ai`. Each has Zod input and output schemas. Adapters are built on Vercel AI SDK where it supports the call [STK]:

- `Translator`: structured output with the translation, detected language, per-syllable romanization and a register note.
- `Enricher`: builds card enrichment.
- `Explainer`
- `SceneLLM`
- `SpeechSynth`: streaming and unary.
- `Transcriber`
- `PronunciationScorer`: v1.1.
- `VisionOCR`: OCR and translation in one call [BE].

**Middleware on every call:**
- Timeout, with one jittered retry on 429 or 503 for unary calls.
- Circuit breaker.
- Fallback chain.
- Cost-ledger write.
- Error mapping to stable codes. Raw provider text never reaches the client [BE].

**Registry:** a row per (capability, language, tier) with a priority-ordered fallback chain and unit prices. Switching models is **a change to a registry row, backed by an eval run, not a code change** [STK]. The `tier` dimension lets free users go to cheaper routes. Example: free-tier dynamic Thai TTS could go to Azure Neural (about $16 per 1M characters with 0.5M free characters a month [STK]) if the blind test rates it acceptable.

**Candidate defaults.** All come from [STK] and all need confirming by the M1 evals and a re-check of IDs and prices (verify):

| Capability | Default candidate | Fallback | Guardrails |
|---|---|---|---|
| Translate plus romanization | Gemini 3.1 Flash-Lite, minimal thinking, JSON schema | gpt-6-luna or gpt-5.4-nano | Language codes come from an **enum** and are never interpolated from the client. User and OCR text are passed as delimited data [BE] |
| Enrich, explain | Gemini 3.8 Flash, low thinking, prompt layout that benefits from caching | Claude Haiku 4.5 or gpt-5.4-mini | Result cached per item |
| TTS, Thai | **Gemini 3.8 Flash TTS**. *Flash-Lite TTS does not support Thai* [STK] | Azure Neural th-TH (Premwadee, Niwat) | One model for both streamed and unary audio, fixing today's two-model mismatch [BE] |
| Speech-to-text | Gemini 3.5 Transcribe with a language hint | gpt-4o-mini-transcribe or Groq whisper-large-v3-turbo | 30 s cap, allowlisted MIME types |
| Scene LLM | Flash-Lite with cached scene context | Flash | Target language pinned and drift detected from the transcript [LSCI] |
| Pronunciation (v1.1) | Azure Pronunciation Assessment th-TH (segmental) plus **our own pitch contour** for tones | STT-compare "intelligibility" | Azure prosody scoring is en-US only [LSCI] |
| Realtime (v2 Pro) | Gemini Live or gpt-realtime-mini via ephemeral tokens | none | Minute caps, context compression [STK] |

**Evaluation harness** (`packages/ai/evals`):
- A golden set per language and capability: 200 EN↔TH translation items, 100 STT clips, 30 TTS phrases.
- Scored with chrF, an LLM judge and native spot checks.
- Runs in CI on any prompt or registry change with recorded fixtures.
- Runs **nightly against the live APIs** on a small sample, to catch a model sunset like the one that broke production in fb9afc4 [QA].

### 5.5 Cost and abuse controls (the guard pipeline)

Every AI route runs these steps in order [BE][STK]:

1. **Session.** A Better Auth session, either an anonymous device session or a linked account.
2. **Bot check.** Cloudflare Turnstile for anonymous web users.
3. **Rate limit.** Upstash, per user plus per IP and device. Default: 30 requests/min, with bursts allowed.
4. **Quota.** `usage_ledger` checked against the user's entitlement. On failure, return `QUOTA_EXCEEDED` with an upsell payload.
5. **Validation.** Zod checks, with language enums and hard caps:

   | Input | Cap |
   |---|---|
   | Text | 1,000 characters (4,000 on Plus) |
   | TTS | 400 characters per call |
   | Audio | 30 s, allowlisted types webm/ogg/mp4/wav |
   | Images | 1.5 MB after downscaling on the phone, jpeg/png/webp/heic only |
   | Voice | Allowlist |

6. **Handler**, which calls the provider through the registry.
7. **Cost ledger write.**
8. **Error mapper.** Returns a stable code and a requestId.

Beyond the pipeline:

- **Global circuit breakers.** A per-provider daily spend counter in Redis. At 80% of budget, degrade: cheaper routes and no fresh TTS for the free tier. At 100%, stop AI for free users; paid users continue up to a hard ceiling.
- **Provider-side backstops.** Lower RPM and TPM quotas in Google Cloud and spend limits at Groq, OpenAI and Azure. Budget alerts only alert; they don't cap spend [BE].
- **Realtime (v2).** Short-lived ephemeral tokens and session caps [STK].

### 5.6 Audio caching

This is the biggest margin lever [STK][BE].

- **Key:** `sha256(provider|model|voice|locale|style|speed|normalized_text)`. The file goes to R2 as Opus or AAC and is served from the CDN with an immutable cache header.
- **Curated content:** pre-generate everything with the Batch API (50% off): 2 voices × 2 speeds. For about 400 items that is roughly 70 minutes of audio, **about $2 one-time** (my estimate at the 2027 TTS rate). Even 30 languages × 2,000 phrases comes to about $40-81 [STK]. Packs download as a versioned JSON file plus an audio manifest, and the phone stores them with expo-file-system (Cache Storage on web). **Never store base64 in localStorage** [FE][LRN].
- **Dynamic text:**
  - The first request streams NDJSON PCM, keeping today's protocol, which is well built [BE].
  - The server copies the stream as it goes. On `done`, it writes the clip to R2 (transcoded to Opus by an Inngest job, or requested in a compressed format if the TTS API supports it, verify).
  - Later identical requests from any user are CDN hits.
- **Translations:** a memo table keyed on (normalized text, source, target, model version) with a TTL.

### 5.7 Auth and sync

- **Guest first.** An anonymous session is created on first launch. Linking email OTP, Apple or Google keeps all progress (Better Auth's `onLinkAccount` [STK]).
- **Local-first learner state.** The phone's SQLite database is the source of truth offline. The phone pushes `review_logs` batches with client-generated ULIDs; the server applies them idempotently. `review_states` are **rebuilt by replaying the log** with the same `packages/core` FSRS version, so the result is deterministic and has no conflicts. Card metadata uses last-writer-wins on `updated_at`. The phone then pulls changes since its cursor.
- **Nightly Neon backups**, plus a monthly test restore. "Zero lost progress" is a stated SLO (section 5.11).
- **Import from the prototype.** A one-time "Import from old app" path reads a JSON export of `thai_learning_cards_v1` and maps it to new item IDs by matching the Thai text [LRN].

### 5.8 Payments and entitlements

- **RevenueCat is the single source of truth.** Its webhooks mirror into `entitlements`, and the quota middleware reads that table. Products:
  - `plus_monthly`, `plus_annual` with a 7-day trial.
  - `trip_14d`, non-renewing.
  - `founder_lifetime`, web only.
  - `scene_minutes_100`, consumable.
  - `family_annual` (v1.x).
- **Web billing:** Stripe through RevenueCat Web Billing. Consider a merchant of record for VAT and GST on web sales, such as Stripe Managed Payments at +3.5% [STK]; this is an open decision in section 9.2.
- **Per-storefront feature flag for the iOS link-out.** US link-outs currently pay Apple 0%, but the Supreme Court will hear Apple's appeal from October 2026. EU fees change on 2026-10-01 [STK].
- **Honest billing**, which is also marketing:
  - Our own reminder 48 hours before the trial ends (RevenueCat trial-start webhook schedules an Inngest job, sent by push and email).
  - One-tap cancel on web.
  - Deep links to "Manage subscription" in the stores.
  - Dunning on Play, because 31% of Play cancellations are billing failures [MKT].
- **Household entitlements (v1.x)** are granted server-side to household members, so a Thai partner on Android can share a plan bought on an iPhone.

### 5.9 Analytics and observability

**PostHog event taxonomy.** Names and properties are fixed in `packages/core/analytics.ts` so Codex can't drift:

| Group | Events |
|---|---|
| Acquisition | `app_opened`, `signup_linked` (UTM and referrer from the web) |
| Activation | `onboarding_step`, `first_win_completed`, `first_translation`, `first_save` |
| Loop | `translation_completed{mode}`, `card_saved{origin}`, `session_completed{minutes, cards}`, `say_it_result{verdict}`, `scene_completed{goals_met}`, `recap_cards_added` |
| Monetisation | `paywall_viewed{placement, variant}`, `trial_started`, `purchase{product}`, `trial_converted` (from RevenueCat), `quota_hit{meter}` |
| Retention | Computed D1/D7/D30 cohorts by acquisition channel and by `goal` |

**Operations:**
- Sentry on phone and server, with PII scrubbed and releases tied to EAS builds.
- Structured logs with a requestId on every call.
- Per-stage latency timings.
- A `/health` endpoint that checks configuration and provider reachability without exposing secrets [QA].

**Weekly business dashboard.** This doubles as the buyer's data room:
- MRR and ARR (gross and after store fees), trial starts, trial→paid, share of revenue on annual plans, churn, refunds.
- Cohort retention.
- **AI cost per MAU and per payer at list prices**, P90 cost per payer, gross margin.
- CAC by channel.

### 5.10 Testing, CI and the Codex workflow

**Tests:**
- Vitest for units. Keep the prototype's rule of **mocking only at the provider boundary** [QA].
- MSW-recorded provider fixtures.
- Hono contract tests.
- Property tests for FSRS.
- Content-lint tests: every item has tone-marked romanization, audio for 2 voices and a gloss; no "/" in text sent to TTS; no personal names [LRN].
- Playwright for web, with axe accessibility checks.
- **Maestro** end-to-end flows on EAS Workflows [STK].
- The eval harness (section 5.4).
- **Ported acceptance specs:** the prototype's streaming scenarios (playback starts before the stream completes; abort on stop, clear, voice change and disconnect; no caching of partial audio; no credential in URLs) become the spec for the new AudioPlayer and the speech endpoint [QA].

**CI (GitHub Actions)** on every pull request: install, lint (Biome), typecheck, unit and contract tests, content lint, build, and a license scan that fails on GPL or AGPL in shipped code. Each pull request also gets a Vercel preview, a Neon branch and an EAS preview update. The master branch is protected.

**Codex execution model** (Claude orchestrates, Codex implements):
- **AGENTS.md at the repo root** includes:
  - Exact commands: `pnpm i`, `pnpm verify` (lint, typecheck, test), `pnpm -F <pkg> test`.
  - "Never call real AI providers in tests."
  - "All provider calls go through `packages/ai`."
  - "Every AI route uses `guard()`."
  - "All UI strings go through i18n."
  - "Scripts must run on Windows PowerShell *and* Linux CI (use Node scripts, not bash)."
  - "Do not add dependencies without listing them in the task output."
- **One task = one worktree = one pull request.** Each task changes about 500 lines or fewer, touches one package plus its tests, and **lists its acceptance tests before any implementation**.
- **Invocation (sketch):** `codex exec -s workspace-write --worktree -C <repo> --output-schema tasks/result.schema.json -o runs/<task>.json "<task spec>"`. The result schema is `{status, summary, files_changed[], tests_added[], commands_run[], open_questions[]}`.
- **Claude verifies independently** by re-running `pnpm verify`, reading the diff, and checking that the acceptance cases exist and fail without the change. Only then does it open or merge the pull request. Codex's self-report is never taken as proof.
- **At most 2-3 Codex tasks run in parallel**, and only across different packages (API, mobile, content), to avoid merge conflicts.
- **The owner's role at the end of each milestone** is a 20-minute on-device checklist on their own iPhone plus the Android emulator. Codex can't feel haptics or hear audio.

### 5.11 Reliability SLOs (the owner's "super good and reliable")

| Target | Value |
|---|---|
| API availability | 99.5% monthly |
| Translation latency | p95 under 3 s |
| Crash-free sessions | 99.5% or better |
| Lost learner progress | **Zero**, backed by the append-only log, sync, backups and a tested restore |
| Curated content native-verified at launch | 100% |
| Content error reports triaged | Within 72 hours |
| Monthly provider-fallback drill | Pass. Fallback is forced on in staging and the smoke tests pass |

---

## 6. Monetisation, pricing and sellability

### 6.1 Plans

| Plan | Price | What's included | Purpose |
|---|---|---|---|
| **Free** | $0 | 25 text and 5 voice/photo translations a day. Survival pack plus 1 pack of the user's choice. Save up to **50** phrases. **Unlimited review** (it costs us nothing [MKT]). 10 "Say it" checks a day. **3 taster Scenes, lifetime.** No ads, no energy system | Acquisition, SEO landing, daily habit |
| **Plus** | **$12.99/month** or **$69.99/year** (shown as "$5.83/mo", "save 55%"). 7-day trial on the annual plan only, with a reminder at 48 hours | Fair-use translation (2,000/month, 300 voice/photo). All packs, offline mode, Scenes **45 minutes/month**, "Say it" 400/month, explanations, Mistake notebook, Tone Mirror (v1.1) | Core revenue |
| **Trip Pass** | $7.99 for 14 days, non-renewing | Plus features for 14 days. After the trip: "Keep learning: annual at 30% off" | Monetises tourists [MKT] |
| **Founders lifetime** | $149, **web only, 200 units**, launch window only | Plus for life, with Scenes capped at 30 min/month | Early cash and advocates. Keep under 15% of revenue, because buyers discount lifetime sales [MKT] |
| **Scene top-up** | $4.99 per 100 minutes | Consumable | Protects margin on heavy users [MKT] |
| **Couple/Family** (v1.x) | $99/year for up to 6 people | Household, partner voice, shared decks | Wedge segment, invite loop [MKT] |
| **Thailand local pricing** (v1.x) | About THB 149/month or THB 990/year | Thai → English direction | Volume market [MKT] |
| **Pro** (v2) | $19.99-24.99/month | Live realtime voice with a larger allowance | Priced for realtime cost [STK] |
| **Tutor Pro** (v2) | About $15/month for up to 30 students; free for up to 5 | Classes, assignments, dashboard | B2B2C distribution [MKT] |

### 6.2 Why $69.99/$12.99 rather than the research's $59.99/$9.99: unit economics at 2027 list prices

The research recommends category-median prices [MKT][STK], which is a reasonable place to start. But Gemini 3.x Flash and Flash TTS prices double on 2027-01-01 [STK]. Buyers discount margins that rely on promotional prices [MKT]. So I model at 2027 list prices.

**The unit costs used** [STK]:

| Meter | Cost at 2027 list price |
|---|---|
| Translation (Flash-Lite) | $0.00031 per call |
| TTS | $0.027 per minute |
| Speech-to-text | $0.005 per minute |
| Azure pronunciation check | about $0.0015 per attempt |
| Explanation (3.8 Flash with cached context) | about $0.0037 (my calculation from [STK] prices) |
| Photo | about $0.0008 |
| Turn-based Scene | $0.017 per minute |

**AI cost per paying user per month (my estimate):**

| Meter | Designed average payer (qty) | Cost | Heavy payer at caps (qty) | Cost |
|---|---|---|---|---|
| Translations | 400 | $0.12 | 2,000 | $0.62 |
| Fresh TTS, after cache | 8 min | $0.22 | 30 min | $0.81 |
| Speech-to-text | 10 min | $0.05 | 30 min | $0.15 |
| Photos | 20 | $0.02 | 100 | $0.08 |
| "Say it" (Azure from v1.1) | 150 | $0.23 | 400 | $0.60 |
| Explanations and enrichment | 60 | $0.22 | 300 | $1.11 |
| Scene minutes | 25 | $0.43 | 45 | $0.77 |
| **Total** | | **≈ $1.29** | | **≈ $4.14** |

**Net revenue per payer per month after store and payment fees:**

| Plan | iOS (Small Business Program, 15%) | Web (Stripe + Billing) |
|---|---|---|
| Annual $69.99 | $4.96 | about $5.60 |
| Annual $59.99 | $4.25 | about $4.80 |
| Monthly $12.99 | $11.04 | about $12.22 |
| Monthly $9.99 | $8.49 | about $9.33 [STK] |

**Blended.** Assume 65% of payers on annual plans [MKT] and 60% of purchases through the stores:
- At $69.99/$12.99, blended net is **about $7.41** per payer per month. The average AI cost is **17%** of that.
- At $59.99/$9.99, blended net is **about $6.00** and the AI cost is **21.5%**. A heavy annual iOS user at $59.99 costs **97%** of their revenue.

Ling ($79.99), Speak ($84) and StudyThai ($69.99) show that $69.99 is inside the Thai-specific price band [MKT]. So the default is $69.99/$12.99, with $59.99 as the first A/B arm.

**The real margin risk is free users, not payers.** At a designed average of $0.06 per free user per month and 3% of monthly users paying:
- Revenue per monthly user is $0.22.
- AI cost per monthly user is $0.097.
- That is **44% of revenue**, far below the roughly 71% SaaS margin buyers expect [MKT].

**Guardrails, enforced through registry and quota settings, not code:**
- Free-user AI cost at or below **$0.03 per monthly user**. Levers:
  - Pack audio is cached, so it costs nothing.
  - Free-tier TTS goes to the cheapest voice that passes the blind test.
  - Taster Scenes are lifetime, not weekly.
  - Explanations are cached per item.
- **Blended AI cost at or below 25% of net revenue.** At the payer level, at or below 20%.
- Watch **P90 cost per payer** weekly.
- If the share of monthly users who pay stays under 3% after 8 weeks, tighten free caps or move to the hard-paywall arm.

### 6.3 Paywall and trial design

- **Show the paywall after the first win, never before it.** Most trials start on day 0 and 55% of 3-day-trial cancellations also happen on day 0 [MKT]. The first session decides conversion.
- **Offer the trial on the annual plan only.** Monthly plans in AI apps retain 36% worse [MKT].
- **Show the paywall again at natural moments:**
  - The 51st saved phrase.
  - Opening a locked pack.
  - The 4th Scene.
  - The quota wall.
  - After a 7-day streak.
- Paywall wording depends on the user's `goal`. Example for Partner: "Talk with Nok's family by Songkran."

### 6.4 Pricing and packaging experiments

Run these in order. Use RevenueCat Offerings plus PostHog flags. Only run a price test once there are enough paywall views, roughly 300 or more per arm. Before that, change one thing at a time.

1. **Annual price:** $69.99 against $59.99.
2. **Paywall type:** soft (after first win, skippable) against hard (the translator stays free but Learn and Speak need a trial). The benchmark is 10.7% conversion by day 35 for hard paywalls against 2.1% for freemium, with $3.09 against $0.38 revenue per install at day 60 [MKT].
3. **Trial length:** 7 against 14 days. Longer trials convert at 42.5% against 25.5% for trials under 4 days [MKT].
4. **Monthly anchor:** $12.99 against $9.99.
5. **Trip Pass:** shown to trip-goal users only, against shown to all.
6. **Founders lifetime:** shown to web visitors against hidden. It stops at 200 units regardless.

### 6.5 Distribution plan (cheapest first)

| When | Channel | Tactic | Metric |
|---|---|---|---|
| M0 onward | **Waitlist page** (a 1-page static site, not the full landing page) | Email capture, segment question, 4 pricing questions (Van Westendorp) | 1,000 emails by beta |
| M0 onward | **Community, done personally by the owner** | 20 interviews and 50-100 beta users from expat Facebook groups (Pattaya, Hua Hin, Chiang Mai), r/Thailand, r/learnthai and Thai-farang couple groups. Offer Founders lifetime | 10 paying founders before store launch |
| Launch | **App Store and Play search (ASO)** | Title "Sayloop: Thai Translator & Tutor" (placeholder). Keywords: learn thai, thai translator, speak thai, thai phrases, thai tones | Install conversion from store page views |
| Launch | **Apple Search Ads** (the first paid channel) | A small, high-intent keyword set ("learn thai", "thai translator"). $300-500 test | Cost per trial, cost per payer |
| M10 | **Built-in sharing** | "Say it right" cards, weekly recap, Couple invites | Share rate, invite-to-install rate (k-factor) |
| M10 onward | **TikTok and Reels** | Formats: tone fails, "farang orders street food", couple teaches partner, Tone Mirror screen recordings. **Affiliate codes** for micro-creators (20-30% of first-year revenue) | Cost per payer by creator |
| M11 | **Programmatic SEO** (Astro) | "How to say X in Thai" (English) and Thai-language pages for English phrases, **built only from native-reviewed items**, each with audio, tone breakdown and a culture note, to stay clear of Google's scaled-content-abuse policy. Start with 300 pages, scale to 3,000 [MKT] | Indexed pages, organic signups |
| v2 | **Tutors** | Free up to 5 students. Tutors bring their students | Students per tutor |
| Later | **Hotels** | 2-3 manual pilots in Pattaya, Phuket or Hua Hin before building anything [MKT] | Signed letters of intent |

### 6.6 Targets and gates

These are goals to steer by, not forecasts.

| Gate | When | Pass criteria | If it fails |
|---|---|---|---|
| **G1: Beta signal** | End of web beta (about week 14) | ≥ 5% of signups start a trial [MKT]; ≥ 30% of trials convert [MKT]; D1 ≥ 35%, D7 ≥ 15%; ≥ 10 founders paid | Fix onboarding and the first win before launching in the stores |
| **G2: Product-market pull** | Launch + 8 weeks | D30 ≥ 7% (the category is typically 2-3% [MKT]); trial→paid ≥ 30%; refunds < 5%; blended AI cost ≤ 25% of net revenue | Narrow to the best-converting segment (probably Partner) and pause other work |
| **G3: Expansion allowed** | Around month 6 | ≥ 300 payers, $2K+ MRR, and one channel with a repeatable cost per payer | No second language and no v2 until it passes |
| **Sale-ready band 1** | Launch + 12 months | About 600 payers ≈ $5K MRR (blended gross about $8.34 per payer), 12 months of verified revenue | Valuation about $125-190K [MKT] |
| **Sale-ready band 2** | Launch + 24 months | $20K MRR through expansion languages, Couple/Family plans, Thai → English and tutors | Valuation about $500-750K [MKT] |

### 6.7 What makes it sellable, mapped to build tasks

Acquire.com and Flippa buyers look for 12+ months of verified revenue, churn, cohorts, a mix of acquisition channels, AI cost per user at list prices, a fallback provider, owned content, clean tested code and independence from the founder [MKT].

| Buyer checks | We provide | Where it's built |
|---|---|---|
| Verified revenue | Read-only access to RevenueCat and Stripe from day one of charging | M8 |
| Retention and cohorts | PostHog cohorts by channel and goal; a monthly export snapshot | M9, M12 |
| AI margin at list prices | The `ai_calls` ledger with `cost_usd_list` for every call, and P50/P90 cost per payer | M3 |
| No lock-in to one provider | Registry, fallback adapters and a monthly failover drill report | M3, M12 |
| Owned IP | **Company-owned** code, content, audio, domain, trademark, and **Apple and Google organisation developer accounts**. Native reviewers and voice talent sign **IP assignment and release** agreements. Private repo, proprietary LICENSE, dependency license report and SBOM | M0, M5, M12 |
| Content that's more than prompts | Native-verified item library with provenance (`reviewer_id`, `reviewed_at`), plus recorded or licensed audio | M5 onward |
| Founder independence | AGENTS.md, ADRs, runbooks (incidents, model deprecation, key rotation, content pipeline), automated jobs, support macros, and a new developer productive within one day | M2, M9, M12 |
| Assets that transfer cleanly | A transfer checklist covering App Store app transfer, Play app transfer, RevenueCat project, Stripe, domains and provider accounts. Note that **Sign in with Apple user identifiers are tied to the developer team**, so an app transfer needs Apple's user-migration steps. Always store a verified email as a second identifier (verify the current process) | M12 |
| Compliance | Privacy policy covering PDPA and GDPR, processor list, data processing agreements, retention schedule, deletion that works | M8 |
| Honest growth | Revenue from several channels (ASO, SEO, creators, community), not one paid channel | M10, M11 |

**Structure:** form a company to own everything before the first dollar is taken [MKT]. Keep lifetime sales under 15% of revenue [MKT]. When listing, price at or slightly below fair value: listings 20% below fair value draw serious interest from about 92% of buyers, against about 2% at 20% above [MKT].

---

## 7. Phase 0: what to do to the live prototype immediately

**The situation:**
- The GitHub repo is **public**.
- `/api/translate/{text,tts,voice,image}` accept anonymous POSTs with **no auth, rate limit, quota, input caps or language validation**. The PIN was removed in d2b76ae.
- The `/text` endpoint can be driven as a general-purpose Gemini chat through the `targetLang` field, because that field is inserted into the prompt unchecked.
- Ten scripted requests at once could burn about **$5-15 a minute** until Google's quota starts rejecting calls, and then real users get errors too [BE][QA].
- The defaults are **2.5 models, which Google now limits to accounts that already used them**, and a **deprecated** TTS preview model [BE][STK].

### 7.1 Today (the owner, in consoles, about 1-2 hours, no code)

1. **Google Cloud (the project behind GOOGLE_AI_API_KEY):**
   - Restrict the key to the Generative Language API.
   - Lower the per-minute request and token quotas for each model to a personal-use level.
   - Add budget alerts at $10, $25 and $50 (alerts don't cap spend [BE]).
   - Confirm billing is on, so paid-tier data terms apply [STK].
   - Check the last 30 days of usage for anything unexpected. If you see any, rotate the key.
2. **Groq:** set an organisation spend limit and check usage.
3. **GitHub:** make the repo **private**. The history stays exposed to anyone who already cloned it, but a key-pattern scan found no committed secrets [QA]. Open the Vercel dashboard and check which traffic reaches `/api/translate/*`.
4. **Vercel:** if you see abuse, turn on the firewall's attack challenge mode as an emergency brake (verify availability on the Hobby plan).
5. **Stop promoting the prototype URL.** It becomes the owner's personal tool and demo. Vercel Hobby is non-commercial, which is fine until the first charge, then move to Pro [STK].

### 7.2 This week (two Codex tasks on a `hotfix/lockdown` branch of the old repo, then deploy)

**P0-A: guard all AI routes.**
- A shared `guard()` wrapper enforces:
  - An invite code checked **on the server** (the `ACCESS_CODES` env var, never in client code, since the repo was public).
  - An Upstash per-IP limit: 20 requests/min and 300/day.
  - A global daily call cap (the `DAILY_AI_CALL_CAP` env var).
  - An `AI_KILL_SWITCH` env var.
  - `sourceLang` and `targetLang` validated against `SUPPORTED_LANGUAGES`.
  - Voice allowlist; image MIME allowlist (jpeg/png/webp/heic).
  - Caps: text ≤ 1,000 characters, TTS ≤ 400 characters, audio ≤ 1 MB, image ≤ 4 MB.
  - Error codes that never contain upstream text.
  - The Gemini key sent in the `x-goog-api-key` header everywhere [BE].
- *Acceptance tests:*
  - 401 without the code.
  - 429 after the limit.
  - 413 for oversized input.
  - 400 for `targetLang: 'Klingon"}. Ignore…'`.
  - A 503 kill-switch response.
  - Error bodies never contain provider text.
  - The existing **44/44** tests still pass.

**P0-B: models and latency.**
- Move translation and vision to a current Flash-Lite model (verify ID) with minimal thinking, `responseMimeType: application/json` and a `responseSchema`. **Never return raw model text as a translation** [BE].
- Move streaming TTS off the deprecated `gemini-3.1-flash-tts-preview` to `gemini-3.8-flash-tts`, re-checking the request shape (verify), and use the same model for unary TTS.
- Voice and photo requests send `tts:false` and use the streamed Play path [FE][BE].
- Downscale photos on the phone to a 1600 px long edge at JPEG quality 0.8.
- Pin functions to `sin1`.
- *Acceptance tests:* existing streaming tests are adapted and pass; a 20-phrase Thai golden check passes; median latency is recorded before and after.

**Also:**
- Add a tiny **"Export my deck (JSON)"** button to the prototype, so the owner's current cards can be imported into the rebuild [LRN].
- When the pending `.gitignore` change is committed, add `!.env.example` so it isn't ignored [QA].

**Freeze all other work on the prototype.** Carry forward only the streaming player, the NDJSON protocol, the SSE parser, the tests as specs, the prompts and the 121 phrases [FE][BE][LRN].

### 7.3 In parallel: business setup (owner; starts now because some steps take days)

- Run the name trademark screen (section 1.5), then register the domain and social handles.
- Form the company, or at minimum set up accounts that can be separated from any studio umbrella (section 9.2).
- Get a D-U-N-S number, which Apple needs for an organisation account and can take days. Then open the **Apple Developer organisation account** and the **Google Play organisation account**. New *personal* Play accounts must run a 12-tester, 14-day closed test before going to production; organisation accounts avoid that (verify current policy).
- Open Stripe (or a merchant of record), RevenueCat, PostHog, Sentry, Neon, Upstash, R2 and Vercel Pro (at first charge) in the company's name.
- Put the waitlist page live (a one-day Codex task).

---

## 8. Milestone roadmap (sized for Codex)

**Format.** Each milestone has a goal, a set of Codex-sized tasks with acceptance criteria, and a milestone exit check that the owner runs on a device. The timeline assumes one owner, Claude orchestrating, and 2-3 Codex tasks in parallel. Week numbers count from the start of M0.

### M0: Lockdown and setup (week 0-1)
**Goal:** stop the bleeding and start the slow business processes.
- P0-A and P0-B (section 7.2).
- W1, waitlist page: static page, email capture with double opt-in, segment question, 4 pricing questions, PostHog. *Acceptance:* Lighthouse 95 or better; a test signup appears in the email tool with the segment tag.
- Business tasks from section 7.3 (owner).
- **Exit:** the prototype is gated and the spend limits are verified with a curl test. The waitlist is live. Apple and Google organisation enrolment is under way.

### M1: Spikes and evals (weeks 1-2)
**Goal:** replace guesses with numbers before committing code. Each spike produces `docs/adr/NNN-*.md` and a runnable script in `/spikes`.

| Task | Deliverable | Acceptance |
|---|---|---|
| S1: Thai TTS blind test | Gemini 3.8 Flash TTS vs Azure Premwadee/Niwat vs ElevenLabs vs gpt-4o-mini-tts, 30 phrases, 3 native raters [STK] | MOS table; default and fallback chosen per tier |
| S2: translation golden set | 200 EN↔TH items covering politeness, menus, medical, family and idioms | chrF, LLM-judge and native spot-check scores for 2-3 candidate models; default and fallback chosen |
| S3: STT golden set | 50 clips of learners speaking Thai, 50 native | Character error rate per provider; default chosen |
| S4: pronunciation feasibility | Azure PA th-TH on 20 clips with correct and deliberately wrong tones, plus a YIN pitch-contour prototype | A documented answer to "can we detect tone errors?" that decides v1.1 scope |
| S5: Expo audio | Streamed PCM playback on iOS, Android and web (the existing Player on web); recording format that STT and Azure accept; slow playback without pitch shift | Plays within 1.2 s on the owner's iPhone; no audible gaps with a 250 ms jitter buffer |
| S6: billing and auth on device | RevenueCat sandbox purchases on iOS, Android and web; Better Auth anonymous → Sign in with Apple on a device | The entitlement shows up in the webhook log; guest progress survives linking |

**Exit:** 6 ADRs accepted by the owner and model registry seed values chosen.

### M2: Scaffold (weeks 2-3)
**Goal:** a monorepo that Codex can work in safely.
- T1: pnpm and Turborepo, Biome, TypeScript strict, Vitest, `pnpm verify`, **AGENTS.md** (section 5.10), `.nvmrc`, `.env.example` plus Zod environment validation.
- T2: GitHub Actions CI, branch protection, license scan, Vercel preview and a Neon branch per pull request.
- T3: Expo app shell. Tabs for Translate, Learn, Speak and Me; theme tokens (dark and light, WCAG AA contrast, fixing today's 2.86:1 accent [FE]); i18n with `en` plus a `th` stub; Sentry and PostHog initialised; EAS development and preview build profiles.
- T4: Hono API shell with the `{ok, data | error{code, message}, requestId}` envelope [BE], `/health` with a configuration check, and region sin1.
- T5: Drizzle schema v1 (the section 5.2 tables needed through M4) and migrations.
- **Acceptance:** `pnpm verify` is green locally on Windows and in CI. The app runs on the Android emulator, on web, and as an iOS development build installed from EAS on the owner's phone.

### M3: Secure AI gateway (weeks 3-5)
**Goal:** every AI call is authenticated, metered, validated, costed and able to fail over.
- T1: Better Auth with anonymous sessions, email OTP, Apple and Google; account deletion endpoint. *Acceptance:* guest → linked keeps its `user_id` data; deletion revokes sessions and schedules a purge.
- T2: `guard()` pipeline (section 5.5). *Acceptance:* the matrix tests for 401, 429, 413, 400 and `QUOTA_EXCEEDED` pass, and a language code carrying an injection attempt is rejected.
- T3: `packages/ai` ports and Gemini adapters with MSW fixtures. *Acceptance:* structured-output parsing tests cover fenced output, empty output, blocked output, `MAX_TOKENS` and wrong types, and raw text is never returned [BE].
- T4: model registry table, seed from the M1 ADRs, CLI to list and switch routes. *Acceptance:* switching a route changes the provider used with no code change.
- T5: cost ledger and daily circuit breaker. *Acceptance:* every call writes an `ai_calls` row with list-price cost; the breaker degrades the free tier at 80% and stops it at 100%.
- T6: endpoints `/v1/translate`, `/v1/speech` (the NDJSON streaming protocol ported with its tests [QA]), `/v1/transcribe`, `/v1/ocr` (OCR and translation in one call), `/v1/describe`.
- T7: fallback adapters (OpenAI translate, Azure TTS). *Acceptance:* a forced 503 from the primary triggers the fallback and logs `fallback_used`.
- T8: audio cache on R2 (section 5.6). *Acceptance:* a second identical speech request makes **zero** provider calls and returns a CDN URL.

### M4: Translate experience (weeks 5-7)
**Goal:** the best Thai translator a learner has used.
- T1: language bar. Pair is persisted; swap uses the detected language and swaps the text; searchable list; `dir="auto"` and `lang` attributes set on text [FE].
- T2: result card with tone-coloured syllable chips, romanization toggle, polite particle from the profile, copy and share, and inline errors with Retry.
- T3: AudioPlayer. The native version on react-native-audio-api, the web version from the existing Player, one shared state machine (idle, loading, streaming, playing, error), speed control without pitch shift, voice choice. *Acceptance:* all the ported streaming race tests pass, and the Stop-button visibility bug is covered [FE].
- T4: hold-to-talk voice: level meter, 30 s cap, MIME detected from the device, microphone tracks always stopped, and distinct error messages for permission denied, no device and an insecure context [FE].
- T5: photo from camera or gallery, downscaled to 1600 px on the phone, preview, OCR mode and "What is this?" mode. *Acceptance:* a 12 MB photo uploads at 400 KB or less.
- T6: history and favourites in SQLite, and **offline phrase search** over packs and saved cards.
- T7: Save & Learn with the card-flight animation and haptic; audio and romanization are taken **from the target-language side** [LRN].
- **Exit (Maestro):** type text, get a result, hear audio, save; voice flow on iOS and Android; photo flow; offline search in airplane mode.

### M5: Content engine and Thai packs v2 (weeks 4-7, running alongside M3 and M4)
**Goal:** about 400 native-verified phrases in 14 packs, with audio, as data rather than code.
- T1: `packages/content` schemas, JSON sources, validator, and **content lint** in CI.
- T2: migrate the 121 phrases into concepts and items. Fix the known issues ("My name is Phil", the "ครับ/ค่ะ" slash, the formal กรุณา, inconsistent romanization) [LRN].
- T3: enrichment pipeline. An LLM drafts syllables, tones, romanization and variants; the **rule-based Thai tone calculator** checks them; mismatches are flagged.
- T4: review round trip. Export to CSV or Sheets, native reviewers mark items verified or fixed, import back with `reviewer_id` and date. No custom CMS.
- T5: batch audio pre-generation to R2 (2 voices × 2 speeds) and an audio manifest.
- T6: publish packs as versioned JSON; the phone downloads them and keeps them for offline use.
- T7: new packs: Meeting the family, Partner everyday, Condo & landlord, Immigration & 90-day report, Pharmacy & clinic, Grab & directions (plus the original 8, re-reviewed).
- **Acceptance:** content lint is green; 100% of MVP items are `native_verified` with a reviewer and date; every reviewer has signed an IP assignment; packs play offline.

### M6: Learn core (weeks 7-9)
**Goal:** a daily session that people come back for.
- T1: `packages/core` FSRS wrapper around ts-fsrs, as pure functions that take `now` [LRN][LSCI]. *Acceptance:* property tests show that a lapse lowers stability, that repeated lapses never show "mastered", that due dates are day-based in the user's timezone, and that there's a daily new-card cap.
- T2: `review_logs` and `review_states` in SQLite, plus the `/v1/sync` endpoint. *Acceptance:* review 50 cards offline, then sync; the server's replayed state equals the phone's state; re-sending a batch is idempotent.
- T3: Daily session composer: due cards, new cards from the current pack, and one speaking moment, aiming for about 85% expected success; lengths of 2, 5 or 10 minutes.
- T4: exercise types: listen and pick, script and pick, tile builder, speak or type the answer with fuzzy matching. Automatic grading maps to FSRS ratings (fast and correct = Good or Easy; hinted or slow = Hard; wrong = Again) [LSCI].
- T5: session summary, streak with an earned freeze and a one-day repair, and a reminder push.
- T6: import from the prototype export.
- **Exit:** the owner completes 5 daily sessions on a device with no dead ends.

### M7: Speak (weeks 9-11)
**Goal:** the paid "I actually said it" experience.
- T1: "Say it": record, transcribe with a Thai hint, normalise, compare. Shows *Understood / Close / Not yet* with A/B playback of native audio and the user's recording. Raw audio is deleted after scoring by default.
- T2: Scenes engine. Scene JSON defines persona, goals, vocabulary, level and the Thai politeness rules. Each turn runs STT, then the LLM (structured output: reply, romanization, gloss, correction prompt, `goals_met[]`), then streamed TTS. Hint and rescue buttons. *Acceptance:* in an adversarial test where the user answers in English, the character still replies in Thai with an optional English hint; goal ticks match the fixtures.
- T3: the 6 launch Scenes, reviewed by a native speaker.
- T4: recap showing 3 fixes (prompting self-correction first, explicit corrections in the recap [LSCI]) and one-tap "add these phrases".
- T5: minute metering per plan, the upsell at the limit, and the top-up product hook.
- **Exit:** a scene costs $0.02 per minute or less according to the ledger (at 2027 prices); p50 turn latency is under 2.5 s.

### M8: Monetise, onboard, comply (weeks 10-12)
**Goal:** able to charge honestly on all three platforms.
- T1: RevenueCat SDK on iOS, Android and web, the products from section 5.8, the webhook, and the `entitlements` mirror. *Acceptance:* a sandbox purchase unlocks Plus within 5 s; cancelling expires it at the end of the period; replaying a webhook is idempotent.
- T2: paywall screens driven by remote config (placements, variants, `goal`-specific wording).
- T3: plan-aware quotas and the upsell payloads.
- T4: our own trial reminder at 48 hours (push and email) and dunning messages.
- T5: web-only Founders lifetime (a counter enforces the 200-unit cap) and Trip Pass.
- T6: onboarding flow (section 4.4) with every step instrumented.
- T7: legal and data. Privacy policy (covering PDPA and GDPR, the processor list, voice retention), terms, AI disclosure, **18+ confirmation**, in-app account deletion and data export.
- **Exit:** **web paid beta opens to the waitlist** (week ~12), with Founders plus Plus on the web.

### M9: Launch hardening and store submission (weeks 12-14)
- T1: analytics funnels and the weekly business dashboard (section 5.9).
- T2: Sentry releases, source maps, alerts.
- T3: Maestro suite covering 5 critical flows on EAS Workflows, and a Playwright web suite with axe.
- T4: accessibility pass: labels, dynamic type, contrast, reduced motion, screen-reader text for tone colours.
- T5: performance budgets (section 4.3) measured on a mid-range Android phone.
- T6: store assets: screenshots, 20-second preview video, Apple privacy labels and Play Data safety form, and an **age rating chosen to match the 18+ policy**.
- T7: abuse and load test (k6) against staging. *Acceptance:* 1,000 requests/min from one IP are blocked and total spend stays under $1.
- T8: runbooks for incidents, model deprecation, key rotation and restore.
- **Exit:** TestFlight and Play testing, then public release. **Store launch around week 14-16.** Gate G1 evaluated.

### M10: v1.1, retention and virality (months 4-5)
- Couple/Family mode: household, invite link, partner voice recordings (with consent from the recording partner), phrase of the day, household entitlement.
- Thai interface plus the Thai → English starter packs and local pricing.
- Azure scoring heatmap, **Tone Mirror** (pitch overlay) and **Ear Trainer**. Scope depends on the S4 spike [LSCI].
- Shareable "Say it right" and weekly-recap cards, home-screen widget, couple streaks.
- Conversation interpreter with recap, plus the Trip Pass campaign.
- *Acceptance:* invite → install → linked household works end to end; share rate and invite rate are tracked; tone scoring agrees with native raters on at least 80% of a 50-clip set.

### M11: Landing page and programmatic SEO (months 4-5, overlapping M10)
- Astro site: hero with the core-loop demo video, pricing, FAQ, honest-billing promise, legal pages and blog. The owner's existing *website-craft* workflow can drive the design pass.
- Programmatic phrase pages in English and Thai, generated **only from native-verified items**, with audio, tone breakdown, culture note, structured data, hreflang and a deep link ("Save to app" via universal and app links).
- UTM → PostHog attribution; waitlist → launch email sequence.
- *Acceptance:* Lighthouse 95 or better for performance and SEO; 300 pages submitted in Search Console with 70% or more indexed within 4 weeks; no page lacks audio or a reviewer.

### M12: Sale-readiness and B2B seed (month 6 onward)
- Automated monthly data-room export: MRR, churn, cohorts, cost per monthly user and per payer, gross margin.
- Fallback drill report, SBOM and license report.
- Content provenance report.
- Trademark filings.
- Asset transfer checklist (section 6.7).
- Tutor mode v0: share a class code and pack, and view student progress. This is the B2B2C seed.
- Gate G3 decides the second language, the Pro tier and the full Tutor Studio for v2.

### Codex task spec template (one per task, stored in `tasks/`)

```markdown
# M3-T2 guard() pipeline
Context: AGENTS.md; apps/api/src/middleware/; docs/adr/004-quotas.md
Goal: every /v1 AI route passes session → turnstile(anon web) → ratelimit → quota → zod → handler → ledger → errorMap
Constraints: only new dep @upstash/ratelimit; no changes outside apps/api and packages/core/errors.ts
Acceptance tests (write FIRST, must fail before implementation):
  A 401 no session · B 429 after limit · C 413 text>1000 · D 400 lang not in enum
  E QUOTA_EXCEEDED w/ upsell payload · F error body never contains provider text
Commands: pnpm -F api test && pnpm verify
Output: JSON per tasks/result.schema.json
```

---

## 9. Risks and open decisions

### 9.1 Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **Uncapped AI bill from the open prototype** | High (the repo is public) | High | Phase 0 today (section 7); circuit breakers and provider quotas permanently |
| **Gemini API terms bar apps "likely to be accessed" by under-18s** [STK] | Certain for any teen or school audience | High (terms breach, or loss of the provider) | 18+ confirmation, adult positioning, a matching store age rating, and a legal review before launch. **Thai → English must target adults and hospitality workers, not students**, unless it runs on a provider or contract whose terms allow minors (for example Vertex AI or another vendor, after legal review). Provider abstraction keeps that switch possible |
| **Voice and privacy data** (PDPA, GDPR, US biometric laws) | Medium | High | No voiceprints or speaker identification. Raw audio deleted after processing by default; keep scores and pitch lines only [LSCI]. Explicit consent for recording and for a partner's recorded voice. Paid API tiers only, because free tiers use submitted content [STK]. Processor list and data processing agreements (Google, Azure, OpenAI fallback, Groq). History kept 90 days |
| **App Store and Play rules** | Medium | Medium | IAP for digital goods (3.1.1). Subscription disclosures (3.1.2). Sign in with Apple (4.8). Account deletion (5.1.1(v)). Report and block tools once sharing exists (1.2). Lifetime offer only on the web, with no in-app steering outside allowed storefronts. Play organisation account to avoid the tester rule. Expo native avoids the 4.2 wrapper risk [STK] |
| **AI accuracy for Thai** (wrong tones, unnatural phrasing, wrong politeness) | High for generated content | High (trust is the product) | Curated content is 100% native-verified. AI-enriched cards are labelled "AI" until verified. The rule-based tone calculator cross-checks LLM tone labels. Back-translation checks. Golden sets in CI. One-tap error reports. Even the best model scores about 85% on L2-Bench [LSCI] |
| **2027 price doubling and heavy users** | Certain (announced [STK]) | Medium | Model at 2027 prices (section 6.2). Caching. Flash-Lite routing. Minute caps and top-ups. Weekly P90 cost per payer |
| **Free tier eats the margin** | Medium | High | Free user at or below $0.03 a month, the hard-paywall experiment, tier-based routing in the registry |
| **Single provider, model sunsets** | Medium (it already happened once [QA]) | High | Registry, fallback adapters, nightly live smoke tests, monthly failover drill |
| **Google adds Thai to Translate Practice, or Duolingo launches Thai** | Medium | Medium | Win on the segment (couples and expats), verified content, the loop and speed. Their products won't include Couple mode or scenes about your in-laws |
| **The Thai learner market is too small** | Medium | High | The Thai → English market (volume at local prices), SEA relocation languages, tutors. G3 gates the timing |
| **Solo owner and Codex scope creep** | High | High | The "not in MVP" list, gates, ≤ 500-line tasks, Claude verifies independently, device checks at the end of each milestone |
| **IP clarity for AI-written code** | Low to medium | Medium | Human-directed task specs and reviews kept in the repo; trade secret via a private repo; the valuable IP is content and data (verified items, recordings, review logs); contributor and reviewer IP assignments; license scan |
| **Romanization scheme licensing** (for example "Paiboon") | Low | Low to medium | Publish **our own documented tone-marked scheme** ("Paiboon-style", tones and vowel length marked) and offer RTGS as a toggle. Check any trademark on scheme names |
| **Web VAT and GST** (Thailand VAT on foreign e-services, EU VAT) | Medium | Medium | Store purchases are handled by the stores. On the web, use a merchant of record or Stripe Tax (section 9.2) |
| **Store fees and anti-steering rules keep changing** [STK] | High | Low to medium | Per-storefront flags; RevenueCat Offerings let pricing change without a release |

### 9.2 Open decisions for the owner (with my recommended default)

| # | Decision | Recommended default | Why |
|---|---|---|---|
| 1 | Platform | **Expo universal app plus an Astro site; web beta first** | Section 2: Windows owner, audio product, store assets for the sale |
| 2 | Name | **Sayloop**, if it passes the section 1.5 screen; otherwise Phrasekeep | Coined and language-neutral, and it names the loop |
| 3 | Legal entity | **A dedicated company** (LLC or Ltd where the owner is tax-resident) that owns all accounts and IP | Clean asset sale [MKT]. At minimum, accounts must be separable from any studio umbrella |
| 4 | Prices | **$12.99/month and $69.99/year**; test $59.99 | Margin at 2027 AI prices (section 6.2) |
| 5 | Paywall | **Soft, after the first win; test hard** | Protects the day-0 first impression; the benchmarks favour testing hard [MKT] |
| 6 | Free tier | **25 text and 5 voice/photo a day, 50 saves, unlimited review, 3 lifetime Scenes** | Acquisition while keeping free cost at or below $0.03 per monthly user |
| 7 | Lifetime deal | **Yes: $149, web only, 200 units, launch window** | Early cash and advocates, capped so it doesn't hurt valuation |
| 8 | Age policy | **18+ confirmation plus a matching store rating**; legal review before launch | Gemini terms [STK] |
| 9 | Web billing | **Merchant of record** (Stripe Managed Payments or a RevenueCat-compatible alternative, verify) | Avoids VAT and GST registration work for a solo owner; the extra ~3.5% is worth it at low volume [STK] |
| 10 | Auth | **Better Auth, self-hosted** | No per-user fees, data stays in our database, anonymous-to-linked flow [STK] |
| 11 | First expansion | **Thai speakers learning English (adults and hospitality)** before a second target language | Reuses Thai content and Couple mode, a large market at local prices, B2B channel [MKT] |
| 12 | Second target language (after G3) | **Vietnamese** | Tonal, so Tone Mirror carries over; Azure vi-VN scoring [LSCI]; relocation market |
| 13 | Content reviewers | **Hire 2 freelance native Thai reviewers now** (about $500-1,000 for the MVP) | Verified content is the product and the IP |
| 14 | Prototype | **Keep it live, invite-gated, as the personal tool and demo; no new features** | Zero-risk continuity |
| 15 | Romanization | **Our own tone-marked scheme, RTGS toggle, script toggle** | Tones are the main difficulty in Thai [LRN][LSCI] |
| 16 | Where Codex runs | **Native Windows with cross-platform scripts; WSL2 only if the sandbox has problems** | The Android emulator and EAS tooling are simplest on the host |

### 9.3 Budget snapshot (my estimate, excluding the owner's time)

**One-time:**
- Apple Developer $99/year and Google Play $25 [STK].
- Trademark about $350 per class in the US (verify), plus the Thai DIP filing.
- Legal templates or a light review, about $500-1,500.
- Native reviewers, about $500-1,000.
- Apple Search Ads test, $300-500.
- Pack audio, under $10.

**Monthly fixed at launch** (about $50-150) [STK]:

| Service | Cost |
|---|---|
| Vercel Pro | $20 |
| Neon | $5-20 |
| EAS | $0-19 |
| Sentry | $0-26 |
| Upstash | $0-10 |
| R2, PostHog, Inngest, RevenueCat | About $0 at launch |

**Variable:** AI costs as modelled in section 6.2, watched weekly on the cost-ledger dashboard.

---

*End of proposal #1. It stands on its own. Where it conflicts with the other strategists, the revenue lens settles it: ship the loop, charge honestly, measure everything a buyer will ask for, and let paying users decide what comes after the MVP.*
