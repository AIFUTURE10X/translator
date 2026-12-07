# Proposal 3: Engineering and Codex Execution Plan

**Product:** the rebuild of "AI Crew Pilot · Thai Learning" (C:\Projects\translator) into a sellable, multi-language translate-and-learn app
**Lens:** architecture, reliability, and whether Codex CLI can build and verify each piece on its own
**Date:** 2026-09-29 · **Author:** strategist #3 (Engineering & Codex execution)

**Evidence tags used throughout.** Every tag is a research file:

| Tag | File |
|---|---|
| [FE] | understand-frontend.json |
| [BE] | understand-backend.json |
| [LRN] | understand-learning.json |
| [QA] | understand-quality.json |
| [MKT] | research-market.json |
| [LS] | research-learning_science.json |
| [STK] | research-stack.json |

**About "(verify)".** Any model ID, price or SDK version marked "(verify)" was read from a web page by the research agents. Check it against live docs when you build it. The model registry (section 5.6) exists so that changing one is a configuration change, not a code change.

---

## 0. One-page summary of decisions

1. **Positioning.** "The translator that teaches you the language of your life" [MKT]. The first market is Thai<->English in both directions. It targets people who *live* with a language: partners and families, retirees, long-stay expats, and Thais learning English.
2. **Platform.** One **Expo (React Native) universal codebase** for iOS, Android and web.
   - It is **released web-first**: web beta first, app stores about 3-4 weeks later.
   - We are *not* going PWA plus Capacitor. The reasons (section 2) are store and IAP access from a Windows machine through EAS cloud builds, a single UI codebase for a solo owner, and native audio, push and durable storage for retention.
   - The proven Web Audio streaming player survives unchanged in logic. It runs on `window.AudioContext` on web and on `react-native-audio-api` (a Web-Audio-compatible API) on native.
3. **Backend and services.**

   | Concern | Choice |
   |---|---|
   | API | Hono on Vercel Pro, Singapore region (`sin1`) |
   | Database | Neon Postgres (Singapore) with Drizzle |
   | Auth | Better Auth, anonymous-first |
   | Payments | RevenueCat, with Stripe Web Billing on web |
   | Audio and pack files | Cloudflare R2 behind a CDN |
   | Rate limits and quotas | Upstash Redis |
   | Monitoring and analytics | Sentry, PostHog |
   | Email | Resend |

   There is no job queue vendor at MVP. The content pipeline runs as CLI scripts.
4. **AI.** Our own provider interfaces ("ports") live in `packages/ai`, with a model registry and fallback chains.
   - Gemini is the primary provider.
   - Azure Speech handles pronunciation scoring for th-TH and en-US, and is the TTS fallback.
   - OpenAI and Groq are fallbacks.
   - Every model reply must be structured output validated with zod. Raw model text is never returned to users.
   - Every call is written to a cost ledger.
5. **One reliability rule.** Every AI request passes through the same pipeline, in order: `requestId`, auth, rate limit, input caps, quota, spend guard, provider (with timeout, retry and fallback), ledger, then a stable error code. None of this exists today [BE][QA].
6. **Codex execution.**
   - Roughly 90 tasks. Each task is one `codex exec` run in its own git worktree.
   - Acceptance tests are written *before* the run by the orchestrator (Claude).
   - Codex returns a JSON result that must match a schema.
   - Codex runs with no network and no real API keys. Every provider has a deterministic fake.
   - About 85-90% of acceptance can be verified on the Windows machine with Vitest, jest-expo, Playwright (Chromium and WebKit), and PGlite (Postgres compiled to WebAssembly, so no Docker is needed).
   - Features that only work on a real phone are isolated behind small ports. They are checked by owner device checklists and by Maestro flows in EAS Workflows.
7. **Phase 0 (this week), on the live prototype:**
   - Lower Google Cloud quotas and set budget alerts.
   - Add a kill switch, an access gate, a per-IP rate limit and input caps.
   - Move off the deprecated `gemini-3.1-flash-tts-preview`.
   - Turn off thinking on translation.
   - Make the GitHub repo private.

   The endpoints are currently an open proxy to the owner's Gemini bill. The backend audit estimated abuse at roughly $5-15/min [BE].
8. **Timeline.** Web beta around **mid-December 2026**; stores and public launch in **January 2027**. Budget at **2027 list prices**: Gemini 3.x Flash and Flash TTS prices double on 1 Jan 2027 [STK].

---

## 1. Positioning and target users

### 1.1 Who pays, and why

Segments are ranked by willingness to pay and fit, all from [MKT]:

| Segment | Why they pay | What engineering must deliver |
|---|---|---|
| **Partners and families of Thai speakers.** 10K+ Thai-foreign marriages a year in Bangkok alone. | Emotional reason to buy ("talk to my in-laws"). The most motivated segment. | Politeness and gender variants (ครับ/ค่ะ), a couple or family mode, recording a family member's voice, audio-first design. |
| **Retirees and long-stay expats.** More than 100K on retirement visas; Phuket alone has about 115K expats. | High willingness to pay; they like lifetime deals. | Large text, audio-first, a simple UI, offline packs, honest billing. |
| **Long-stay nomads.** 35K+ DTV visa applicants. | Stay for months, so annual plans fit. | Cross-device sync, and a translator they use every day that feeds their learning. |
| **Tourists.** About 33M arrivals a year. | Translation first; they won't subscribe for long. | A 14-day Trip Pass (v1.x), offline phrasebook, conversation mode. |
| **Thais learning English.** Thailand ranks 116/123 on EF EPI; a government programme is training 100K hospitality workers in English. | Local pricing (about THB 149 a month); B2B hotel seats later. | A full Thai UI, and the same engine running in reverse. |

### 1.2 Competitors, and where we win

| Competitor | Their gap | Our answer |
|---|---|---|
| Google Translate, Papago | Translation is free, but they don't teach. Google's Practice mode has no Thai. | The **Translate → Learn loop**: every translation becomes a structured, audio-backed, spaced-repetition card with one tap. |
| Duolingo | No Thai course. Its Energy system caused a backlash. | No energy or hearts mechanics. Streaks are forgiving [LS]. |
| Speak, Praktika, Langua, Loora | No Thai. Shallow chats with no memory of what you learned. Sneaky trials. | Role-play that is built from, and feeds back into, *your* deck. Honest trials with a reminder 48 hours before the charge. |
| Ling (the default Thai app) | Unreliable voice recognition. Crashes. | Azure th-TH pronunciation scoring with visible word-level feedback [STK][LS]. Reliability is designed in (section 5). |
| StudyThai.ai, Effortless Thai, Jam Kham | Tones and script are becoming table stakes. | We match them on tones (tone-marked Paiboon+ romanization, tone ear trainer, and Tone Mirror in v1.x). We win on the loop and couple mode. |

**What this means for engineering.** The loop is the moat, so every translation result must be a *learnable object*: a stable ID, tokens, tone-marked romanization, register and gender variants, and content-addressed audio. That is why AI outputs are structured and why the data model is language-neutral from the first commit, not retrofitted later.

### 1.3 Order of languages

- **1st and 2nd (MVP):** Thai for English speakers (full launch) and English for Thai speakers (beta). Both run on one engine and one concept list.
- **3rd: Vietnamese.** It is the only language that satisfies both research agendas: [MKT] favours Southeast Asian relocation languages, and [LS] favours tonal languages. Azure also covers vi-VN pronunciation [LS].
- **Then:** Mandarin, Indonesian and Filipino. After that, Japanese, Korean and Spanish.
- Each language ships only when it passes the **language readiness checklist** (Appendix E).

### 1.4 Name direction: five candidates

Keep the company or studio name (for example "AI Crew Pilot") separate from the product name. That makes the product transferable in a sale.

| Candidate | Rationale | Likely collision to check first |
|---|---|---|
| **Homeword** (recommended default) | "The words of your home". Language-neutral, fits the couple and expat story, easy for Thai speakers to say. | Homework and edtech puns in Classes 9 and 41. |
| **Saywise** | Speaking plus wisdom; generic enough for any language. | Existing small apps, "SayWise" speech tools. |
| **Kinword** | Kin (family or partner) plus word. Signals the couple and family mode. | Low obvious risk. Check genealogy apps. |
| **Pocket Local** | "Sound like a local". Strong for travel. | Travel guides, and "Local" marks in Class 39. |
| **Phrasebridge** | Bridges the translator and the learner. | Translation agencies (Class 35/41). |

**Checks needed before any spend** (owner task P0-05):
- Trademark databases: USPTO, EUIPO, UK IPO, Thailand DIP and WIPO Global Brand Database, in Classes 9, 41 and 42.
- App Store and Google Play name uniqueness.
- Domains: .com, .app and .co.th.
- Social handles.
- A native Thai speaker checking pronunciation and any unintended meaning.

Avoid names ending in "-lingo": the space is crowded and invites confusion with DUOLINGO. Avoid anything with a Thai-only meaning, because we want many languages.

---

## 2. Platform and stack decision

### 2.1 Constraints that decide it for *this* owner

1. **Solo owner on Windows 11.** There is no Mac, so any iOS binary has to be built in the cloud.
2. **Codex does the implementation.** Work only counts as "done" if Codex, or the orchestrator, can verify it automatically on Windows or in Linux CI.
3. **The goal is to sell.**
   - Buyers pay for verified RevenueCat or Stripe revenue, retention cohorts, clean tests, and presence in the app stores [MKT].
   - The target users (expats, retirees, partners) expect to install an app from a store.
   - Retention mechanics (push reminders, durable offline storage, background audio) are native-grade features [STK][MKT].
4. **The best existing asset is the streaming TTS player.** It uses the Web Audio API and NDJSON PCM chunks, and it has thorough race-condition tests [FE][QA].
5. **Audio and microphone are core, not decoration.** That includes streamed TTS, 16 kHz WAV for speech-to-text and pronunciation scoring, and later live pitch tracking for tones.

### 2.2 Options scored

The four options:

- **A. Expo universal app**, released web-first.
- **B. Vite web PWA**, wrapped with Capacitor later.
- **C. Vite web PWA now**, plus a separate Expo native app later.
- **D. Flutter.**

Scores are 1-5, multiplied by the weight.

| Criterion (weight) | A | B | C | D |
|---|---|---|---|---|
| Native capability: stores, IAP, push, background audio, durable storage (20) | 5 | 3 | 5 | 5 |
| Codex can verify it autonomously (15) | 4 | 5 | 4 | 3 |
| iOS builds from a Windows machine (10) | 5 (EAS cloud) | 2 (needs a Mac or macOS CI; you run signing yourself) | 5 | 5 |
| Reuse of the proven streaming audio (5) | 4 (same player logic; context injected) | 5 | 5 | 1 (rewrite in Dart) |
| Time to first revenue (15) | 3 | 5 | 4 | 2 |
| Maintenance for a solo owner: one UI codebase (15) | 5 | 4 | 2 (two UIs) | 4 |
| Sellability: store revenue, one stack a buyer can staff (10) | 5 | 3 | 3 | 4 |
| Ceiling for interactivity: haptics, native audio, widgets, pitch (10) | 5 | 3 | 4 | 5 |
| **Weighted total (out of 100)** | **90** | **75** | **79** | **76** |

### 2.3 Decision: Expo universal, released web-first

This resolves the disagreement between the two research files:

- It takes [STK]'s stack: Expo, EAS, RevenueCat across iOS, Android and web, and the official Codex plugin for Expo (`codex plugin add expo@openai-curated`, verify).
- It takes [MKT]'s go-to-market: web first, which gives 0% store fees through web checkout, shareable links and captured customer email. SEO comes from a separate Astro site (M7).
- It avoids Capacitor's costs:
  - Apple guideline 4.2 ("minimum functionality") is the most common rejection for thin web wrappers [STK].
  - Capacitor iOS builds need Xcode on a Mac. From Windows that means macOS CI minutes and signing you manage yourself. EAS Build and Submit handle credentials and store submission from Windows.

**What we give up, stated honestly:**
- About 2-3 weeks of extra time before first revenue compared with a pure web app.
- react-native-web has quirks.
- A handful of modules (native audio context, recorder, IAP, push, secure storage) can't be tested by Codex on Windows. They are isolated behind ports with fakes (section 5.13) and checked by the owner on a device at milestone gates.

**Why not "PWA now, native later" (option C).** It means building the UI twice. The gain is 2-3 weeks of earlier web revenue, which is smaller than the rewrite cost. It would also delay push, durable storage and background audio, which are exactly what [MKT] says Education apps need, because they typically keep only about 2-3% of users at day 30.

**Fallbacks and kill criteria** (decided at gate G0 after the spikes in section 8):
- **If streaming PCM on native fails** (spike S-01), native uses unary TTS to an MP3 URL stored in the cache, with 1-2 s more latency on first play only. Web keeps streaming. The platform choice is unchanged.
- **If `react-native-audio-api` is unusable,** a plan-C escape hatch exists: an Expo DOM component (`'use dom'`) can host the existing Web Audio player inside a native WebView. Its playback is triggered by the user's tap.
- **If RevenueCat Web Billing or Better Auth web flows fail,** the web uses a Stripe Checkout link plus a webhook. Entitlements still flow into the same table.

### 2.4 How each critical capability works, per platform

| Capability | Web (Expo web / react-native-web) | iOS / Android (Expo development and production builds) |
|---|---|---|
| **Streamed TTS** | The existing player logic, now TypeScript in `packages/audio`, runs on `window.AudioContext`. The NDJSON stream is read with `fetch`. The audio context is unlocked during the tap, before any `await` (a pattern kept from [FE]). | The same player runs on the `react-native-audio-api` `AudioContext`. Streaming bodies come from `expo/fetch`, because plain React Native fetch has no `ReadableStream` bodies (verify). |
| **Cached audio playback** | `HTMLAudioElement` from a CDN URL, stored in the Cache Storage API. | `expo-audio` playing a local file saved with `expo-file-system`. |
| **Slow speech** | A separate cached **"slow" rendition** generated by a TTS style prompt. This preserves pitch and fixes [FE]'s pitch-shift bug. Live playback rate is limited to 0.8-1.2x. | Same. |
| **Microphone capture** | PCM from an AudioWorklet, encoded in our code as 16 kHz mono WAV. MediaRecorder container problems go away entirely [FE][BE]. | PCM from the `react-native-audio-api` recorder, encoded to WAV with the same JS encoder. |
| **Live pitch (Tone Mirror, v1.x)** | Pitch detection with YIN or pYIN in an AudioWorklet [LS]. | The same algorithm on PCM buffers from the native recorder. |
| **Local store** | IndexedDB via Dexie. | `expo-sqlite` via Drizzle. |
| **Word segmentation** | Not needed on the client. | **Hermes lacks `Intl.Segmenter` (verify)**, so tokens are always computed on the server (Node has full ICU) and stored on the item. |
| **Payments** | RevenueCat Web Billing on Stripe. | App Store and Play in-app purchase via `react-native-purchases`. |
| **Push and reminders** | Web push is optional and limited on iOS [MKT]. | Local notifications scheduled with `expo-notifications` (MVP). Server push comes in v1.x. |
| **Auth** | Better Auth with cookies scoped to the parent domain. | Better Auth's Expo plugin, with sessions kept in `expo-secure-store` [STK]. |
| **Haptics** | Does nothing on web (no-op). | `expo-haptics`. |

### 2.5 Stack table

Pin versions at scaffold time. The versions shown come from [STK] and are marked verify.

| Layer | Choice | Notes |
|---|---|---|
| Monorepo | pnpm workspaces, Turborepo, TypeScript strict | Node 24 LTS, recorded in `.nvmrc` and `engines`. `.gitattributes` forces LF line endings, which matters on Windows. |
| App | Expo SDK (57 per [STK], verify), Expo Router, React 19, Reanimated, Gesture Handler, TanStack Query, Zustand, i18next with expo-localization | Development builds, not Expo Go, because we need native modules. |
| Audio | `packages/audio` (the ported player, NDJSON reader, WAV codec, resampler), `react-native-audio-api` on native, `expo-audio` for URL playback | The iOS and Android native path is proven in spike S-01. |
| API | Hono on Vercel (Node runtime, Fluid compute, `sin1`), `@hono/node-server` locally | Fluid compute doesn't bill active CPU while waiting on AI calls [STK]. Vercel **Pro** is required because Hobby is non-commercial [STK]. |
| Database | Neon Postgres (ap-southeast-1), Drizzle, PGlite in tests | Neon creates a database branch per preview deployment. |
| Auth | Better Auth, self-hosted, with the anonymous, Expo and email-OTP plugins plus Apple and Google sign-in | No per-user fees [STK]. |
| Payments | RevenueCat, App Store, Play, Stripe (Web Billing) | Free up to $2.5K monthly tracked revenue, then 1% [STK]. |
| Storage and CDN | Cloudflare R2 with a custom domain | No egress fees. The custom domain needs the domain's DNS on Cloudflare (owner task). |
| Rate limits and quotas | Upstash Redis (Singapore) | Free up to 500K commands a month [STK]. |
| Jobs | None at MVP. Vercel Cron handles daily jobs; the content pipeline runs as CLI scripts. | Add Inngest only when a durable multi-step job is truly needed. |
| Monitoring | Sentry (React Native and Hono), PostHog (events, feature flags, experiments), structured JSON logs | |
| Email | Resend | Sign-in codes, trial reminders, the daily cost report. |
| Landing site | Astro static site (`apps/site`) | Programmatic SEO pages built from published content. |
| Tests | Vitest (packages and API), jest-expo with React Native Testing Library (app), Playwright with axe (web end-to-end), Maestro in EAS Workflows (native end-to-end), fast-check (property tests), MSW (provider fixtures) | |

---

## 3. Feature set by release

**MVP** means launchable and chargeable. **Cut line:** anything in MVP marked (cuttable) can slip to v1.x without breaking the paid proposition.

| Area | MVP (web beta about mid-Dec, stores January) | v1.x (Feb-Apr 2027) | v2 (mid-2027) | Later |
|---|---|---|---|---|
| **Translate** | Text with auto-detect, swap that uses the detected language, and a remembered language pair. Output is register- and gender-aware, with tone-marked Paiboon+ romanization for Thai. Voice: hold-to-talk, 60 s cap. Photo: camera or gallery, downscaled, OCR and translation in one call. "What is this?" photo description. Streaming TTS in normal and slow versions. History, favourites, copy and share. | Conversation interpreter mode (split screen) with a recap of the phrases used. Camera menu mode. | Realtime Live Translate as a premium option. Photo overlay translation. | Offline on-device translation (ML Kit) as a fallback. |
| **Learn** | Language-neutral content engine. Thai A1 situation packs (about 300 items, native-reviewed). English-for-Thai-speakers beta. FSRS-6 scheduling. Exercise ladder: listen to meaning, script to meaning, meaning to script, tile builder, typed answer with fuzzy matching, self-graded recall. Daily 5 session. Save-to-Learn with auto-enrichment. Offline packs. Import from the v1 prototype. | Explain-it tutor button. Mistake notebook. Graded stories (2-voice TTS). Can-do missions. Vietnamese launch. | Adaptive placement test. Script Academy (Thai consonant classes, tone calculator UI). Pocket Drive audio lessons. Mandarin, Indonesian, Filipino. | More languages via the readiness checklist. |
| **Speak** | "Say it" on any card, with Azure pronunciation scoring (th-TH and en-US) shown as a word heatmap and side-by-side native/mine replay. Tone ear trainer: perception drills from cached audio. Turn-based role-play with 3 Thai scenes and 3 English scenes, all capped. | **Tone Mirror** (live pitch overlay). Shadowing Studio. More scenes. | Premium Live role-play (Gemini Live or gpt-realtime-mini) with minute caps and ephemeral tokens. | Shareable "Say it right" video clips. |
| **Teach**, meaning people teaching through the app. (The app teaching you is covered by Learn and Speak.) | **Share a deck by link**: anyone turns saved phrases into a deck, and the recipient imports it. This is also a growth loop. | **Couple and Family mode**: shared decks, record your own voice for a phrase, phrase of the day, progress view. **Tutor-lite**: class join code, assign a deck, basic dashboard, free for 5 students. | **Teacher Studio**: AI lesson builder at CEFR levels, assignments with due dates, per-word and per-tone mastery dashboard, CSV and PDF export. Hotel pilots for B2B hospitality English. | Creator marketplace (15-25% revenue share, strict QA). Live party quiz. |
| **Engagement** | Streak with earned freezes and a 1-day repair. Daily goal. Session summary with a retention forecast. Local reminders (rotating wording, daily cap). No energy or hearts. | Weekly quests. Server-timed push. Shareable progress cards. | Friends and co-op quests. Opt-in leagues grouped by effort. | |
| **Offline** | Pack JSON and MP3 downloaded to the device. Full offline review. Saved-phrase search. Offline banner. Queued sync. | Offline role-play recap review. | Pocket Drive episodes downloadable. | On-device translation. |
| **Account and commerce** | Anonymous start. Apple, Google and email-code sign-in. Sync. Plus subscription (monthly and annual, 7-day trial on annual only). Per-plan quotas. Paywall. Trial reminder. In-app account deletion. Data export. | Trip Pass, Family plan, AI-minute top-ups, Founders lifetime deal (web only). | Tutor and school seat plans. | |

---

## 4. What "super interactive" means, concretely

### 4.1 The core loop

Each step is instrumented as an analytics event.

```
MEET  (translate text/voice/photo in real life)
  -> KEEP  (one tap: the card flips into an enriched card with tones coloured, audio ready)
  -> PRACTISE (Daily 5: mixed exercises, instant audio + haptic feedback)
  -> USE   (role-play scene built from those phrases; goal cards tick off live)
  -> MINE  (role-play recap: "add these 5 phrases" -> back to KEEP)
```

**North-star metric:** weekly learning actives, meaning users with 3 or more completed sessions a week.

**Loop health metric:** the save-to-learn rate, meaning cards saved per 100 translations.

### 4.2 Signature moments

These are the demo, screenshot and landing-page moments.

1. **"Hear it before it's done."** Speech starts under 1.2 s p50 for fresh text and under 300 ms for cached text. Karaoke-style syllable highlighting follows in v1.x.
2. **"It became a lesson."** The saved translation animates into a card: script, tone-coloured syllables, male and female polite forms, a slow and a normal play button, and a cultural note.
3. **"See your voice."** After "Say it", a word and syllable heatmap animates in. Tapping a red syllable replays the native audio and then your own. Tone Mirror (v1.x) draws your pitch line over the native line [LS].
4. **"The taxi driver forgot the meter."** In role-play, goal cards ("get the price under 200 baht") tick off with a spring animation and a haptic success. The recap turns mistakes into cards.
5. **"You'll remember 42 phrases next week."** The session summary shows the FSRS retention forecast rising. Progress is real, not XP farming [LS].

### 4.3 Feel spec: one `feedback` module, used everywhere

Consistency is what makes an app feel interactive. It lives in `packages/ui/feedback`, so it can be tested and themed.

| Event | Haptic (native) | Earcon (can be muted; off when the phone is silent) | Motion (Reanimated token) |
|---|---|---|---|
| Selection or tap on a chip | `selectionAsync` | none | `press.scale 0.97` for 90 ms |
| Correct answer | `impact Light` | soft two-note rise, 120 ms | card glows green, then a spring to the next card (damping 18) |
| Wrong answer | `notification Warning` | low single tone, 100 ms | shake of 6 px, 3 cycles; correct answer revealed with its audio auto-played |
| "Right word, wrong tone" (tonal languages) | `impact Medium` | none | the syllable pulses in its tone colour, with a tone hint chip |
| Session complete | `notification Success` | short chime | progress ring fills, retention number counts up |
| Goal achieved in role-play | `impact Heavy` | a "tick" | goal card springs to done |
| Error or offline | none | none | a toast slides in from the bottom; never `alert()` [FE] |

**Rules:**
- Honour the reduced-motion setting (`prefers-reduced-motion` on web and `AccessibilityInfo` on native). Animations become fades of 150 ms or less.
- Tone colours are fixed per language and used everywhere: Thai mid, low, falling, high and rising; Mandarin 1-4 plus neutral [LS].
- Performance budgets:
  - Tap to visual response under 100 ms.
  - Next exercise rendered under 150 ms, because its audio is already prefetched.
  - A review session makes zero network requests when the pack is offline (asserted in Playwright).
- No spinners that block the whole screen. Loading is shown inline with stage text ("Listening... Translating... Speaking") [FE].

### 4.4 Onboarding: first win within 60 seconds

1. "I'm learning Thai" or "ฉันเรียนภาษาอังกฤษ" (the direction of learning; it also sets the UI language).
2. Why: partner or family, living here, a trip, or work. This personalises which packs are shown first [MKT].
3. "How should the app speak for you?" ครับ or ค่ะ, or skip. It sets the politeness variants [LS].
4. Age attestation, 18+ (see section 9 for why).
5. **First win:** play "สวัสดีครับ" and let the user tap it. Once M5 ships, they then say it and see the heatmap. It becomes their first card.
6. Ask for notification permission only *after* the first session completes, never at launch.
7. Account creation is deferred. Users stay anonymous until they want to sync or pay. Apple also frowns on forcing registration.

---

## 5. Architecture

### 5.1 System view

```
+---------------------------- apps/app (Expo: iOS / Android / Web) ----------------------------+
| features/ translate | learn | speak | teach | me | paywall | onboarding                          |
| AudioController --> packages/audio Player (Web Audio API: window.AudioContext | rn-audio-api)   |
| Recorder (PCM -> WAV16k) | LocalStore (IndexedDB | SQLite) + sync queue | feedback (haptic/sfx) |
| RevenueCat SDK ---------------------------------------> App Store / Play / Stripe Web Billing   |
| typed Hono client (timeouts, error-code map, requestId) ---------+                              |
+------------------------------------------------------------------|------------------------------+
                                                                   | HTTPS (JSON, NDJSON stream)
+---------------------------- apps/api (Hono on Vercel, sin1) -----v------------------------------+
| requestId -> CORS allowlist -> auth (Better Auth) -> rateLimit (Upstash) -> zod caps            |
|   -> quota (entitlements) -> spendGuard/kill switch -> route -> costLedger -> errorMapper        |
| routes: translate | tts | stt | ocr | enrich | pronounce | roleplay | sync | content | me | webhooks|
| packages/ai: ports -> registry -> middleware (timeout/retry/fallback/breaker/cache) -> adapters  |
|          Gemini (primary) | Azure Speech (pronunciation, TTS fallback) | OpenAI | Groq             |
+-----------+---------------------+----------------------+--------------------------+--------------+
            |                     |                      |                          |
     Neon Postgres (Drizzle)  Upstash Redis     Cloudflare R2 + CDN          Sentry / PostHog / Resend
     users, content, cards,   rate limits,      tts/<hash>.mp3,              errors, events, email
     review_logs, ledger      quotas, spend     packs/<lang>/<ver>.json
                                                                 apps/site (Astro): landing + SEO phrase pages
```

### 5.2 Monorepo layout

This is a **new private repo**. It gives a clean history for due diligence. The old repo is archived as private.

```
homeword/
  AGENTS.md                      # exact commands, conventions, definition of done (Appendix B)
  pnpm-workspace.yaml  turbo.json  tsconfig.base.json  .nvmrc  .gitattributes  .editorconfig
  .env.example                   # every variable, no values (note: .gitignore needs "!.env.example" [QA])
  .github/workflows/ ci.yml  nightly.yml  release.yml
  docs/
    adr/0001-platform-expo-universal.md ... 0009-no-raw-audio-retention.md
    tasks/<ID>.md                # one spec per Codex task (Appendix C)
    codex/task-result.schema.json  codex/prompt-template.md
    runbooks/ spend-spike.md provider-outage.md model-deprecation.md store-rejection.md
    transfer-checklist.md        # every account/asset a buyer must receive
    progress.md                  # orchestrator's log of merged tasks
  apps/
    app/                         # Expo Router universal app
      app/                       # routes: (tabs)/translate|learn|speak|me, onboarding/, review/, deck/[id], roleplay/[id], paywall, settings/
      src/features/*             # thin UI; logic lives in packages or feature stores (Zustand) with tests
      src/platform/              # *.web.ts / *.native.ts adapters: audioContext, recorder, fileCache, secureStore, haptics
      e2e/                       # Playwright (web)       .maestro/  # Maestro flows (native, EAS Workflows)
    api/                         # Hono app; src/routes, src/middleware, src/services; api/[[...route]].ts Vercel entry
    site/                        # Astro landing + programmatic phrase pages (M7)
  packages/
    core/        # language registry, zod contracts, content+learner model, FSRS wrapper, exercise engine,
                 # Thai tone calculator, answer normalisation, sync fold, plan catalog + quotas (pure, take `now`)
    audio/       # Player (ported), AudioController state machine, NDJSON reader, WAV codec, resampler, pitch (v1.x)
    ai/          # ports, adapters, middleware, model registry, price table, fakes, MSW fixtures, eval harness
    db/          # Drizzle Postgres schema, migrations, seed, PGlite test helper
    content/     # concept sources (YAML), pipeline CLI (generate, lint, review import/export, audio, publish), golden sets
    ui/          # tokens (AA-checked), primitives, ToneText, motion presets, feedback module, fonts per script
    i18n/        # en + th resources, key lint, ICU plurals
    config/      # eslint, prettier, tsconfig, vitest presets
```

**Design principle for Codex.** Logic lives in packages that run in Node, and the UI stays thin. Anything in `packages/*` is fully verifiable by Vitest on Windows with no device.

### 5.3 Data model (language-neutral)

The Postgres schema lives in `packages/db`. SQLite mirrors on the client hold only the user-owned and downloaded subsets.

**Language registry.** This is code, not data. It is a typed module in `packages/core/languages.ts`, served at `GET /v1/languages`. Each entry has:
- `code`: a BCP-47 code. This fixes the 3-letter "fil" inconsistency [BE].
- `nameEn` and `nameNative`.
- `script`: an ISO 15924 code.
- `dir`: `ltr` or `rtl`.
- `tonal`: `none`, `thai5`, `mandarin4n` or `viet6`.
- `romanization`: a list of schemes, with the default being Paiboon+ for Thai, pinyin with tone marks, Hepburn or RR [LS].
- `politeness`: rules such as Thai gendered particles or Japanese keigo.
- `fontStack`.
- `uiLocale`: whether we translate the app UI into this language.
- `status`: `hidden`, `beta` or `launched`.

Which providers support which language (TTS, STT, pronunciation) lives in the **model registry**, not here. That keeps "can we speak Thai with this model" in a single place.

**Content.** System-authored, teacher-authored and user-saved content all use the same tables.

| Table | Key fields |
|---|---|
| `concepts` | `id`, `gloss_en`, `category`, `cefr`, `order`, `notes`. Language-neutral meaning. The 121 prototype phrases become the seed [LRN]. |
| `items` | `id` (UUID, **stable, never derived from the text** [LRN]), `concept_id?`, `lang`, `kind` (word, phrase, sentence or dialogue line), `text`, `variants` JSON [{`register`, `speaker_gender`, `text`}], `romanization` JSON {scheme: text}, `tokens` JSON [{`t`, `rom`, `tone`, `gloss_key`}], `usage_note`, `culture_note`, `owner_type` (system, teacher or user), `owner_id`, `version`, `status` (draft, review or published), `qa` JSON (checks run, reviewer, `verified_at`). |
| `glosses` | `item_id`, `native_lang`, `text`, `source` (human or ai), `reviewed`. Meaning in the *learner's* language. This is how "any native language" works. |
| `audio_assets` | `hash` (primary key), `provider`, `model`, `voice`, `locale`, `style` (normal or slow), `text_norm`, `r2_key`, `mime`, `duration_ms`, `bytes`. |
| `item_audio` | `item_id`, `variant_key`, `voice`, `style`, `audio_hash`. |
| `decks` | `id`, `owner_type`, `owner_id`, `target_lang`, `title` (an i18n map), `level`, `kind` (pack, user, shared, class or mission), `visibility` (private, link, class or public), `version`, `share_token?`. |
| `deck_items` | `deck_id`, `item_id`, `position`. |
| `content_releases` | `lang`, `version`, `manifest_key`, `checksum`, `published_at`. Immutable offline packs. |

**Learner state.** This is always kept **separate from content** [LRN].

| Table | Key fields |
|---|---|
| `learner_profiles` | `user_id`, `native_lang`, `ui_lang`, `speaker_gender?`, `romanization_pref` (per language), `daily_goal_min`, `target_retention`, `timezone`, `reminder_time`, `age_attested_at`. |
| `user_languages` | `user_id`, `target_lang`, `level_est`, `daily_new_limit`, `active`. |
| `cards` | `user_id`, `item_id`, `skill` (recognize, recall, listen or speak), plus the FSRS fields (`due`, `stability`, `difficulty`, `reps`, `lapses`, `state`, `last_review`), `suspended`, `source` (pack, translate, roleplay, share or teacher). Unique on (`user_id`, `item_id`, `skill`). |
| `review_logs` | `id` (a ULID generated on the client), `user_id`, `card_id`, `rating` (1-4), `exercise_type`, `correct`, `latency_ms`, `hints`, `reviewed_at` (client time), `received_at`, `device_id`. **Append-only and idempotent.** |
| `translations` | `user_id`, `mode` (text, voice, photo, describe or conversation), `source_lang`, `target_lang`, `source_text`, `target_text`, `romanization`, `detected_lang`, `saved_item_id?`, `created_at`. Users control how long these are kept. |
| `mistakes` | `user_id`, `item_id?`, `type` (tone, vowel_length, word_order, particle or vocab), `detail`, `source`, `created_at`. |
| `daily_activity` | `user_id`, `local_date`, `minutes`, `reviews`, `speaking_s`, `xp`, `freeze_used`. |
| `roleplay_sessions` | `user_id`, `scenario_id`, `lang`, `turns` (text only), `summary`, `seconds`, `cost_micros`. |

**Teach.** The schema is created in the MVP even though the features come in v1.x, so v1.x needs no migration pain:
- `classes` (`id`, `owner_id`, `name`, `target_lang`, `join_code`)
- `class_members` (`class_id`, `user_id`, `role`)
- `assignments` (`class_id`, `deck_id` or `scenario_id`, `due_at`)
- `households` and `household_members` (couple or family)

**Commerce and operations.**

| Table | Purpose |
|---|---|
| `entitlements` | `user_id`, `entitlement` (plus, pro, family or trip), `product_id`, `store`, `active_until`, `will_renew`, `updated_at`. Synced from RevenueCat. |
| `revenuecat_events` | The raw webhook body plus the event id, so duplicate events are ignored. |
| `usage_ledger` | `request_id`, `user_id` or `device_id`, `capability`, `provider`, `model`, `units`, `unit_type`, `cost_micros`, `cache_hit`, `fallback_depth`, `latency_ms`, `created_at`. **This table is the AI cost per user a buyer will ask for** [MKT]. |
| `model_registry_overrides` | Overrides of the code-default registry: `capability`, `lang`, `tier`, `priority`, `provider`, `model`, `params`, `enabled`. |
| `reports` | Content error reports: `item_id`, `user_id`, `kind`, `text`, `status`. |
| `consents` | `user_id`, `kind` (voice processing, analytics, marketing), `version`, `granted_at`. |
| `devices` | `user_id`, `platform`, `app_version`, `push_token?`. |

**Migration from the prototype.** The prototype stores data in `localStorage` on its own domain. The new app lives on a new origin and can't read it. So:
1. Prototype task P0-06 adds an "Export my deck" JSON button.
2. The new app's importer (M4-10) matches rows by normalised Thai text to the new item IDs, turns `knownCount` into an approximate FSRS state, and keeps anything it can't match as the user's own items.

### 5.4 Sync: log-structured, with no merge conflicts

- **Reviews.** Clients append `review_logs` with ULIDs they generate themselves, then `POST /v1/sync/push` in batches. The server inserts with `ON CONFLICT DO NOTHING`. The server then re-computes each touched card by **folding its logs** through FSRS: logs are sorted by `reviewed_at` and the fold is deterministic.
  - Because this is a grow-only set, two offline devices always converge.
  - A property test proves that shuffled and duplicated log batches produce the same card state (M1-05, M2-13).
- **Everything else** (saved phrases, settings, deck edits) uses last-writer-wins on `updated_at`, with tombstones for deletions. `GET /v1/sync/pull?cursor=` returns the changes since the cursor.
- **Guests.** Anonymous users sync too; their anonymous session is a real user row. Linking an account keeps the same `user_id` [STK].

### 5.5 API surface and the request pipeline

**Endpoints (v1).** All are under `api.<domain>/v1`.

```
POST /session/anonymous            (web: Turnstile token; native: platform header; IP-limited)
ALL  /auth/*                       (Better Auth: email OTP, Apple, Google, link, sign-out)
GET  /languages                    (cacheable 1h)
POST /translate                    {text<=2000, from|'auto', to, register?, speakerGender?} -> TranslationResult
POST /translate/voice              (audio/wav 16k mono <=60s, <=2MB) -> {transcript, ...TranslationResult}
POST /translate/image              (image/jpeg|png|webp <=1.5MB after client downscale, mode ocr|describe)
POST /tts                          {text<=500, lang, voice, style normal|slow, stream?}
                                   -> 200 {url} on cache hit | NDJSON stream -> final {done:true, url?}
POST /enrich                       {translation} -> Item draft (tokens, tones, variants, notes, glosses)
POST /pronounce                    (wav <=15s, referenceText, lang) -> PronunciationScore  (audio never stored)
POST /roleplay/:scenario/turn      {sessionId, audio|text} -> {transcript, reply, correction, goals, hint, tts}
GET  /content/manifest?lang=       -> current release manifest (packs + audio on CDN)
POST /decks/:id/share | POST /decks/import/:token
POST /sync/push | GET /sync/pull?cursor=
GET  /me | GET /me/usage | GET /me/export | DELETE /me
POST /reports | POST /waitlist (M7)
POST /webhooks/revenuecat
GET  /health | GET /health/ready   (ready = config present + DB + Redis reachable; never prints values)
```

**Envelopes.**
- Success is `{ok: true, data}`.
- Failure is `{ok: false, error: {code, requestId, retryAfter?}}`. The client maps `code` to translated, friendly text.
- Provider text and stack traces **never** leave the server [BE].

**Error codes:** `UNAUTHENTICATED`, `RATE_LIMITED`, `QUOTA_EXCEEDED` (with an `upgrade` hint), `INPUT_TOO_LARGE`, `UNSUPPORTED_MEDIA`, `UNSUPPORTED_LANGUAGE`, `PROVIDER_BUSY`, `CONTENT_BLOCKED`, `SERVICE_PAUSED`, `INTERNAL`.

**Pipeline.** This is Hono middleware in `apps/api/src/middleware`. Its order is fixed and tested.

| # | Step | Behaviour |
|---|---|---|
| 1 | `requestId` | Accept or generate an `x-request-id` and send it back. It is attached to logs, Sentry and the ledger. |
| 2 | `cors` | Allowlist of the app, site and preview origins. No `*` [BE]. |
| 3 | `auth` | Resolve the session (bearer token on native, cookie on web). Every AI route requires a session, even an anonymous one. |
| 4 | `rateLimit` | Upstash sliding windows per user **and** per IP, with `Retry-After`. |
| 5 | `validate` | zod schemas. Languages must be registry enums and are **never** pasted into prompts [BE]. Media type is checked by **magic bytes**, not the client's `Content-Type`. Size caps apply. |
| 6 | `quota` | A per-capability counter in Redis, checked against the plan from `entitlements`. **Cache hits don't consume quota.** |
| 7 | `spendGuard` | `AI_ENABLED` kill switch. Daily spend against a soft cap (above it, guest and free AI pauses) and a hard cap (above it, all AI pauses and returns `SERVICE_PAUSED`). Per-provider circuit breaker. |
| 8 | handler | Calls `packages/ai` services. |
| 9 | `ledger` | Writes a `usage_ledger` row using `waitUntil`, so it never delays the response. |
| 10 | `errorMapper` | Turns any error into a stable code and reports the original to Sentry. |

### 5.6 AI provider ports and the model registry (`packages/ai`)

**Ports.** These are TypeScript interfaces. Inputs and outputs are zod schemas that live in `packages/core`.

```ts
interface Translator      { translate(i: TranslateInput, ctx): Promise<TranslationResult> }   // structured
interface Enricher        { enrich(i: EnrichInput, ctx): Promise<ItemDraft> }
interface VisionReader    { read(i: {image, mime, mode:'ocr'|'describe', from, to, nativeLang}, ctx): Promise<VisionResult> } // OCR+translate in ONE call [BE]
interface SpeechSynth     { synth(i: TtsInput, ctx): Promise<AudioClip>; stream(i: TtsInput, ctx): AsyncIterable<PcmChunk> }
interface Transcriber     { transcribe(i: {wav, langHint}, ctx): Promise<Transcript> }
interface PronunciationScorer { score(i: {wav, reference, locale}, ctx): Promise<PronunciationScore> }
interface TutorLLM        { turn(i: RoleplayTurnInput, ctx): Promise<RoleplayTurn> }            // structured, lang-pinned
interface RealtimeTokens  { mint(i, ctx): Promise<EphemeralToken> }                              // v2 only
```

**Middleware.** It wraps every adapter call, in this order:
1. `withTimeout`: 15 s for unary calls. For streams, 8 s to the first chunk and 55 s total, as today [BE].
2. `withRetry`: **one** retry with jitter, only on 429 or 503, and only for unary calls. Streams never retry, matching the existing design [BE].
3. `withFallback`: walks the registry chain. The ledger records `fallback_depth`.
4. `withBreaker`: a per-provider circuit breaker whose state lives in Redis.
5. `withCache`: the translation memo and the TTS content-address check.
6. `withLedger`: records units and cost, using the effective-dated price table.
7. `withTracing`: request ID and per-stage timings.

**Safety rules inside the adapters:**
- Structured output only: `responseSchema` or the provider's JSON schema, then zod validation.
- Handle `finishReason` and `blockReason` and map them to `CONTENT_BLOCKED` [BE].
- User text and OCR text go only in a delimited data block.
- Validate the output for sanity:
  - The target script must be present, for example Thai characters when the target is `th`.
  - The length ratio must be within bounds.
  - Only if validation fails twice is `PROVIDER_BUSY` returned.
- API keys go **only in headers** (for example `x-goog-api-key`) and never in the URL [BE].

**Model registry defaults.** The code default is `packages/ai/registry.ts`. It can be overridden by the database table or by environment variables. Every row carries its price per unit, with effective dates that already include the 2027 prices. **All IDs are marked verify.** [STK][BE]

| Capability | Primary | Fallback chain | Notes |
|---|---|---|---|
| translate | `gemini-3.1-flash-lite`, minimal thinking | `gemini-3.5-flash-lite` → `gpt-6-luna` | Chosen by the M0.5 golden-set eval, not by vibes. |
| enrich / explain / tutor | `gemini-3.8-flash`, low thinking | `gpt-5.4-mini` | Put the static prompt prefix first so implicit caching applies [STK]. |
| tts (th) | `gemini-3.8-flash-tts` | Azure Neural `th-TH-PremwadeeNeural` / `NiwatNeural` | **Never** `3.8-flash-lite-tts` for Thai: it doesn't support Thai [STK][LS]. There is a capability-matrix test for this. |
| tts (en and other languages) | `gemini-3.8-flash-lite-tts` where it supports the language | `gemini-3.8-flash-tts` → Azure | Cheaper per minute [STK]. |
| stt | `gemini-3.5-transcribe` with a language hint | `gpt-4o-mini-transcribe` → Groq `whisper-large-v3-turbo` | Only 16 kHz WAV input from our own recorder. |
| vision (OCR+translate, describe) | `gemini-3.1-flash-lite` | `gemini-3.8-flash` | One call replaces today's two [BE]. |
| pronunciation | Azure Pronunciation Assessment (th-TH, en-US, and later vi-VN and zh-CN) | Transcribe-and-compare, labelled "beta" | Prosody is en-US only, so Thai tones come from Tone Mirror in v1.x [LS]. |
| realtime (v2, Pro) | `gemini-3.8-live` | `gpt-realtime-2.1-mini` | Ephemeral tokens, context compression, minute caps [STK][LS]. |

**Model lifecycle guardrails:**
- The nightly `smoke:live` job calls every registry row with a tiny input.
- `ai:verify-models` checks each registry ID against the provider's list of models.
- Either failing opens a GitHub issue. This catches sunsets like fb9afc4, when the Groq Maverick model was removed and production broke [QA].

**Direct adapters, not a framework.** Adapters are thin `fetch` clients. The existing SSE parser in `lib/tts-stream.ts` is reused for Gemini streaming. Vercel AI SDK 7 is allowed *inside* an adapter where it saves effort, but it never leaks into the ports.

**AI Gateway.** Vercel AI Gateway is an open decision (section 9). My default is not at MVP: our own ledger and fallback chains cover what it offers, and we avoid a hop in front of the streaming TTS path.

### 5.7 Audio pipeline and caching

1. **Content address.**
   - Key = `sha256(provider|model|voice|locale|style|speedTag|normalize(text))`.
   - Path = `tts/v1/<hash>.mp3` in R2, served from `cdn.<domain>` with `Cache-Control: public, max-age=31536000, immutable`.
   - **Format: MP3, mono, 48 kbps.** It plays everywhere (expo-audio, HTMLAudio, iOS, Android) at about 6 KB per second of speech. Today's format is base64 WAV at about 64 KB per second [FE][LRN].
2. **Pack audio is pre-generated.** `pnpm content:audio` uses the provider's Batch API (50% off) for the normal and slow styles in two voices. It is essentially free to serve [STK].
3. **Dynamic TTS is streamed and then tee'd.**
   - On a cache miss, `/v1/tts {stream:true}` streams NDJSON PCM with the *existing* v1 wire format, `{audioBase64, sampleRate}` lines, so the ported tests apply unchanged.
   - It also collects the PCM on the server. **Only if the stream completes** does it encode MP3 (a WebAssembly encoder behind an `AudioEncoder` port) and upload once.
   - The final line becomes `{done: true, url}`.
   - An interrupted stream is **never** cached. That is the same invariant as [FE]'s player.
4. **Translation memo.** Keyed by `sha256(normText|from|to|register|gender|modelVersion)` in Redis with a 30-day TTL. Clients also keep a small LRU memo locally.
5. **Client cache.** `AudioCache` port:
   - Native: `expo-file-system` directory `audio/<hash>.mp3`.
   - Web: Cache Storage.
   - Both have an LRU cap (200 MB by default) and handle quota errors. Packs are pinned while their deck is marked offline.
   - **Never** base64 in `localStorage` [FE][LRN][QA].
6. **Players.** A single `AudioController` state machine (`idle`, `loading`, `streaming`, `playing`, `error`) replaces the five overlapping handles and four copy-pasted teardown blocks [FE]. It owns every playback in the app: translator, cards, role-play and ear trainer.

### 5.8 Auth and accounts

- **Better Auth**, self-hosted with the Drizzle adapter. Plugins: anonymous, email OTP (sent with Resend), Apple, Google, and Expo [STK].
- **Anonymous by default.** The first launch creates an anonymous user:
  - On web this needs Turnstile, so bots can't mint free sessions.
  - On native it needs the platform header. App Attest and Play Integrity arrive in v1.x.
- **Linking an account keeps the `user_id`,** so cards, logs and RevenueCat identity carry over.
- **Apple rules:** Sign in with Apple is required once Google sign-in is offered (4.8). **In-app account deletion** is required (5.1.1(v)) [STK].
  - `DELETE /v1/me` hard-deletes every user-owned row. A test introspects the schema so no table can be missed.
  - It revokes sessions and calls RevenueCat's delete-subscriber API.
- **Roles:** `user`, `admin` and (v1.x) `teacher`. Admin routes are gated server-side.

### 5.9 Payments and entitlements

- **RevenueCat is the source of truth** across the App Store, Play and Stripe Web Billing [STK].
- The RevenueCat `app_user_id` is our `user_id`. Anonymous users can buy, which Apple prefers; `logIn` then aliases the purchase on account link.
- **Server side:** `POST /v1/webhooks/revenuecat` checks the `Authorization` secret, stores the event idempotently, and updates `entitlements`. On any cache miss it confirms against the RevenueCat REST API. **The client's claimed plan is never trusted.**
- **Products at MVP:**
  - `plus_monthly` at $9.99.
  - `plus_annual` at $59.99, with a 7-day trial on the annual plan only.
  - Web-only `founders_lifetime` at $149, behind a feature flag and capped [MKT].
  - Trip Pass, Family and top-ups come in v1.x.
- **The US iOS link-out to web checkout** sits behind a per-storefront flag, off by default. It is 0% today, but the Supreme Court is reviewing it from October 2026 [STK][MKT].
- **Honest billing** [MKT]:
  - A local notification and an email 48 hours before a trial ends.
  - One-tap links to manage the subscription.
  - No dark patterns on cancellation.
  - Dunning for failed payments is handled by the stores and RevenueCat; we only surface the state.

### 5.10 Cost and abuse controls

**Plan quotas.** These live in the `packages/core/plans.ts` catalog. Only provider-billed work, meaning cache misses, counts toward them. The Plus caps follow [STK]'s cost model, except that role-play is cut to 30 minutes (see section 6).

| Capability | Guest (anonymous) | Free (signed in) | Plus | Pro (v2) |
|---|---|---|---|---|
| Text translations | 10/day | 25/day [MKT] | 2,000/mo, burst 200/day | 3,000/mo |
| Voice and photo translations | 2/day | 5/day | 45 min speech-to-text + 100 photos/mo | 60 min + 150 |
| Fresh TTS (uncached) | 1 min/day | 3 min/day | 45 min/mo | 60 min/mo |
| Pronunciation checks | 3/day | 10/day | 400/mo | 600/mo |
| Role-play (turn-based) | none | 2 short scenes/mo (3 min each) | **30 min/mo** plus top-ups | 300 min + 120 min realtime |
| Tutor and explain | none | 5/day | 400/mo | 600/mo |
| Review of cached content, pack audio | unlimited | unlimited [MKT] | unlimited | unlimited |
| Saved phrases | 50 | 200 | unlimited | unlimited |

**Hard input caps** (validated before any provider call):

| Input | Cap |
|---|---|
| Translate text | 2,000 characters |
| TTS text | 500 characters |
| Voice | 60 s of WAV and 2 MB |
| Pronunciation | 15 s |
| Image | 1.5 MB, after client downscaling to 1600 px JPEG at quality 0.8 |
| Any request body | under Vercel's 4.5 MB limit [FE][BE] |
| Allowed voices | allowlist |
| Allowed media types | allowlist, checked by magic bytes |

**Spend layers**, each an independent backstop:

1. **Provider-side hard limits.**
   - Lower the Google Cloud quotas for the Generative Language API (requests per minute and per day). Budgets only alert; quotas actually cap.
   - Set an OpenAI project budget.
   - Set Azure and Groq spend alerts or limits.
2. **Spend guard.**
   - It aggregates ledger cost per day in Redis.
   - Above `SPEND_SOFT_DAILY_USD`, guest and free AI pauses.
   - Above `SPEND_HARD_DAILY_USD`, all AI pauses. The owner gets an email, and the runbook `spend-spike.md` applies.
3. **Per-user quotas and rate limits.** Per user and per IP. Anonymous session creation is limited per IP and gated by Turnstile or attestation.
4. **Anti-proxy design.**
   - Languages are enums.
   - Structured output only, with output validation.
   - The translator can never become a general chat API. Today it is one, as shown by the probe in [BE].
5. **Daily cost report.** A Vercel Cron job emails the owner: cost per MAU at list prices and at 2027 prices, the top 10 users by cost, cache hit rate, and fallback rate.

### 5.11 Security and privacy engineering

- **Secrets never reach the client.** Only `EXPO_PUBLIC_*` values, which are public by definition, go into the app bundle. Sessions live in `expo-secure-store` on native and in `httpOnly` cookies on web.
- **Web headers:**
  - `Content-Security-Policy`
  - `Permissions-Policy: microphone=(self), camera=(self)`
  - `Referrer-Policy`
  - `X-Content-Type-Options: nosniff`
  - frame denial

  Today only `X-Frame-Options` is set [BE][QA].
- **Authorisation tests.** A matrix generated from the route table checks that user A can never read or write user B's cards, decks or translations.
- **Voice data.** Raw audio is **never stored server-side**. It is streamed to the provider and discarded; only scores and transcripts are kept. Users can keep their own attempts on their device. Consent to voice processing is recorded, with a version, before the microphone is first used [LS].
- **Providers.** Paid tiers only; Gemini's free tier uses submitted content to improve Google's products [STK]. Data processing agreements are on file. Processors are listed in the privacy policy: Google, Microsoft Azure, OpenAI (fallback) and Groq (fallback).
- **Supply chain:**
  - gitleaks in CI. GitHub's push protection for private repos requires the paid Secret Protection product.
  - `pnpm audit` gate for high-severity issues.
  - A license allowlist: no GPL or AGPL in shipped bundles, which protects buyer due diligence.
  - An SBOM generated at each release.

### 5.12 Analytics and observability

- **PostHog** records the events defined as typed schemas in `packages/core/analytics.ts`. They are:
  - `onboarding_step`
  - `translate_done{mode, cache_hit}`
  - `save_to_learn`
  - `session_complete{minutes, reviews, accuracy}`
  - `say_it_scored{score_band}`
  - `roleplay_complete{goals_met}`
  - `paywall_view{trigger}`
  - `trial_start`
  - `purchase`
  - `quota_hit{capability}`
  - `share_deck`

  A lint rule forbids free-text or personal data in event properties. Analytics are opt-in where the law requires it (EU/UK).
- **Dashboards**, which double as the evidence a buyer will ask for:
  - D1, D7 and D30 retention cohorts.
  - Trial start rate and trial-to-paid conversion.
  - Annual-plan mix.
  - Weekly learning actives.
  - Save-to-learn rate.
  - AI cost per MAU from the ledger.
  - Cache hit rate.
  - First-audio latency at p50 and p95.
- **Sentry** runs on React Native (source maps uploaded by EAS) and on Hono. Every event carries the request ID and app version.
- **Structured JSON logs** record per-stage timings: upload, speech-to-text, translate, first TTS byte.
- **SLOs to launch with:**
  - API availability 99.5% a month.
  - Translate latency p95 under 2.5 s.
  - First audio p50 under 1.2 s fresh and under 300 ms cached.
  - Crash-free sessions of 99.5% or better.
  - Zero raw provider errors shown to users.
  - axe reporting no serious or critical issues on the core flows.

### 5.13 Test strategy

The goal: Codex can prove "done" without a phone, and the owner's phone is needed only at gates.

| Layer | Tool | Where it runs | What it covers |
|---|---|---|---|
| Pure logic | Vitest, fast-check | Windows and CI | core (FSRS fold, exercises, tone calculator, normalisation, plans), audio (Player, AudioController, WAV codec), ai (middleware, registry, parsing), content (lint, pipeline with fakes) |
| Provider contracts | Vitest with MSW fixtures | Windows and CI | Every adapter's request shape, header key, error mapping, stream parsing, no credential leaks. Fixtures are recorded by the orchestrator from docs or sandbox calls, **never by Codex**. |
| API integration | Vitest, Hono `app.request()`, PGlite, in-memory Redis and R2 fakes | Windows and CI | Pipeline order, quotas, spend guard, sync convergence, webhooks, deletion, the authorisation matrix |
| App units and components | jest-expo, React Native Testing Library | Windows and CI | Feature stores, screens rendered with fake ports, i18n keys |
| Web end-to-end | Playwright (Chromium, WebKit, mobile viewports), `@axe-core/playwright` | Windows and CI | Full flows against `expo export -p web` served statically, plus the API in `AI_PROVIDER_MODE=fake` with PGlite. The Chromium fake microphone (`--use-file-for-fake-audio-capture`) drives voice and "Say it" flows. |
| Native end-to-end | Maestro in EAS Workflows | EAS cloud (owner's account) | Smoke flows: onboarding, translate, review, paywall shown. Run at milestone gates, not per pull request. |
| Device checklists | Owner, on an iPhone and an Android phone | Gates G0, G1, G2 | Streaming audio, microphone, IAP sandbox, sign-in deep links, notifications, offline |
| AI quality eval | `pnpm eval` golden sets | Nightly with real keys | Translation scored by chrF plus an LLM judge; romanization tone-mark rules; STT word error rate; thresholds fail the job [STK][LS] |
| Live smoke | `pnpm smoke:live` | Nightly | Model availability and deprecations |
| Load and abuse | k6 against the preview deployment with fake providers | Before launch | Rate limits, quotas and the spend guard hold under 50 concurrent clients |

**The existing tests become acceptance specs.** All 44 current tests are mapped in **Appendix A**:

| Group | Specs | What they cover |
|---|---|---|
| Player | A1-A5 | The audio player unit tests |
| AudioController and UI | U1-U13 | Streaming, cancellation and voice-change races |
| Server stream | S1-S4 | The streaming TTS endpoint |
| Learning | L1-L12 | Card, pack and scheduling logic |

New specs extend each group. The fake `AudioContext` in `test/helpers/audio-context.cjs` is ported as-is.

### 5.14 CI and CD

- **`ci.yml`** runs on every pull request and push to main, on `ubuntu-latest` with a pnpm cache:
  - `pnpm install --frozen-lockfile`
  - `turbo lint typecheck test build`
  - Playwright web end-to-end
  - gitleaks
  - license check
  - `drizzle-kit check`

  Branch protection on `main` requires all of these. Merges go through pull requests only.
- **Previews.** The Vercel Git integration deploys a preview of the API and web app per pull request. The Neon integration creates a database branch per preview. Previews run with fake providers by default.
- **`nightly.yml`:** eval, live smoke, model verification and dependency audit. It uses real **dev** keys and opens issues on failure.
- **`release.yml`,** triggered by tags:
  - Changesets bump the version.
  - The API is promoted to production.
  - `eas build --profile production`, then `eas submit` (the owner approves the store submission).
  - Sentry release and source maps.
  - EAS Update channels ship over-the-air JavaScript fixes within the same native runtime version.

### 5.15 Environments and secrets

| Environment | API | Database | AI | Payments | App |
|---|---|---|---|---|---|
| local | `localhost:8787` (node-server) | PGlite for tests; a Neon dev branch for manual runs | **fake by default**; a real dev key only in the owner's `.env.local` | RevenueCat sandbox | `expo start` (web and development build) |
| preview (per PR) | Vercel preview | Neon branch per PR | Fake; real dev key only for allowlisted owner accounts | sandbox | Expo web preview; EAS `preview` channel |
| production | `api.<domain>` (`sin1`) | Neon main (Singapore), point-in-time restore | Production keys in a **separate Google Cloud project** with lowered quotas | live | Stores and `app.<domain>` |

**Secrets inventory** (Appendix D):
- Stored in Vercel environment variables per environment, in GitHub Actions secrets (nightly dev keys only), and in EAS environment settings (public values only).
- `.env.example` is committed.
- Environment variables are validated with zod at boot.
- **Codex worktrees never contain real keys.**

---

## 6. Monetisation, pricing, and what makes it sellable

### 6.1 Plans at launch

These follow [MKT]'s recommendations; the engineering hooks for each are in section 5.9.

| Plan | Price | Contents |
|---|---|---|
| **Free** | $0 | Capped translator. **Unlimited review of cached content.** One starter pack per language. 2 role-play tasters a month. No energy mechanics. |
| **Plus** | $9.99/mo, or $59.99/yr (test $69.99) | All packs and languages. Fair-use translator. Offline packs. "Say it". Ear trainer. 30 min of role-play a month. |
| **Founders lifetime** | $149, web only, limited to a few hundred | Fair-use AI voice (30 min a month). Keep lifetime sales under 15% of revenue [MKT]. |
| **Thai local pricing** | THB 149/mo, THB 990/yr | For Thai speakers learning English, using store price tiers per storefront [MKT]. |

**v1.x additions:**
- Trip Pass: $7.99 for 14 days, non-renewing.
- Family: $99/yr for up to 6 members.
- AI minute top-up: $4.99 for 100 minutes.
- Tutor Pro: about $15/mo.

**v2 additions:**
- Pro: $19.99-24.99, with Live minutes.
- Hotel seats: THB 150-200 per seat per month.

### 6.2 Unit economics: the annual plan is the real margin risk

Per-user AI costs from [STK]'s cost model, at 2026 and 2027 prices:

| User type | 2026 | 2027 |
|---|---|---|
| Free user | $0.18 | $0.26 |
| Typical Plus user | $1.75 | $2.64 |
| Plus user at the caps | $3.75 | $5.70 |

**My adjustment.** Re-running [STK]'s model with role-play cut from 60 to 30 minutes brings the typical Plus user to about **$2.14 at 2027 prices**, because conversation is the largest line, at about $1.00.

| Revenue per month | Net on iOS (Small Business Program, 15%) | Net on web (Stripe) | AI share at $2.14 (iOS / web) |
|---|---|---|---|
| Monthly, $9.99 | $8.49 | $9.33 | 25% / 23% |
| Annual, $59.99 | $4.25 | about $4.79 | **50% / 45%** |
| Annual, $69.99 | $4.96 | about $5.60 | 43% / 38% |

Since annual plans are 59-66% of the mix [MKT], the blended AI share at $59.99 annual would be about 40%. That is well above [MKT]'s target of AI costs under 15% of net revenue.

**What I recommend:**
1. Include 30 role-play minutes and sell top-ups for more.
2. Test $69.99 annual against $59.99.
3. Route by cost: Lite TTS where the language supports it, cached audio first, and translation memo hits.
4. Treat [STK]'s "typical" user as a heavy user. Real median usage is usually lower, and the ledger will show the truth within 4 weeks of beta.
5. **Pricing gate G2:** don't open public sales until beta ledger data shows blended AI cost at or below 30% of net revenue at 2027 prices.

Fixed platform costs at launch are about $25-100 a month, plus Apple's $99 a year and Google's one-time $25 [STK].

### 6.3 What makes this business sellable

Buyers pay 3-5x profit (a 3.9x median on Acquire.com; 2.9x median and 5.4x top quartile for mobile on Flippa). They mark down thin AI wrappers [MKT]. Each item a buyer checks maps to something engineering builds:

| What a buyer checks [MKT] | What engineering does about it |
|---|---|
| 12+ months of verified revenue, MRR trend, churn, annual mix | RevenueCat and Stripe from day one. PostHog cohorts. The revenue events are never custom-built. |
| AI cost per active user **at list prices**, and no dependence on one provider | `usage_ledger` with effective-dated prices. A monthly unit-economics report (`pnpm report:unit-economics`). Registry fallback chains exercised in nightly smoke tests. |
| Content they own, not just prompts | Native-reviewed packs with provenance (reviewer, date, contract assigning rights). Our own audio library. Concept lists in the repo. |
| Clean, tested, documented code; not dependent on the founder | CI gates, ADRs, runbooks, AGENTS.md. Every task has a spec. `docs/transfer-checklist.md` lists every account, domain, key and store listing. |
| IP ownership and licence hygiene | A company owns the code, content, trademark, domains and store accounts. IP assignment from the owner. License allowlist and SBOM. A new private repo with clean history. |
| Privacy compliance (GDPR, Thailand PDPA) | No raw voice retention. Consents with versions. Export and deletion endpoints. A register of data processors. |
| Diversified acquisition | SEO phrase pages (M7). Share links for decks and progress cards. Referral-ready deep links. |

Rough valuations from [MKT]: $5K MRR at a 70% margin is worth about $125-190K, and $20K MRR about $500-750K.

---

## 7. Phase 0: what to do to the live prototype immediately

**Why it's urgent:**
- Four unauthenticated endpoints proxy paid APIs from a public repo. The estimated abuse burn is $5-15 a minute until Google's quotas stop it, and then real users get 429 errors too [BE][QA].
- `/api/translate/text` works as a free general-purpose Gemini chat API, because of prompt interpolation and the raw-text fallback [BE].
- The streaming TTS model `gemini-3.1-flash-tts-preview` is **deprecated**. Access to the 2.5 models is limited to past users [STK][BE].

All Codex tasks here run on the **old repo** in a worktree. The orchestrator verifies them with the existing 44 tests plus new ones.

| ID | Who | Task | Acceptance |
|---|---|---|---|
| **P0-01** | OWNER, 30 min, today | **Provider hard caps.** In the Google Cloud console, lower the Generative Language API quotas for requests per minute and per day (for example 60 and 2,000). Add a billing budget with alerts at 50, 90 and 100%. Confirm billing is enabled (the paid tier, so your data isn't used for training). Set the Groq spend limit if the console offers one. Review 30 days of usage for anomalies; if there are any, rotate the Gemini and Groq keys and update Vercel. Optionally add a Vercel Firewall rate-limit rule on `/api/translate/*` if your plan allows (verify). | A checklist with screenshots saved in `docs/phase0.md`. |
| **P0-02** | OWNER, 10 min | Create an Upstash Redis database (free tier, Singapore). Add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to Vercel. Choose an access code and store `ACCESS_CODE_HASH` and `ACCESS_COOKIE_SECRET`. | The variables exist in Vercel production. |
| **P0-03** | Codex | **Spend gate on the API**, in a new `lib/guard.ts`: (1) `AI_ENABLED` kill switch, returning 503 `SERVICE_PAUSED`; (2) `POST /api/unlock` checks the access code and sets an HMAC-signed `httpOnly` cookie for 30 days, and every `/api/translate/*` route requires it (401 otherwise); (3) Upstash per-IP fixed-window limits of 30 a minute and 300 a day, returning 429, and **failing closed** in production if the Upstash variables are missing; (4) caps: text 2,000 characters, TTS 500, voice allowlist {Kore, Puck}, and allowlists for image and audio media types; (5) `sourceLang` and `targetLang` validated against `SUPPORTED_LANGUAGES`; (6) stable error codes with no provider text; (7) the Gemini key moved to the `x-goog-api-key` header. | The 44 existing tests pass. New tests cover: 401 without the cookie, 503 with the kill switch, 429 via an injected fake limiter, 413 for oversized text, 400 for an unknown language, voice or media type, no `?key=` in any fetch URL, and no upstream error text in any response body. |
| **P0-04** | Codex | **Client hardening.** An unlock screen. `apiFetch` tolerates non-JSON bodies and maps error codes to friendly text [FE]. Client-side image downscaling to 1600 px JPEG at quality 0.8. Voice and photo requests send `tts: false` and use the streamed Play path [FE][BE]. | Tests: a non-JSON 502 shows friendly text; a 12 MP fixture uploads at 1.5 MB or less (vm harness plus a canvas stub); voice and photo requests never include `tts: true`. |
| **P0-05** | OWNER | **Repo and long-lead items.** Make the GitHub repo **private** and add an "All rights reserved" LICENSE [QA]. Start: the company entity, a D-U-N-S number (needed for Apple organisation enrolment; it takes weeks), Apple Developer ($99 a year), Google Play Console ($25), domains for the top 2-3 names, a trademark knockout search (section 1.4), and accounts for Vercel Pro (from M2), Neon, Cloudflare, Sentry, PostHog, RevenueCat, Resend, Azure and Expo, **all under a company email**. | A checklist in `docs/phase0.md`. |
| **P0-06** | Codex | **Model migration and cost trims.** The streaming and unary TTS both use the current non-deprecated Flash TTS model, `gemini-3.8-flash-tts` (verify). The orchestrator pastes the current request shape into the task spec, because Codex has no network. Add `thinkingConfig {thinkingBudget: 0}` plus `responseMimeType: application/json` with a schema on the 2.5 Flash calls; the owner is a prior user, so 2.5 still works for this deployment. Groq moves to `whisper-large-v3-turbo` with a `language` hint and the real media type. Add an **"Export my deck (JSON)"** button to Learn, for the M4-10 import. | Tests pass, including new parsing tests (fenced JSON, empty output, blocked output) and a test that the export JSON round-trips. OWNER live smoke: translate TH and EN, play audio, a photo from a 12 MP image, a voice clip. |
| **P0-07** | OWNER | Deploy. Freeze feature work on the prototype. Keep it live, behind the gate, for personal use and demos until the new app replaces it. | The production URL responds with 401 without the cookie. |

---

## 8. Milestone roadmap, sized for Codex

### 8.1 Codex execution protocol

**Roles:**
- **Orchestrator (Claude):**
  - Writes `docs/tasks/<ID>.md` and **the acceptance tests first**. They should fail (red) before the run.
  - Pre-installs any dependencies the task needs, outside the sandbox.
  - Runs Codex, then verifies independently. It never trusts Codex's own claim of success.
  - Reviews the diff for scope creep and security, opens a pull request, merges when CI is green, and logs the task in `docs/progress.md`.
- **Codex:** implements until the named tests pass and `pnpm verify` is green, without editing anything outside its scope.
- **Owner:** does the tasks marked **[OWNER]** (accounts, keys, store consoles, device checks, content review) and approves gate decisions.

**One task, one run, one worktree** (PowerShell on the owner's machine; check flags with `codex exec --help` in task S-06):

```powershell
git worktree add ..\hw-wt\M2-07 -b task/M2-07 origin/main
# orchestrator: pnpm -C ..\hw-wt\M2-07 add <deps listed in spec>   (network happens here, not inside Codex)
Get-Content docs\tasks\M2-07.md -Raw | codex exec -C ..\hw-wt\M2-07 -s workspace-write `
  --output-schema docs\codex\task-result.schema.json -o .codex\out\M2-07.json -
pnpm -C ..\hw-wt\M2-07 verify:task M2-07     # orchestrator's independent check (lint, typecheck, named tests)
```

Alternatively, use Codex's `--worktree` flag instead of adding the worktree by hand.

**Rules written into every prompt.** The template is in Appendix C.
- Modify only the paths listed under "In scope".
- Add no dependencies.
- Use no network.
- Never create or read `.env*` files that hold values.
- Use fakes from `packages/ai/fakes`.
- If blocked, stop and return `status: "blocked"` with the reason.

**Task sizing:**
- Every task is **S** (under about 300 changed lines, 1 package) or **M** (under about 800 lines, at most 2 packages).
- Anything larger is split before it is run.
- A task that fails twice (with its failure log fed back into the retry) gets split, or goes to the owner or orchestrator.

**Parallelism.** Tasks with no dependency on each other run in parallel worktrees. Package boundaries keep merge conflicts rare. Expect about 90 tasks and about 130 Codex runs to reach MVP.

### 8.2 Milestone overview

These are calendar estimates for a solo owner with Codex, starting 2026-09-29.

| Milestone | Goal | Window | Gate |
|---|---|---|---|
| **P0** Phase 0 | Stop the bill risk, get off deprecated models, make the repo private | Sep 29 - Oct 3 | Prototype is gated |
| **M0.5** Spikes | Prove native streaming audio, PCM mic, IAP, auth, and pick models by eval | Oct 6 - Oct 17 | **G0**: platform confirmed or fallbacks chosen |
| **M1** Foundation | Monorepo, CI, core logic, audio package, UI tokens, i18n, app shell, local store | Oct 13 - Oct 24 | CI green on Windows and Linux |
| **M2** API platform | Hono API with the full safety pipeline, database, auth, AI ports and adapters, cache, sync, deployment | Oct 20 - Nov 14 | Preview deploy passes the smoke tests |
| **M3** Translate | Complete translator on web and native with streaming audio, voice, photo, history, save | Nov 3 - Nov 21 | **G1**: owner device check; web alpha |
| **M4** Learn | Content pipeline, Thai A1 packs, FSRS review, Daily 5, offline, import | Nov 10 - Dec 12 | Packs reviewed by a native speaker |
| **M5** Speak | "Say it" pronunciation, ear trainer, 3+3 role-play scenes | Nov 24 - Dec 19 | Role-play cost per minute within budget |
| **M6** Monetise and launch readiness | RevenueCat, paywall, quotas UX, privacy, analytics, store assets, native end-to-end, load test | Dec 1 - Jan 9 | **G2**: beta metrics and pricing gate |
| **M7** Landing page and public launch | Astro site, waitlist, SEO phrase pages, deep links, share cards | Dec 15 - Jan 23 (M7-01 and M7-02 can start after M2) | Public store launch |
| **M8+** v1.x | Tone Mirror, conversation mode, couple and family, tutor-lite, Vietnamese, Trip Pass | Feb - Apr 2027 | |

### 8.3 Task decomposition, MVP through public launch

In the tables below, **[OWNER]** marks tasks that need the owner, and "Deps" lists the tasks each one depends on.

#### M0.5: De-risking spikes

These produce throwaway code in `spikes/`. Each has a pass/fail outcome.

| ID | Task | Acceptance | Deps |
|---|---|---|---|
| S-01 | Expo development build. Stream NDJSON PCM from a local fake server and from the gated prototype `/api/translate/tts`, via `expo/fetch`, into a `react-native-audio-api` `AudioContext`, using the TypeScript port of `streaming-audio.js`. **[OWNER]**: EAS account; Apple Developer account for iOS device builds; register device UDIDs. | Player unit tests pass with the fake context. On the owner's iPhone and Android phone: first audio under 1 s on LAN, no audible gaps at 1.0x, Stop takes effect immediately, and a second play needs no request. | P0-05 |
| S-02 | PCM microphone capture to 16 kHz mono WAV on web (AudioWorklet) and native (`react-native-audio-api` recorder). A script sends the WAV to Gemini Transcribe and to Azure th-TH pronunciation assessment. **[OWNER]**: Azure Speech resource; runs the script with dev keys. | The WAV header is valid (unit test). A Thai phrase is transcribed and scored on both platforms. The owner records the results in the spike notes. | S-01 |
| S-03 | RevenueCat sandbox: one `plus` entitlement on iOS, Android and web (Stripe test mode). **[OWNER]**: App Store Connect and Play products, RevenueCat project, Stripe test account. | Purchase, restore and cancel work on all 3 platforms. The webhook payload is captured as a fixture. | S-01 |
| S-04 | Better Auth with the Expo plugin: anonymous user, then link Apple, Google or email OTP. Deep links on a device and redirects on web. **[OWNER]**: Apple Services ID and key, Google OAuth clients. | The `user_id` survives linking on both platforms. Sessions persist across an app restart. | S-01 |
| S-05 | **Model bake-off harness.** Codex builds the harness; the owner and a native speaker run it. (a) A translation golden set: 200 EN<->TH items covering politeness particles, numbers, food, medical and slang. (b) A blind TTS test: Gemini 3.8 Flash TTS against Azure Premwadee and Niwat, ElevenLabs and gpt-4o-mini-tts. (c) STT word error rate on 50 clips. | A scoring sheet is produced. The registry defaults are chosen and recorded in ADR 0004 [STK][LS]. | P0-05 |
| S-06 | (Orchestrator) Shake down Codex on Windows: `codex exec` with the output schema in a worktree; confirm sandbox and network behaviour, stdin prompts and `-o` output. Write `scripts/codex-task.ps1`. | A trivial task completes and produces a JSON result that matches the schema. | none |

**Gate G0:**
- If S-01 fails on native, apply the unary MP3 fallback (section 2.3) and record it in ADR 0001.
- If S-03 or S-04 fail on web, use the Stripe Checkout link and a separate web auth flow.
- The platform decision stands either way.

#### M1: Foundation

This work happens in the new private repo.

| ID | Task | Acceptance | Deps |
|---|---|---|---|
| M1-01 | Monorepo scaffold: pnpm, Turborepo, TypeScript strict, ESLint and Prettier presets, `.gitattributes` (LF), `.nvmrc` (Node 24), `engines`, `AGENTS.md` (Appendix B), root scripts `verify` and `verify:task`. | `pnpm install --frozen-lockfile && pnpm verify` is green on Windows (PowerShell) and Ubuntu. | S-06 |
| M1-02 | CI: `ci.yml` (install, verify, build), gitleaks, license allowlist check, audit (non-blocking), concurrency cancel. **[OWNER]**: enable branch protection. | A throwaway PR with a failing test goes red. The clean PR goes green. | M1-01 |
| M1-03 | `packages/core/languages`: registry of the 17 prototype languages with full metadata, and a zod schema. | Tests: BCP-47 codes are valid and unique; `th` has Paiboon+ and `thai5`; `ar` is `dir=rtl`; `fil` is handled consistently [BE]. | M1-01 |
| M1-04 | `packages/core/model`: zod schemas for Concept, Item, Variant, Token, Gloss, Deck, AudioRef, ReleaseManifest, LearnerProfile, Card, ReviewLog, the API contracts, and the error envelope and codes. `speechText(item, gender)`. | Fixture tests pass. `speechText` never contains "/" (regression for ครับ/ค่ะ [LRN]). Types are exported and build. | M1-03 |
| M1-05 | `packages/core/srs`: wraps `ts-fsrs` (pinned): `review()`, `foldLogs()`, a daily new-card cap, relearning steps, `isMastered()` based on stability, and exercise-to-rating mapping (correct and fast = Good/Easy; slow or hinted = Hard; wrong = Again) [LS]. | Specs L7-L12 (Appendix A), plus fast-check properties: fold(shuffle(logs)) = fold(logs); duplicate logs are ignored; a lapse lowers stability; "5 correct, 1 miss, 1 correct" never schedules 60 days [LRN]. | M1-04 |
| M1-06 | `packages/audio`: TypeScript port of the `Player` with an injected `AudioContext` factory and `fetch`; NDJSON reader; PCM<->WAV; resampler to 16 kHz; a 200 ms jitter pre-buffer [FE]; the ported fake `AudioContext`. | Specs **A1-A5** ported verbatim, plus A6 (pre-buffer holds the start until 200 ms is queued or the stream ends) and A7 (no scheduling after `dispose`). | M1-01 |
| M1-07 | `packages/audio/controller`: the `AudioController` state machine with ports `SpeechSource` (stream, url), `ClipPlayer` and `AudioCache`. | Specs **U1-U13** ported as controller tests, plus U14: replaying never hides Stop (regression for [FE]'s bug). | M1-06 |
| M1-08 | `packages/ui`: tokens (light and dark), per-script font stacks, motion tokens, the `feedback` module interface with a haptic and earcon map, primitives (Button, IconButton, Card, Chip, Sheet, Toast, ToneText, ProgressRing). | A contrast test shows every text/background token pair is at least 4.5:1 (fixes white on #FF6B00 at 2.86:1 [FE]). jest-expo renders every primitive. `feedback` calls are asserted with mocks. | M1-01 |
| M1-09 | `packages/i18n`: i18next with en and th, a key-lint script, and an ESLint no-literal-string rule scoped to `apps/app/src/features`. | The lint fails on a planted literal. Missing th keys fail. | M1-01 |
| M1-10 | `apps/app` scaffold: Expo Router with tabs, providers (theme, i18n, query client, error boundary), `eas.json` profiles, jest-expo, and Playwright with `webServer` serving `expo export -p web`. | `pnpm --filter app test` passes. `pnpm e2e:web` passes the smoke test (loads, tabs switch, axe shows no serious issues). The web export builds on Windows. | M1-08, M1-09 |
| M1-11 | App `LocalStore` port: a web adapter (Dexie) and a native adapter (`expo-sqlite` with Drizzle), with **one shared contract suite** run against `fake-indexeddb` and `better-sqlite3`. | The same suite passes on both adapters. A quota error surfaces as a typed `StorageFullError`. | M1-04, M1-10 |

#### M2: API platform

| ID | Task | Acceptance | Deps |
|---|---|---|---|
| M2-01 | `apps/api` scaffold: Hono, the Vercel entry (`sin1`, `maxDuration` 60), `@hono/node-server` for local runs, a zod environment schema and `.env.example`, `requestId`, CORS allowlist, security headers, JSON logger, `errorMapper`, `/health` and `/health/ready`. | Tests: unknown routes return the 404 envelope; a thrown error returns `INTERNAL` with a `requestId` and no message or stack; `ready` lists the *names* of missing config; an unknown origin is rejected. | M1-04 |
| M2-02 | `packages/db`: Drizzle schema for every MVP table in section 5.3, migrations, seed, a PGlite helper, `db:check`. | Migrations apply from zero on PGlite. Constraint tests: one card per (user, item, skill); inserting the same review log twice is a no-op; cascades on user delete. | M1-04 |
| M2-03 | Auth: Better Auth (Drizzle adapter, anonymous, email OTP via a Resend port with a fake, Apple and Google configuration, Expo plugin), `DELETE /v1/me`, `GET /v1/me/export`. **[OWNER]**: OAuth credentials for the live check. | Tests on PGlite: an anonymous user links email and keeps the same `user_id` and cards. Deletion leaves **zero rows** in every user-owned table (found by schema introspection). The export contains every data category. | M2-01, M2-02 |
| M2-04 | Rate limiting: a `RateLimiter` port (Upstash adapter and memory fake), per-user and per-IP sliding windows, and `POST /v1/session/anonymous` behind a `TurnstileVerifier` port with a fake. | Tests: 429 with `Retry-After`; anonymous creation is limited per IP; an invalid Turnstile token returns 401. | M2-03 |
| M2-05 | Quotas and plans: the `plans.ts` catalog (section 5.10), a Redis counter port, the `requireQuota(cap, units)` middleware, entitlement lookup, `GET /v1/me/usage`. | Tests: free users are blocked after N with `QUOTA_EXCEEDED`; Plus users get the higher limit; **cache hits don't count**; month rollover works (UTC, documented). | M2-04 |
| M2-06 | Spend guard: the ledger writer, an effective-dated price table (including 2027 prices), daily aggregation in Redis, soft and hard caps, the `AI_ENABLED` switch, per-provider breakers, an owner alert through the email port. | Tests with a fake clock: above the soft cap guest and free get `SERVICE_PAUSED` while Plus still works; above the hard cap everyone does; the alert is sent once a day; the breaker opens after N failures and moves to half-open after a cooldown. | M2-05 |
| M2-07 | `packages/ai` ports, middleware (timeout, retry, fallback, breaker, cache, ledger, tracing), registry with code defaults and overrides, and **deterministic fakes** for every port, including a controllable stream. | Middleware unit tests. The registry resolves (capability, language, tier) to a chain. A **capability-matrix test** confirms `th` never resolves to a TTS model without Thai support. | M1-04 |
| M2-08 | Gemini adapters: translate, enrich and vision via structured output; TTS unary and streaming (reusing the `lib/tts-stream.ts` SSE parser); transcribe. **The orchestrator records the MSW fixtures from current docs.** | Specs **S2-S3** ported. Parsing golden tests (fenced, empty, blocked, non-JSON, wrong script, sanity-check failure). No `?key=` in URLs. `finishReason` handling returns `CONTENT_BLOCKED`. | M2-07 |
| M2-09 | Azure Speech adapters: pronunciation assessment (short-audio REST) and the neural TTS fallback. | Fixture tests. The locale matrix contains th-TH and en-US. Scores are normalised to `PronunciationScore`. | M2-07 |
| M2-10 | Fallback adapters: OpenAI (structured translate, mini transcribe) and Groq (`whisper-large-v3-turbo`). | Fixture tests. Chain test: Gemini returns 503 twice, OpenAI serves the request, and the ledger has 2 rows with `fallback_depth` 0 and 1. | M2-07 |
| M2-11 | Audio cache and `POST /v1/tts`: an `ObjectStore` port (S3 or R2 adapter and memory fake), an `AudioEncoder` port (WebAssembly MP3), content-address keys, cache hit returns `{url}`, a miss streams NDJSON and then `{done: true, url}`. | Specs **S1, S4** ported, plus new S5-S9 (Appendix A). | M2-08 |
| M2-12 | `POST /v1/translate`, `/translate/voice`, `/translate/image`, `/enrich`: caps, magic-byte media checks, translation memo, a single-call vision request, voice returning text only (no bundled TTS). | Contract tests for each endpoint with fakes. 413, 415 and 400 codes. A memo hit makes no provider call. The describe mode answers in the learner's native language (fixes [FE]). Reverse-direction enrichment attaches romanization for the **target-language side** (fixes [LRN]). | M2-08, M2-05 |
| M2-13 | Sync: `POST /v1/sync/push` (idempotent logs, last-writer-wins upserts with tombstones) and `GET /v1/sync/pull?cursor=`; the server folds logs into card state with `core.foldLogs`. | A two-device simulation converges. Pushing the same batch twice is a no-op. Clock-skewed logs converge. Tombstones propagate. | M2-02, M1-05 |
| M2-14 | Content and sharing: `GET /v1/content/manifest`, `POST /v1/decks/:id/share` (signed token), `POST /v1/decks/import/:token`, `POST /v1/reports`. | Tests: a tampered token returns 401; importing twice is idempotent; a report stores the item ID and version. | M2-02 |
| M2-15 | Deployment wiring **[OWNER]**: Vercel Pro project (`sin1`), Neon (Singapore) with the Vercel integration, Upstash, the R2 bucket and CDN custom domain, Sentry, and environment variables per environment. Codex writes `docs/runbooks/deploy.md` and `pnpm smoke:deploy`. | The preview URL passes `smoke:deploy`: `/health/ready` is green, and an anonymous session plus a fake-mode translate succeed. | M2-01 to M2-14 |
| M2-16 | Nightly: `smoke:live`, `ai:verify-models`, `eval` (scaffold, using the S-05 golden sets); a failure opens an issue. **[OWNER]**: add the dev keys as GitHub secrets. | A dry run with fakes passes. The first real nightly run is green or files an issue. | M2-08 to M2-10 |

#### M3: Translate experience

| ID | Task | Acceptance | Deps |
|---|---|---|---|
| M3-01 | App API client: typed Hono RPC, timeouts, a single retry for idempotent GETs, error-code to i18n mapping, `requestId`, token storage port (secure store or cookie). | A unit test for every error code. A non-JSON 502 produces friendly text. A timeout produces the `offline` state. | M2-01, M1-10 |
| M3-02 | Platform audio adapters: `audioContext.web.ts` (`window.AudioContext` with unlock during the tap) and `.native.ts` (`react-native-audio-api`), `fetch` adapters (`expo/fetch` on native), `ClipPlayer` (HTMLAudio or expo-audio), `AudioCache` (Cache Storage or `expo-file-system`), and the `useAudioController` hook. | The U specs pass against the real web adapters in Playwright (fake API stream). **[OWNER]** device check at G1. | M1-07, M3-01 |
| M3-03 | Language bar: searchable picker with recents, a remembered language pair, swap that uses `detectedLang` and swaps the text too, a detected-language chip, `lang` and `dir` on text. | Component tests. Playwright: Arabic output renders with `dir="rtl"`; swap after auto-detect works (fixes [FE]). | M3-01 |
| M3-04 | Text translate screen: composer (character counter, Ctrl/Cmd+Enter on web), inline progress with stage text, result card (tone-coloured romanization, register and gender chips, copy and share), controls for auto-play, normal/slow and voice. | Playwright with the fake API: type, see the result, play, stop, replay without a request. axe is clean. Screenshot at 375 px with no wrapped control rows [FE]. | M3-02, M3-03 |
| M3-05 | Voice input: hold-to-talk and tap-to-toggle, a `Recorder` port (AudioWorklet or native) producing WAV at 16 kHz, timer and level meter, a 60 s cap, a permission error taxonomy (denied, not found, insecure context), tracks always stopped. | Recorder state machine tests. Playwright on Chromium with the fake mic: voice, transcript, translation. The mic is released on every error path [FE]. | M3-04, S-02 |
| M3-06 | Photo and "What is this?": camera or gallery, downscale to 1600 px at quality 0.8, preview and crop, mode switch, result lands in the editable source box. | A 12 MP fixture comes out at 1.5 MB or less. Playwright with a file-chooser fixture. | M3-04 |
| M3-07 | History, favourites and Save-to-Learn: local-first, synced, searchable, retention setting; Save calls `/v1/enrich` and creates a user Item and Cards. | Tests: saving a th→en translation stores **Thai** audio and romanization references (regression [LRN]); duplicates merge; saving works for **any** language pair (fixes [FE]). | M3-04, M2-12, M1-11 |
| M3-08 | Onboarding v1 (section 4.4, without speaking), plus an age gate. | Playwright: finished in 6 taps or fewer; state persists; an under-18 answer shows the blocked screen. | M3-04 |
| M3-09 | Offline and error UX: network banner, queued sync, toasts (no `alert()` or `confirm()`), retry buttons; when offline, translation falls back to searching saved phrases. | Playwright offline tests: no unhandled errors; queued items sync on reconnect. | M3-07 |
| M3-10 | Web alpha deployment: Vercel static project for the app, CSP and Permissions-Policy, PNG icon set and manifest; EAS `preview` build for internal distribution. **[OWNER]** triggers EAS. | Lighthouse CI: performance 85+ (mobile) and accessibility 95+. A test checks the headers. TestFlight and Play internal builds install. | M3-01 to M3-09 |

**Gate G1:** the owner runs the device checklist (streaming, mic, photo, offline) on iOS and Android, and the web alpha is shared with 5-10 friendly users.

#### M4: Learn core

| ID | Task | Acceptance | Deps |
|---|---|---|---|
| M4-01 | `packages/content` source format (concepts in YAML with category, CEFR level and order). Import the 121 prototype phrases as concepts plus Thai items: remove "My name is Phil", split ครับ/ค่ะ into variants, flag everything for re-romanization [LRN]. | `content:lint` passes: stable IDs, no "/", gender variants present, no personal names, every concept has a category and an order. | M1-04 |
| M4-02 | Generation CLI `content:generate` (run by the owner or orchestrator with real keys; Codex tests it with fakes): realizations, Paiboon+ romanization, tokens and tones, en and th glosses, notes. Includes a rule-based **Thai tone calculator** (consonant class, syllable type, vowel length, tone mark) that cross-checks the LLM's tone labels [LS]. | The pipeline writes valid drafts from fake fixtures. The tone calculator passes a 50-word golden list reviewed by a native speaker **[OWNER]**. Mismatches are flagged, never silently accepted. | M4-01, M2-08 |
| M4-03 | Review workflow: export drafts to CSV or Google Sheets for the reviewer, import edits, record reviewer and date as provenance; only reviewed items can be published in "verified" packs. **[OWNER]**: hire a Thai reviewer. | A round-trip test keeps IDs. Publishing an unreviewed item fails. | M4-02 |
| M4-04 | Audio batch and publish: `content:audio` (batch TTS, normal and slow, 2 voices, MP3 to R2 by hash) and `content:publish` (immutable pack JSON, audio manifest, checksum, `content_releases` row). | Tests with fakes. Re-running uploads nothing new. The manifest checksum verifies. | M4-03, M2-11 |
| M4-05 | Pack download and offline: manifest check, download with progress, pause and resume, a storage estimate, an "available offline" badge; version upgrades keep progress because IDs are stable. | Test: upgrading v1→v2 with a typo fix keeps the card state and adds **no** duplicates (fixes [LRN]). Playwright: a review session works with the network disabled and makes zero requests. | M4-04, M1-11 |
| M4-06 | Exercise engine (`packages/core`): listen→meaning multiple choice, script→meaning multiple choice, meaning→script multiple choice, tile builder from tokens, typed answer with normalisation and fuzzy matching (romanization accepted), self-graded recall; distractors from the same category; grading into FSRS ratings [LS]. | Deterministic tests with a seeded RNG. A distractor never equals the answer. Tiles use the stored tokens (no `Intl.Segmenter`). | M1-05 |
| M4-07 | Review session UI: the Daily 5 composer (due cards, a cap on new cards, a mix of types), exercise screens with `feedback`, prefetching the next item's audio, a summary with the retention forecast, keyboard shortcuts on web. | Playwright runs a full session. Composer unit tests. No network during an offline session. Reduced motion is honoured. | M4-06, M4-05, M3-02 |
| M4-08 | Decks and packs screens: packs catalogue with progress and an idempotent "Add missing N", My phrases deck, card detail (tones, variants, notes, normal and slow audio, report button), deck sharing through M2-14. | Component tests and Playwright (share, then import on a second account). | M4-07, M2-14 |
| M4-09 | Streaks and reminders: activity counted by local day, earned freezes, 1-day repair, daily goal, local reminders with rotating templates and a daily cap [LS]. | Pure logic tests across daylight-saving and time-zone changes. Notification scheduling tested with mocks. | M4-07 |
| M4-10 | Prototype import: read the JSON from P0-06, match by normalised Thai text, map `knownCount` to an approximate FSRS state, keep unmatched rows as user items. | A fixture of real prototype data imports. Matched and unmatched counts are asserted. | M4-05, P0-06 |
| M4-11 | English for Thai speakers (beta): concepts realised in `en` with `th` glosses, the full Thai UI, romanization off for Latin targets. Behind a feature flag (cuttable). | `content:lint` passes for the en pack. Playwright in the th UI locale. | M4-04 |

#### M5: Speak

| ID | Task | Acceptance | Deps |
|---|---|---|---|
| M5-01 | `POST /v1/pronounce`: 15 s WAV to the Azure adapter, a normalised score, quota applied, **audio never persisted**. | Fixture tests. A test proves there are no object-store or database writes of audio. | M2-09, M2-05 |
| M5-02 | "Say it" UI on cards and results: record, then an animated word and syllable heatmap, native/mine replay, retry; the score feeds the FSRS `speak` skill. | Component tests with a fake scorer. Playwright with the fake mic. | M5-01, M3-05 |
| M5-03 | Tone ear trainer: "which tone?", same/different, and minimal-pair drills from cached audio and a curated Thai minimal-pair list; adapts to about 80% accuracy; stores a confusion matrix [LS]. | Pure logic tests. A lint confirms each minimal pair differs only in tone. | M4-05 |
| M5-04 | Role-play server: scenario schema (goals, vocabulary, persona, level, target language pinned), a turn endpoint (transcribe, then `TutorLLM` structured output, then TTS), a script-based **language drift detector** that regenerates once, minute metering and caps, text-only transcripts [LS]. | Tests with fakes: drift triggers regeneration; the cap ends the session gracefully; each turn is written to the ledger; corrections use the prompt (self-correction) style. | M2-08, M2-11, M2-05 |
| M5-05 | Role-play UI: scene intro that pre-teaches phrases, voice or text turns, animated goal cards, a hint and a native-language rescue button, a recap with 3 fixes and "add 5 phrases". | Playwright runs a full scene with the fake tutor, and the recap creates cards. | M5-04, M4-08 |
| M5-06 | Scenario content: Thai (taxi, market, restaurant) and English for Thai speakers (hotel guest, directions, ordering). **[OWNER]**: review. | `content:lint` passes for the scenarios. The owner signs off. | M5-04 |
| M5-07 | Onboarding first-win upgrade: say "สวัสดีครับ/ค่ะ", see the score, get the first card. | Playwright with the fake mic. | M5-02, M3-08 |

#### M6: Monetise and launch readiness

| ID | Task | Acceptance | Deps |
|---|---|---|---|
| M6-01 | RevenueCat client: `react-native-purchases` on all 3 platforms, offerings, purchase and restore, `logIn` with our `user_id`, our own paywall UI (annual highlighted, trial terms stated explicitly, restore and legal links), an entitlement hook. **[OWNER]**: products in each store, RevenueCat and Stripe. | Unit tests with a RevenueCat mock. Playwright: the web paywall renders fake offerings. | S-03, M3-10 |
| M6-02 | Webhooks to entitlements: auth header check, idempotent handling, REST verification, grace period, refunds. | Tests with RevenueCat sample payloads: INITIAL_PURCHASE, RENEWAL, CANCELLATION, EXPIRATION, BILLING_ISSUE, PRODUCT_CHANGE, TRANSFER. | M2-05 |
| M6-03 | Honest billing: a local notification and a Resend email 48 hours before a trial ends (Vercel Cron scan), manage-subscription links, a cancellation flow with no dark patterns [MKT]. | Scheduling tests. The email template renders in en and th. | M6-02 |
| M6-04 | Quota UX: usage meters in Me, a warning at 80%, contextual paywall on `QUOTA_EXCEEDED`, guests prompted to sign in to keep their progress. | Playwright. | M6-01 |
| M6-05 | Account and privacy screens: sign-in (Apple, Google, email code), **in-app deletion**, data export, voice-processing consent listing the processors, analytics consent where required. | Playwright: the deletion flow leaves an empty account; the consent version is stored. | M2-03 |
| M6-06 | Analytics and monitoring client: typed PostHog events (section 5.12), consent-aware; Sentry with EAS source-map upload; request ID propagation. | Event schema tests. A lint rule blocks personal data in properties. | M3-01 |
| M6-07 | Legal documents: privacy policy, terms, AI disclosure and subscription terms, drafted in Markdown from a facts sheet and linked in the app and site. **[OWNER]**: lawyer review. | The documents exist and render. Links are checked in Playwright. | M6-05 |
| M6-08 | Store readiness: icons and splash; en and th metadata; screenshot automation (Playwright web plus Maestro native); answers for privacy labels and Google Play's Data safety form; age-rating answers; review notes with a demo account. **[OWNER]**: submits. | An asset checklist, with every file generated by script. | M6-01 to M6-07 |
| M6-09 | Native end-to-end: Maestro flows (onboarding, translate text, review session, paywall shown) in EAS Workflows. **[OWNER]**: EAS plan. | Green on iOS and Android preview builds. | M6-08 |
| M6-10 | Load and abuse test: k6 scripts against the preview (fake providers), 50 concurrent clients, scripted abuse (anonymous session farming, oversized bodies, quota evasion). | Rate limits, quotas and the spend guard all hold. A report is saved to `docs/`. | M2-06 |
| M6-11 | Runbooks and resilience: spend spike, provider outage, model deprecation, store rejection; a Neon point-in-time restore drill; Sentry alerts sent to the owner. | The restore drill is documented with timings. Alerts are tested. | M6-10 |

**Gate G2** (beta: TestFlight, Play closed testing and the web beta, 2-4 weeks):
- At least 5% of downloads start a trial, and at least 30% of trials convert [MKT].
- Blended AI cost is at or below 30% of net revenue at 2027 prices (section 6.2).
- Crash-free sessions are at least 99.5%.
- No P1 bugs are open.

Then the stores go public.

#### M7: Landing page and public launch

M7-01 and M7-02 can run in parallel any time after M2.

| ID | Task | Acceptance | Deps |
|---|---|---|---|
| M7-01 | `apps/site` Astro: home (interactive demo of the loop, tone demo), features, pricing generated from the `plans.ts` catalogue, FAQ, legal pages from the repo's Markdown, en and th with `hreflang`. The owner may apply their website-craft design method. | Lighthouse 95+ in every category. axe is clean. Cumulative layout shift under 0.05. | M2 |
| M7-02 | Waitlist and beta signup: `POST /v1/waitlist` with Turnstile, a double opt-in email, a PostHog funnel. | API tests. A Playwright signup test. | M2-04 |
| M7-03 | Programmatic phrase pages from **verified** content only, for example `/th/how-to-say/<slug>`: CDN audio, romanization, tones, notes, a CTA deep link, sitemap, structured data [MKT]. | The build generates N pages. Each has a canonical URL and `hreflang`. A CI check confirms the fixture audio URLs return 200. | M4-04, M7-01 |
| M7-04 | Deep links: `apple-app-site-association`, `assetlinks.json`, universal and app links, a deferred "save this phrase" link, and the web fallback. | A validation script plus a Maestro deep-link flow. | M6-09 |
| M7-05 | Share cards: streak and level-up images and a deck-share landing page (server-rendered Open Graph images). | Snapshot tests of the rendered images. | M4-09, M2-14 |
| M7-06 | Launch instrumentation: landing → install or web app → trial funnels, UTM capture, and a launch checklist. **[OWNER]**: go live. | A PostHog dashboard exists. The checklist is complete. | M7-01 to M7-05 |

### 8.4 After launch (specs are written when each milestone starts)

- **M8, Tone and speaking depth.**
  - Tone Mirror: pitch detection with YIN or pYIN in an AudioWorklet or on native buffers; contours in semitones relative to the speaker's own range; per-syllable time alignment; an SVG or Skia overlay [LS].
  - Shadowing Studio.
  - Karaoke highlighting, driven by Azure TTS word-boundary events or proportional syllable timing.
  - Starts with a spike for pitch accuracy on 20 tone recordings reviewed by a native speaker.
- **M9, Conversation interpreter.** Split screen, auto language switching, turn-based by default, and a recap that feeds Save-to-Learn [MKT][LS].
- **M10, Couple, Family and tutor-lite.**
  - Households: shared decks, recording your own voice for an item (stored as the user's own audio with consent), phrase of the day.
  - Classes: join code, assign decks, a basic dashboard, free for up to 5 students.
  - Family plan and top-ups.
  - App Attest and Play Integrity for anonymous sessions.
- **M11, Vietnamese.** The readiness checklist (Appendix E) end to end. This proves "a new language is mostly content".
- **M12, Commerce extras.** Trip Pass, the Founders deal if it isn't already live, Thai local pricing, and server-timed push.
- **v2.**
  - Teacher Studio with the AI lesson builder.
  - Premium realtime role-play (ephemeral tokens; ask for a Vertex AI contract review first).
  - Script Academy.
  - Adaptive placement.
  - Pocket Drive.
  - A B2B hospitality pilot.
  - Marketplace later, with strict QA [LS].

---

## 9. Risks and open decisions

### 9.1 Risks

| Risk | Severity | Mitigation |
|---|---|---|
| **Uncapped AI bill from open endpoints** (live today) [BE][QA] | Critical | Phase 0 (P0-01 to P0-07) this week. In the rebuild: the pipeline, the spend guard and provider quotas. |
| **Gemini API terms bar apps "likely to be accessed" by under-18s** [STK] | High (legal) | Launch 18+: age attestation at onboarding, the store age rating set to match, and marketing aimed at adults (the segments are adults anyway). Before any teen or school audience (Teacher Studio for schools), get legal review of **Vertex AI on Google Cloud terms** or another provider (verify with counsel). The provider ports make that swap a configuration and adapter change. |
| **Privacy of voice, photos and personal messages** under PDPA and GDPR | High | No raw audio retention. Paid AI tiers only [STK]. A versioned consent before first mic use. Processors disclosed. Export and deletion. Singapore data regions. Short log retention. Apple's rule on sharing personal data with third-party AI needs explicit disclosure and permission in the app (verify current guideline wording). |
| **App Store rules**: 4.2 minimum functionality, 3.1.1 IAP, 4.8 sign-in, 5.1.1(v) deletion, link-out uncertainty [STK] | Medium | A native Expo app (not a wrapper). IAP for all digital purchases. Sign in with Apple. In-app deletion. The link-out flag defaults off. Review notes plus a demo account. |
| **Thai content accuracy**: LLM errors in tones, romanization, politeness, register. The best model scores about 85% on L2-Bench [LS]; the prototype's romanization has no tones and is inconsistent [LRN]. | High (trust) | Only native-reviewed packs carry the "verified" badge. The rule-based Thai tone calculator cross-checks. Nightly golden-set eval. User translations are labelled "AI". One-tap error reports. Gender and register variants. |
| **AI cost at 2027 prices, especially annual plans** (section 6.2) | High (margin) | 30 role-play minutes. Cost-aware routing. Cache first. The ledger feeds a pricing decision at G2. Test $69.99 annual. Realtime only in Pro. |
| **Model churn and deprecations** (a production break already happened: fb9afc4 [QA]) | Medium | Registry with fallbacks, nightly `smoke:live` and `ai:verify-models`, runbook. |
| **Native streaming audio is unproven** on `react-native-audio-api` and `expo/fetch` | Medium | Spike S-01 at G0. Fallbacks: unary MP3, or a DOM-component WebView. |
| **Codex quality drift and scope creep** | Medium | Tests written first. The orchestrator verifies independently. Scope paths enforced in review. Small tasks. No network. Fakes only. |
| **Windows tooling quirks** (paths, line endings, the Codex sandbox) | Low-Medium | `.gitattributes`, the S-06 shakedown, and Linux CI as the source of truth. WSL2 is the fallback (decision 13). |
| **Too many vendors for a solo owner and a buyer** | Medium | No Inngest or AI Gateway at MVP. Every account under the company. `transfer-checklist.md` from day one. |
| **Competitive: Google Translate adds Thai Practice; small AI Thai apps** [MKT] | Medium | Compete on the loop, couple and family, verified content and honest billing, not on raw translation. |
| **Storage eviction** (iOS Safari for non-installed web apps) | Medium | Server sync for everyone, guests included. On web, ask for persistent storage. Native uses SQLite and the file system. |

### 9.2 Open decisions for the owner, with my recommended default

| # | Decision | Recommended default |
|---|---|---|
| 1 | Platform | **Expo universal, released web-first** (section 2). Re-confirm at G0. |
| 2 | Launch languages | **Thai for English speakers** (full) plus **English for Thai speakers** (beta, cuttable). Vietnamese third. |
| 3 | Age policy | **18+ at launch.** Revisit with counsel before any school or teen product. |
| 4 | Product name | **Homeword**, subject to the trademark screen. Otherwise the next candidate that clears. |
| 5 | Company and IP | Form the company **now**, in the owner's country of residence, and assign all code, content and brand to it. Start the D-U-N-S number immediately. |
| 6 | New repo or keep the old one | A **new private repo**. Archive the old one as private. |
| 7 | Vercel plan | Upgrade to **Pro** at the start of M2 (Hobby is non-commercial). |
| 8 | Pricing | Plus at $9.99 a month and **$59.99 against $69.99 a year (test)**, 7-day trial on annual only, Founders lifetime at $149 on web, capped. |
| 9 | Role-play allowance | **30 min a month in Plus** plus top-ups (not 60), pending ledger data. |
| 10 | Paywall style | Freemium with capped AI and unlimited review. Test a hard paywall after onboarding as a PostHog experiment once there is traffic. |
| 11 | Pronunciation provider | **Azure** (th-TH and en-US now, vi-VN and zh-CN later) [STK][LS]. |
| 12 | Content review budget | About **$500-1,500** for the Thai A1 packs (about 300 items) plus the tone golden list, with a contractor agreement that assigns rights. |
| 13 | Where Codex runs | **Native Windows** (PowerShell and Git Bash), with Linux CI as the arbiter. Move to WSL2 only if S-06 shows sandbox problems. |
| 14 | AI Gateway | **Not at MVP.** Revisit if managing fallbacks and observability becomes a burden. |
| 15 | Voice data retention | **None on the server.** Scores and transcripts only. Attempts stay on the device. |
| 16 | Prototype after launch | Keep it gated until the new web app is live, then redirect its domain to the new app. |

---

## Appendix A: Existing tests ported as acceptance specs

**Player** (`test/streaming-audio.test.cjs` → `packages/audio/test/player.test.ts`):

| ID | Spec |
|---|---|
| A1 | Plays received PCM before the response ends and keeps a complete clip for replay. |
| A2 | Stop cancels the stream, and late chunks never play. |
| A3 | An interrupted response is not cached as a complete clip. |
| A4 | Speed changes reschedule the remaining samples without replaying the beginning. |
| A5 | Stop settles playback while the browser is waiting for audio permission (`resume()` pending). |
| A6 (new) | The 200 ms jitter pre-buffer holds the start until enough audio is queued or the stream ends. |
| A7 (new) | Nothing is scheduled after `dispose()`. |

**AudioController and UI** (`test/streaming-ui.test.cjs` and `test/translation-speed.test.cjs` → `packages/audio/test/controller.test.ts`, plus Playwright where noted):

| ID | Spec |
|---|---|
| U1 | Streamed speech plays before completion and replays without a new request, with auto-play both on and off (Playwright too). |
| U2 | Clearing a streamed result aborts the upstream request and stops queued audio. |
| U3 | A learning card with missing audio streams it, then saves it for replay (now by content hash). |
| U4 | Starting translation playback cancels a playing learning-card stream: one controller for the whole app. |
| U5 | Changing voice stops the old stream before starting the selected voice. |
| U6 | Stream errors keep the text, allow a retry, and never cache partial audio. |
| U7 | Translated text is shown and saved before speech finishes, with auto-play on and off. |
| U8 | Play requests speech once, then reuses the audio. |
| U9a | Pending speech can never play after Clear. |
| U9b | Pending speech can never play after Stop. |
| U9c | Pending speech can never play after a new Translate. |
| U10 | Voice changes discard late audio and use the selected voice. |
| U11 | Turning auto-play off cancels pending automatic speech. |
| U12 | Speech failures keep the translation, and Play can retry. |
| U13 | Changing voice with auto-play off doesn't request speech until Play. |
| U14 (new) | Replaying a clip never hides Stop while audio plays (regression for [FE]'s bug). |

**Server stream** (`test/tts-streaming.test.cjs` → `apps/api/test/tts.test.ts`):

| ID | Spec |
|---|---|
| S1 | The first speech chunk is streamed before generation finishes. |
| S2 | A rejected provider request returns one error, with no retry and no leaked credentials. |
| S3 | An incomplete provider stream can't emit a successful completion. |
| S4 | A client disconnect aborts the provider request. |
| S5 (new) | A cache hit returns `{url}` with **zero** provider calls. |
| S6 (new) | A completed stream is encoded and uploaded **exactly once**, and the final line carries the `url`. |
| S7 (new) | An interrupted stream uploads nothing. |
| S8 (new) | When quota is exhausted, `QUOTA_EXCEEDED` is returned **before** any provider call; oversized text gets `INPUT_TOO_LARGE`. |
| S9 (new) | A voice not in the allowlist gets 400 `UNSUPPORTED_MEDIA`, and a language not in the registry gets `UNSUPPORTED_LANGUAGE`. |

**Learning** (`test/learning.test.cjs` → `packages/core/test/*.test.ts`):

L1-L6 are the old cases, generalised from Thai-only to any language pair.

| ID | Spec |
|---|---|
| L1 | Create a card from a translation for **any** pair. This replaces the old "reject non-Thai" test. |
| L2 | Upsert deduplicates by item ID and normalised text, and can promote a card to favourite. |
| L3 | Due cards are sorted by due time, then by authored order. This fixes the reversed pack order [LRN]. |
| L4 | Adding a pack is idempotent and reports "Add missing N" (keyed on stable IDs). |
| L5 | Categories come with All first, and pack categories are available before any cards are added. |
| L6 | Filtering by category covers cards and due cards. |

L7-L12 are new FSRS cases:

| ID | Spec |
|---|---|
| L7 | A lapse lowers stability, and "mastered" can go back down. |
| L8 | The daily new-card cap is respected. |
| L9 | Relearning steps happen within the session. |
| L10 | Folding shuffled or duplicated logs gives the same result. |
| L11 | Due dates use calendar days in the user's time zone. |
| L12 | A reverse-direction save attaches target-language audio and romanization only. |

## Appendix B: AGENTS.md skeleton

```md
# AGENTS.md (read fully before any change)
Package manager: pnpm ONLY (never npm/yarn). Node 24 (see .nvmrc).
Commands:
  pnpm verify                 # lint + typecheck + unit tests for all packages (must be green before you finish)
  pnpm verify:task <ID>       # verify + the named acceptance tests in docs/tasks/<ID>.md
  pnpm --filter <pkg> test    # one package   | pnpm e2e:web   # Playwright (web export + fake API)
Conventions:
  - TypeScript strict; zod at every boundary; no `any` without a comment.
  - Business logic lives in packages/* as pure functions taking `now`; apps are thin.
  - Platform code only in apps/app/src/platform/*.web.ts|*.native.ts behind ports.
  - All UI strings via i18n keys; all colors/motion via packages/ui tokens; all feedback via `feedback`.
  - AI calls only through packages/ai ports; tests use packages/ai/fakes (never real providers, never network).
  - Never read/write .env files with values; never log secrets; never put keys in URLs.
  - Errors to clients only as stable codes (packages/core/errors.ts).
Definition of done: the task's acceptance tests pass, `pnpm verify` is green, no files outside "In scope" changed,
no new dependencies unless listed in the task, docs updated if behaviour changed.
If blocked: stop and report status "blocked" with the reason. Do not work around tests.
```

## Appendix C: Codex task spec template and result schema

**`docs/tasks/<ID>.md`**

```md
# <ID> <title>
Goal: <one sentence>
Context: <links to ADRs, research tags, prior tasks>
In scope (only these paths may change): ...
Out of scope: ...
Pre-installed deps: ... (added by orchestrator)
Acceptance (must pass): - `pnpm verify` - <test file>::<test names> ... - <behavioural checks>
Notes/fixtures: <provider request/response shapes pasted by orchestrator; "verify" items>
Owner prerequisites: none | <list>
```

**`docs/codex/task-result.schema.json`**

```json
{
  "type": "object",
  "required": ["task_id", "status", "summary", "files_changed", "tests", "commands_run"],
  "properties": {
    "task_id": {"type": "string"},
    "status": {"enum": ["done", "partial", "blocked"]},
    "summary": {"type": "string"},
    "files_changed": {"type": "array", "items": {"type": "string"}},
    "tests": {"type": "array", "items": {"type": "object", "required": ["name", "result"],
      "properties": {"name": {"type": "string"}, "result": {"enum": ["pass", "fail", "skipped"]}}}},
    "commands_run": {"type": "array", "items": {"type": "object", "required": ["cmd", "exit_code"],
      "properties": {"cmd": {"type": "string"}, "exit_code": {"type": "integer"}}}},
    "open_questions": {"type": "array", "items": {"type": "string"}},
    "owner_actions_needed": {"type": "array", "items": {"type": "string"}}
  }
}
```

## Appendix D: Secrets and configuration inventory

| Variable | Where it lives | Notes |
|---|---|---|
| `GOOGLE_AI_API_KEY` | Vercel (prod and preview, **separate Google Cloud projects**), GitHub secret (nightly dev key) | Paid tier. Quotas lowered. |
| `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | Vercel, GitHub (nightly) | Southeast Asia region. |
| `OPENAI_API_KEY`, `GROQ_API_KEY` | Vercel | Fallbacks. OpenAI project budget set. |
| `DATABASE_URL` | Vercel (set by the Neon integration per branch) | |
| `BETTER_AUTH_SECRET`, `APPLE_*`, `GOOGLE_OAUTH_*` | Vercel | |
| `REVENUECAT_WEBHOOK_AUTH`, `REVENUECAT_SECRET_KEY` | Vercel | The public SDK keys are `EXPO_PUBLIC_RC_*`. |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `CDN_BASE_URL` | Vercel, plus the owner's machine for content scripts | |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Vercel | |
| `TURNSTILE_SECRET` | Vercel | The site key is public. |
| `RESEND_API_KEY` | Vercel | |
| `SENTRY_DSN` (public), `SENTRY_AUTH_TOKEN` (EAS or CI only) | EAS secret, GitHub | |
| `POSTHOG_KEY` (public) | `EXPO_PUBLIC_POSTHOG_KEY` | |
| `AI_ENABLED`, `SPEND_SOFT_DAILY_USD`, `SPEND_HARD_DAILY_USD`, `OWNER_ALERT_EMAIL` | Vercel | Kill switch and spend guard. |
| `AI_PROVIDER_MODE` (`fake` or `real`) | Local, CI, preview | Defaults to `fake` everywhere except production. |

## Appendix E: Language readiness checklist

A language ships only when all of these pass.

1. The registry entry is complete: script, direction, tone system, romanization scheme with lint rules, politeness rules, fonts rendered and checked in a screenshot test.
2. **TTS:** a registry row supports the locale (capability matrix), and it passes a blind test by a native speaker. Both normal and slow styles are verified.
3. **STT:** word error rate on a 50-clip golden set is at or below the threshold. A language hint is supported.
4. **Pronunciation:** an Azure locale exists, or the language is labelled "beta" (transcribe-and-compare).
5. **Translation:** the golden set (200 or more items) meets the chrF and LLM-judge thresholds in both directions with English, and with Thai if relevant.
6. **Content:** at least 300 A1 items across situations, reviewed by a native speaker with provenance, audio pre-generated, and `content:lint` clean.
7. **UI:** if it is also a UI language, the i18n keys are complete and the store metadata is localised.
8. **Economics:** the ledger projection for the language's TTS and STT prices keeps typical Plus AI cost within budget.
