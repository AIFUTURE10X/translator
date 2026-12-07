# Proposal #2: Learner Delight & Super-Interactive

**Working name:** Homeword (pending checks). "The translator that turns your day into your lessons."
**Author:** Strategist #2 (lens: learner delight, interactivity, human teaching)
**Date:** 2026-09-29
**Status:** Proposal for the owner to decide on. Nothing in `C:\Projects\translator` was modified.

**Source key.** Claims taken from the research are tagged with the file they came from. All files are in `...\scratchpad\phase1\`.

| Tag | File |
|---|---|
| [audit-fe] | understand-frontend.json |
| [audit-learn] | understand-learning.json |
| [audit-be] | understand-backend.json |
| [audit-qa] | understand-quality.json |
| [market] | research-market.json |
| [science] | research-learning_science.json |
| [stack] | research-stack.json |

Model IDs and prices come from web pages fetched by the research agents. Treat all of them as **verify at build time**.

---

## 0. Summary

1. **Who it's for.** People who *live with* a language: partners and families of Thai speakers, expats, retirees and long-stay nomads. In the other direction it serves Thai speakers learning English, starting with the Thai partner in the household. Translation on its own is free everywhere. People pay for **memory, tones, speaking confidence and doing it together** [market].
2. **Platform.** Build an **Expo universal app** (iOS, Android and web from one TypeScript codebase) in a **new private monorepo**. The prototype gets locked down this week and then frozen as a reference. The deciding factors for my lens: haptics, native audio, background audio, lock-screen controls, push reminders and store presence. iOS web can't deliver these, and a Capacitor wrapper risks App Store rejection under guideline 4.2 [stack]. A 1.5-week audio spike is a hard go/no-go gate.
3. **The product is one loop:** **Catch → Keep → Practise → Use → Catch again.** You translate something real, save it in one tap, practise it in a 5-minute Daily 5 (spoken answers, tone mirror, ear duels), use it in a role-play scene, and the scene's recap feeds new phrases back into your deck.
4. **Signature experiences at MVP:**
   - **Catch**: translate, then "Learn this".
   - **Tone Mirror**: your pitch line over the native speaker's.
   - **Tone Duel**: an ear trainer.
   - **Say it**: speak-to-answer reviews.
   - **Situation Simulator**: 6 Thai role-play scenes.
   - **Household voice gifts**: your partner records phrases in their own voice.
   - **Life Map**: your town lights up as you learn.
5. **Design rule: delight runs on the device; AI is spent only where AI is needed.** Tone Mirror, Tone Duel, reviews, haptics and animation cost about $0 per use. Paid AI goes to enriching each unique phrase once (then cached), scenes (metered) and speech-to-text.
6. **Pricing:**
   - Free: forgiving. Reviews and ear training are unlimited.
   - Plus: $9.99/mo or $59.99/yr.
   - Household: $99/yr for up to 6 people.
   - Founders lifetime: $149, web only, capped.
   - Trip Pass and Tutor plans come later [market].
7. **Phase 0 (today).** The live prototype is an open proxy to paid AI on a public repo [audit-be][audit-qa]:
   - Set hard Google Cloud quota caps.
   - Make the repo private.
   - Have Codex ship an access gate, rate limits, input validation and a model migration within 2–3 days.
8. **Roadmap.** Thirteen Codex-sized milestones (M0 to M12) reach a paid launch in about **20–22 weeks**, with a web and Android beta around week 12. The landing page is M12 and can run in parallel from about week 10.

---

## 1. Positioning & target users

### 1.1 Positioning

> **"Translate anything. Keep what matters. Say it right, to the people who matter."**

In one line for stores and ads: *the translator that turns your day into your lessons.*

**What we are not:**
- Not "another Duolingo". Duolingo still has no Thai course and has angered users with its Energy system [market].
- Not "another AI tutor". Speak, Praktika and Loora are heavily funded and don't teach Thai [market].
- Not a phrasebook.

We are the only product that joins these four things into one habit:
1. Translation you already use daily.
2. Spaced-repetition memory of *your own* phrases.
3. Visible, trustworthy tone and speaking feedback.
4. A household or tutor who teaches you in their own voice.

### 1.2 Who pays, and why (ranked by motivation × willingness to pay)

| # | Segment | Their job-to-be-done | Why they pay | Must-have at launch | Evidence |
|---|---|---|---|---|---|
| 1 | **Partners & families** of Thai speakers | "Talk to my in-laws; don't embarrass my partner" | Emotional, recurring, and both people use it | Household mode, politeness forms (ครับ/ค่ะ), dinner-with-parents scene | 10K+ Thai-foreign marriages in Bangkok in 2023; most motivated segment [market] |
| 2 | **Long-stay expats & retirees** | "Handle the landlord, pharmacy and market without pointing" | High willingness to pay; like lifetime deals | Large-text mode, audio-first, slow audio, offline packs | 100K+ on retirement visas; about 115K expats in Phuket [market] |
| 3 | **Long-stayers / nomads** | "Get past survival Thai in 3 months" | Annual plans | Missions, scenes, Daily 5 | 35K+ DTV visa applicants [market] |
| 4 | **Thai speakers learning English** (the partner first, B2B hospitality later) | "Talk to my partner's family"; "serve guests" | Household plan (arrives with segment 1); local THB pricing | Thai UI, English starter deck, voice gifts in reverse | Thailand ranks 116/123 on EF EPI [market] |
| 5 | **Tourists** | "Survive 2 weeks" | Short Trip Pass (v1.x) | Translate, offline pack, conversation mode | 32.9M arrivals in 2025 [market] |
| 6 | **Tutors / teachers** (v1.x–v2) | "Give my students homework that talks back" | Seats; they bring students with them | Share decks, see progress, assign scenes | Twee has 500K+ teachers; Memrise left a gap [science][market] |

### 1.3 Against the competition

| Competitor | Their strength | Their gap (evidence) | How we beat them |
|---|---|---|---|
| Google Translate / Papago | Free, huge, camera, conversation | Practice mode has no Thai yet; no memory of your phrases [market] | Every translation can become a lesson. Tones are visible. Household mode. |
| Duolingo | Habit machine, brand | No Thai course; Energy backlash; games over usefulness [market] | Forgiving mechanics, real-life content, no penalty systems |
| Ling | Default pick for Thai | Unreliable voice recognition, crashes [market] | Tone Mirror runs on the device, and spoken grading is forgiving with a manual override |
| Speak / Praktika / Talkpal | AI voice role-play drives paid conversion | No Thai (except Talkpal); shallow and repetitive; no spaced-repetition memory; billing traps [market] | Scenes built from *your* deck, recaps that save back to it, honest trials |
| StudyThai.ai / Effortless Thai / Jam Kham | Tone colours, FSRS, script-first | Tone features are becoming standard; no translate-to-learn loop, no household [market] | Tones are part of every surface, not a separate course |
| Gemini Live / ChatGPT voice | Free, fluent | No curriculum, memory, tone visualisation, offline or progress [market] | Structure, memory and trust |

**Moat over time:**
- Native-reviewed content, pre-rendered audio and pitch references (IP a buyer can own).
- The household graph (invites pull in partners).
- The review-log dataset, which lets us tune FSRS and map tone confusion.

### 1.4 Name direction

The name must not contain "Thai" (the product is multi-language). It should feel warm rather than technical. "AI Crew Pilot" should go: it sounds like aviation software, and the prototype's branding is inconsistent [audit-fe].

| Candidate | Idea | Pros | Risks and checks |
|---|---|---|---|
| **Homeword** *(my pick)* | "The words of your home"; a pun on homework | Fits any language; warm for the household story; easy to say | Search confusion with "homework"; check existing edtech marks |
| **Pasa** | From Thai ภาษา *phaa-sǎa*, "language"; echoes *bahasa* and Sanskrit *bhāṣā* | Short; meaningful across Southeast Asia | Likely existing companies with this name; may read as Thai-only |
| **Saywise** | Say it, wisely | Speaking-first; clear promise | Somewhat generic; check .com and app-store collisions |
| **Kinword** | Words for your kin | Strongest fit for the household story | Narrower for solo expats; check marks |
| **Loopa** | The Catch→Learn loop | Playful, brandable, short | Means nothing to buyers or users at first; check marks |

**Checks before committing (owner, about 2 hours plus a lawyer for the finalist):**
- Trademark searches: USPTO, EUIPO eSearch, WIPO Global Brand Database, UK IPO and Thailand's DIP, in Nice classes 9 (software), 41 (education) and 42 (SaaS).
- App Store and Play name collisions.
- `.com` / `.app` domains and social handles.
- A native-speaker check that the name isn't rude or awkward in Thai, Vietnamese, Indonesian, Spanish or Japanese.
- Avoid "Tonal" (an existing fitness brand) and anything with "Lingo" or "Babel" (crowded).

---

## 2. Platform & stack decision

### 2.1 Decision

**Build an Expo universal app** (Expo SDK 57, React Native 0.86, Expo Router [stack]) for **iOS, Android and web** from one TypeScript codebase, in a new private pnpm + Turborepo monorepo. Backend: **Hono on Vercel** (Pro before the first charge; Hobby is non-commercial [stack]), **Neon Postgres + Drizzle**, **Better Auth** (anonymous guests who can later link an account), **RevenueCat** (App Store, Play and Stripe Web Billing), **Cloudflare R2** for audio, **Upstash** for rate limiting, **Inngest** for background jobs, and **Sentry + PostHog**. A separate **Astro** site handles the landing page and SEO.

This agrees with [stack] and **rejects** [market]'s "PWA first, then a Capacitor wrapper". Both research files are right about the *business*: web checkout, email capture and SEO all matter. Expo keeps those because it targets the web too. The PWA route caps how good the app can feel on iPhone, and that feel is exactly what this proposal is about.

### 2.2 Trade-offs for *this* owner

Owner profile: solo, Windows 11, Codex does the implementation, and the goal is to sell.

| Criterion (weight) | PWA only (Vite + React) | PWA + Capacitor wrapper | **Expo universal** | Flutter | Native Swift + Kotlin |
|---|---|---|---|---|---|
| **How good it can feel** (30%): haptics, audio, mic, background audio, push, widgets | Low on iOS. No haptics (iOS Safari has no Vibration API; verify). Limited background audio, no background sync. EU iOS has no standalone PWAs; push only after install [stack][market] | Medium. Needs native plugins for audio and mic streaming; still a webview | **High.** expo-haptics, expo-audio (background, lock screen, live mic PCM), react-native-audio-api for streamed PCM [stack] | High | Highest |
| **Store presence & sellability** (20%) | None in stores; revenue only via Stripe | In stores, but guideline 4.2 rejection risk for thin webviews [stack] | **In stores + web.** One RevenueCat SDK on all three, so revenue is verifiable [stack] | In stores | In stores, two codebases |
| **Solo + Windows buildability** (20%) | Easiest | iOS builds need a Mac, or a cloud CI that can build iOS | **EAS Build does iOS in the cloud; no Mac needed** (15 free builds per platform per month [stack]). Android emulator and web run locally | Needs a Mac or cloud build for iOS | Needs a Mac |
| **Codex-friendliness** (15%) | Good | Medium | **Best.** Official Codex Expo plugin, MCP server, skills, generated AGENTS.md [stack] | Medium (Dart, fewer agent resources) | Poor for a solo owner (two languages) |
| **Web reach / SEO / web checkout** (10%) | Best | Good | **Good.** Expo Router renders web; SEO lives in a separate Astro site anyway | Weak on web | None |
| **Time to first revenue** (5%) | Fastest | Medium | Medium. It's a rewrite, but the prototype is only about 2.5K lines [stack] | Slower | Slowest |
| **Weighted verdict** | Fast, but can't deliver the "feel" | Worst of both | **Winner** | Viable, weaker fit | Wrong for a solo owner |

**Why this matters for delight specifically.** Four of my seven signature experiences depend on native capabilities:
- Tone Mirror needs low-latency mic PCM.
- Say-it reviews need reliable recording on iOS. The prototype's hard-coded WebM already breaks on iOS [audit-fe].
- Pocket Drive (v1.x) needs background audio and lock-screen controls.
- Reminders and the phrase-of-the-day widget need reliable push and widgets.

Haptic confirmation is also most of what makes a tap feel "physical". On iOS web you can't have it.

**What we give up, and how we mitigate it:**
- **A rewrite.** Mitigation: port the good parts deliberately, namely the NDJSON streaming protocol, the stream player's scheduling logic, the tts-stream SSE parser and the test scenarios [audit-fe][audit-be].
- **react-native-web quirks with MediaRecorder** [stack]. Mitigation: a platform-split audio package (`*.web.ts` / `*.native.ts`).
- **iOS testing needs a real iPhone and an Apple Developer account** ($99/yr). This is an open decision (D13).
- **No `Intl.Segmenter` on Hermes** (my understanding; verify). On native, word segmentation comes from the server's enrichment tokens. On web, it uses `Intl.Segmenter` [science].

**Go/no-go gate (M1).** Before any product code, the audio spike must pass on a mid-range Android phone and a real iPhone:
- Streamed PCM playback.
- Live mic PCM at 30 pitch frames per second or more.
- Stop within 100 ms.

If live pitch fails, Tone Mirror ships as record-then-overlay, which is still the signature moment. If streamed playback fails on iOS, short learning clips play whole files from the cache (most learning audio is cached anyway). Only a double failure on iOS would reopen the platform decision.

### 2.3 Stack at a glance

| Layer | Choice | Why | Cost at launch |
|---|---|---|---|
| App | Expo SDK 57 + Expo Router, TypeScript strict | Three platforms, one codebase, Codex plugin [stack] | EAS free → $19/mo |
| Motion | react-native-reanimated + gesture-handler | 60 fps springs and gestures (my recommendation) | $0 |
| Audio | expo-audio (record, background, lock screen), react-native-audio-api (streamed PCM, web-audio-style scheduling), `pitch` core in TS | Streaming TTS and live pitch [stack][science] | $0 |
| Haptics | expo-haptics; web fallback `navigator.vibrate` on Android Chrome only | Feel kit | $0 |
| Local data | expo-sqlite + Drizzle (web: SQLite-wasm or an IndexedDB adapter; verify in the spike) | Offline-first review log [stack] | $0 |
| API | Hono on Vercel (Fluid compute), region `sin1` | Waiting on AI calls isn't billed; close to Southeast Asian users [stack][audit-be] | Vercel Pro $20/mo |
| DB | Neon Postgres + Drizzle | Branch per PR [stack] | $0–20/mo |
| Auth | Better Auth + Expo plugin + anonymous plugin; Apple, Google, email OTP | Guest-first onboarding with no progress lost when linking [stack] | $0 |
| Payments | RevenueCat (iOS, Android, Web Billing via Stripe) | Unified entitlements, verifiable revenue [stack][market] | $0 until $2.5K MTR, then 1% |
| Storage/CDN | Cloudflare R2 | Zero egress for audio [stack] | about $0 |
| Rate limits | Upstash Redis | [stack] | $0–10/mo |
| Jobs | Inngest | Enrichment, audio pre-render, sync compaction [stack] | $0 |
| Errors / analytics | Sentry + PostHog | [stack] | $0–26/mo |
| Site | Astro (apps/site) | Fast static SEO pages [stack] | $0 |

---

## 3. Feature set by release

### 3.1 How "any language, any native language" works

Each language in the **language registry** gets a **capability tier**. We only claim what we have verified.

| Tier | Meaning | Launch languages |
|---|---|---|
| **A: Full course** | Native-reviewed missions; pre-rendered audio; tone or pronunciation tools; scenes; UI and glosses reviewed | Thai (for English speakers); English (for Thai speakers, starter level) |
| **B: Learn what you catch** | Translate, save, review, speak-to-answer (STT), AI explanations in your native language, machine glosses marked "auto". No curated course | Any of the roughly 20 translation languages, in any direction |
| **C: Translate only** | Translation and TTS | Anything the models support but we haven't evaluated |

A language moves up a tier through the content pipeline and golden-set evaluations, not new code. The learner's **native language** sets the UI locale (en and th at launch, via i18next), the language of explanations and hints (the LLM explains in your language), and gloss selection. So a Spanish speaker learning Thai sees Spanish explanations from day one (labelled "auto"), even before Spanish UI strings ship.

### 3.2 Release plan

**MVP = launchable and chargeable.**

| Surface | MVP (paid launch) | v1.x (roughly 3–6 months after launch) | v2 (roughly 6–12 months) | Later |
|---|---|---|---|---|
| **Translate** | Text; hold-to-talk voice with a live level meter; photo from camera *or* gallery, downscaled on the device. Text arrives first, audio streams after. Result card with tone-coloured romanization, tap-a-word chips, slow and normal audio, a detected-language chip, and a swap that swaps the text too. Politeness aware (ครับ/ค่ะ from your profile). History and favourites for any pair. **Catch** ("Learn this") in one tap, with an auto-suggestion after the same phrase is translated twice | **Conversation Mode** (split screen, face to face) with a *recap → Catch*. **Camera labels** ("What is this?" becomes tappable object labels). Menu mode ("practise ordering this" launches a scene) | Live sign overlay; realtime interpreter as a premium option | AR street reading |
| **Learn** | Language-neutral engine; FSRS per skill (ts-fsrs) with automatic grading; **Daily 5**; exercise ladder (Listen-pick, Read-pick, Build-tiles, Type, **Say it**, Tone-pick); **8 Thai A1 missions** rebuilt from the 121 phrases (about 200 native-reviewed items); English starter deck for Thai speakers (about 80 items); "Why?" explain button (cached per item); Life Map; offline missions | **Graded Story Studio** (karaoke-highlighted, tap a word to Catch it); **Pocket Drive** (hands-free audio lessons, lock screen, car Bluetooth); **Mistake Notebook** and weak-spot drills; **Script Academy (Thai)** with consonant classes and a tone calculator; Vietnamese at Tier A; full English track for Thai speakers | Adaptive placement (Elo, then IRT); Japanese and Korean with kana and hangul in Script Academy; A2 missions | Marketplace courses; Isan/Lao pack |
| **Speak** | **Say it** (speak-to-answer, forgiving grading); **Tone Mirror v1** (record, then overlay your pitch on the native reference, with per-syllable verdicts; runs on the device); **Tone Duel** ear trainer; **Situation Simulator**: 6 turn-based Thai scenes with goal chips, hints, rescue and recap | **Live Tone Mirror** (your line draws as you speak); **Shadowing Studio** (+ Azure pronunciation scoring for th-TH if the M1 evidence supports it) | **Premium realtime** scenes (Gemini Live / gpt-realtime-mini) sold by the minute [stack] | Video-call character |
| **Together / Teach** | **Household** (invite by link; free for 2 people): shared deck, **voice gifts** (record your own voice onto any card), **phrase of the day**, **Say it back** voice replies, opt-in shared rhythm. **Share a deck** by link | **Tutor Lite**: a tutor creates decks, shares a code, and sees the progress of students who opt in. Friend voice challenges | **Teacher Studio**: classes, assignments, dashboards with tone confusion and per-word mastery [science]. **AI Lesson Builder** (CEFR-levelled). **Live Party Quiz** | Creator marketplace with a 15–25% share and strict QA [science] |
| **Engagement** | Weekly **Rhythm** goal (for example 5 of 7 days); optional daily streak with *earned* freezes; milestones tied to skill; Life Map lamps; local reminders driven by the due forecast (at most 1 a day) | Home-screen widget (phrase of the day with audio); weekly recap card; shareable Tone Mirror clip | Opt-in effort-based leagues; co-op quests | |
| **Offline** | Downloaded missions: reviews, Tone Duel and Tone Mirror work fully offline; history and cards readable offline; a sync queue | Pocket Drive episodes offline; Trip packs | | |
| **Account / billing** | Guest first, then link Apple, Google or email; in-app account deletion; Plus + Household + annual trial; trial reminders | Trip Pass; voice-minute top-ups | Tutor and school seats | |

**Deliberately *not* in the MVP:**
- Realtime voice (a cost risk [stack]).
- Teacher Studio (an under-18 terms risk; see §9).
- Azure scoring (until evidence).
- More than one Tier A course direction beyond Thai↔English.
- Leagues.

### 3.3 "Teach other languages": both meanings

1. **The app teaches any language.** The registry, content pipeline and capability tiers (§3.1, §5.11) make each new language mostly a content job. Vietnamese is the first expansion: both research files list it, and it is tonal, so it reuses Tone Studio [market][science].
2. **Humans teach through the app.** This goes in stages, each built on the same data model (membership plus role):
   - **Household** (MVP): partner and family teach each other in their own voices. This is the strongest emotional hook in the market research [market].
   - **Tutor Lite** (v1.x): share codes and opt-in progress.
   - **Teacher Studio** (v2): classes, assignments, dashboards, AI Lesson Builder, Party Quiz [science].
   - **Marketplace** (later), with native-verified badges, because Memrise closed its community courses over uneven quality [science].

---

## 4. What "super interactive" concretely means

### 4.1 The Feel Contract (rules Codex must follow; enforced in review)

1. **Respond within 100 ms.** Every tap gets visual feedback at once, plus a haptic where it's meaningful. Network work shows **inline stage text** ("Listening… Transcribing… Translating…"), never a full-screen spinner. The prototype's modal overlay goes [audit-fe].
2. **Text first, sound second, never blocked.** Translation text appears as soon as it exists and audio streams in behind it. The prototype fixed this for text only; voice and photo still wait on TTS [audit-fe][audit-be].
3. **Audio can always be interrupted.** Any new audio stops the old one within 100 ms. One `AudioController` state machine (idle → loading → streaming → playing → error) replaces the prototype's five overlapping handles [audit-fe].
4. **Sound effects never play over target-language audio.** Earcons duck or wait, and they never use pitch glides (see §4.7).
5. **Celebrate effort, not taps.** Rewards come only from verified recall, speaking and completed goals [science].
6. **Mistakes are soft.** No red crosses on the first miss. "Almost" and "right words, check the tone" are their own states, each with a one-tap fix.
7. **Speech recognition never blocks progress.** Every spoken answer has an "I said it" override, which is logged and weighted lower. This guards against Ling-style voice failures [market].
8. **Reduced motion, haptics off, sounds off and large text** are first-class settings, set in onboarding and respected everywhere.
9. **Offline is a state, not an error.** Offline banners are calm, and downloaded content works in full.
10. **Performance budgets:** 60 fps animations; cold start under 2.5 s on a mid-range Android; p50 text translation under 1.2 s from `sin1`.

### 4.2 The core loop

```
          ┌──────────────── CATCH ────────────────┐
          │ translate text / voice / photo / scene│
          │ → one tap "Learn this" (or auto-offer)│
          └──────────────────┬────────────────────┘
                             ▼
   ┌──── USE ────┐     ┌──── KEEP ────┐
   │ Situation   │     │ enriched card│  words, tone-marked romanization,
   │ Simulator   │     │ + 2-speed    │  politeness forms, example,
   │ scene with  │     │ audio, pitch │  situation tag, "caught at the
   │ YOUR deck   │     │ reference    │  market, Tue 14:20"
   └──────▲──────┘     └──────┬───────┘
          │                   ▼
          │           ┌── PRACTISE ──┐
          └───────────│ Daily 5:     │  FSRS-due items, exercise ladder,
      recap → Catch   │ Say it, Tone │  Tone Mirror / Duel, one speaking
                      │ Mirror, Duel │  moment. Life Map lamps brighten
                      └──────────────┘
```

Each step feeds the next. Translation is the daily reason to open the app, and practice is what makes it worth paying for. That is how a free utility habit becomes a paid learning habit [market][science].

### 4.3 Signature moments (MVP unless marked)

Each moment is described by what triggers it, what the user does, the feedback (**V** visual, **H** haptic, **S** sound), why it helps learning, its cost, and build notes.

**1. Catch.** Translate, then "Learn this".
- **Trigger:** any translation result. The app also offers automatically when the same phrase has been translated twice [science].
- **Interaction:** tap "Learn this", or swipe the result card up.
- **Feedback:**
  - V: the card shrinks into a chip and flies along an arc to the Learn tab, and the badge ticks +1. A toast reads "Caught · comes back tomorrow".
  - H: `impact(Light)` on lift-off, `notification(Success)` on landing.
  - S: a soft "pop" earcon.
- **Learning value:** phrases met in real life are the most motivating and memorable [science].
- **Cost:** enrichment and two audio clips per *unique* phrase, about $0.002–0.007, cached across all users.
- **Build notes:** enrichment runs as a background job, and the card shows a shimmer until it's enriched. Dedup merges instead of multiplying. Audio and romanization are taken **only from the target-language side**, which fixes the prototype's wrong-language audio bug [audit-learn].

**2. Tone Mirror.**
- **Interaction:** hold the mic and say the phrase. Release, and within 400 ms your pitch line (semitones relative to your own range) is drawn over the native speaker's "ghost" line, syllable by syllable, in tone colours.
- **Feedback:**
  - V: each syllable gets ✓, "close", or a hint such as "try falling ⌒".
  - H: a cascade of `selection` ticks, one per matched syllable. That "tick-tick-tick" is the addictive part.
  - Replay buttons: *Native / You / Both* (layered, with the native voice 20% quieter).
- **Learning value:** overlaying the learner's own pitch beats static feedback [science].
- **Cost:** $0. Pitch detection (YIN or McLeod) runs on the device, and the reference contour is computed once when the audio is pre-rendered.
- **v1.x:** a live line drawn while you speak, if the M1 spike passes.
- **Guardrails:** hide the verdict when pitch confidence is low ("A bit noisy, try once more"), and use a noise gate.

**3. Tone Duel** (ear trainer).
- **Interaction:** 30-second rounds of "Which tone?", with five buttons, each showing a contour glyph and colour. There are also "same or different?" rounds.
- **Content:** minimal pairs from *your* deck first (for example ใกล้/ไกล, the ไม่/ไหม/ไหม้ set the prototype's romanization merges [audit-learn]), then curated sets. Several voices [science].
- **Difficulty:** adapts to about 80% accuracy.
- **Feedback:**
  - A combo meter.
  - On a miss, both tones replay side by side.
  - H: `selection` on a correct answer, a gentle `notification(Warning)` on a miss.
- **Learning value:** you have to hear a tone before you can say it [science].
- **Cost:** $0 (cached audio).

**4. Say it** (speak-to-answer reviews).
- **Interaction:** any production card can be answered by voice. Hold the mic, or use hands-free mode with voice-activity auto-stop in v1.x [science].
- **Outcome states:**
  - ✓ **Nailed it**
  - ◐ **Right words, check tone**, which opens a mini Tone Mirror
  - ◔ **Almost**, which shows a diff and a replay
  - ↺ **Try again**
  - **I said it**, a manual override
- **Grading:** automatic, fed into FSRS as Again, Hard, Good or Easy using correctness, latency and whether a hint was used [science].
- **Cost:** a 3-second clip costs about $0.0003 at roughly $0.005/min for STT [stack].

**5. Situation Simulator** (6 Thai scenes at MVP): the taxi meter, street food with no chilli, bargaining at the market, the pharmacy, the condo landlord, and dinner with your partner's parents.
- **Before the scene:** a card showing the goals, for example "get the price under 200 ฿" or "ask for less sweet".
- **During the scene:**
  - An illustrated character.
  - Goal chips that tick off live (H: `notification(Success)`).
  - A **hint** button that suggests the phrase from your deck.
  - A **rescue** button: say it in your own language and hear how to say it.
  - A slow-down control and a text-input fallback.
- **The character's corrections are prompts** that get you to fix the error yourself, rather than silently rephrasing it [science].
- **After the scene:** a recap with 3 fixes, "your best line" replay, and **"Catch these 5"**.
- **Cost:** turn-based, at about $0.011/min now and $0.017/min from 2027 [stack].

**6. Voice gifts** (Household).
- **The partner:** records their own voice onto any card ("Mum's voice") after a consent screen, or sends a **phrase of the day**.
- **The learner:** hears that voice in reviews, and can answer with **Say it back**, a voice reply.
- **The partner sees:** "Tom said it!" They can react with ❤️ or record a correction.
- **Learning value:** there is no more motivating reason to practise, and it doubles users per household [market].
- **Cost:** R2 storage only.
- **No voice cloning, ever** (§9).

**7. Life Map** (progress with a sense of place).
- **What it is:** a stylised town with one district per situation: Home, Market, Taxi, Clinic, In-laws, Temple, Condo, Street food. District lamps glow with FSRS mastery. When cards fall below target retrievability, their lamps **flicker**, and tapping one starts a 2-minute "rescue" session.
- **Additions:** Camera Quests (v1.x) add pins where you caught words.
- **Why it works:** lamps dim but never "die"; nothing is lost. Progress you can see is key to motivation [science].
- **Cost:** $0. It's an SVG driven by local state.

**8. Daily 5.**
- **Interaction:** one big button builds a 3–7 minute session: due reviews, 3 new items from the current mission, 1 Tone Duel round, and 1 speaking moment. It targets about 80–85% expected success, and you can set the length to 2, 5 or 10 minutes [science].
- **Ending:** a summary with "12 phrases stronger · tone accuracy 78% → 83%", and lamps brightening on the Life Map.
- **Cost:** about $0, apart from STT.

**Later signature moments:**
- **v1.x:** Conversation Mode recap, Camera Quests, Pocket Drive, Graded Stories, and the Script Academy tone calculator (an animated "class + syllable + mark → tone" walkthrough on any word you caught [science]).
- **v2:** Party Quiz.

### 4.4 Micro-interaction catalogue

| Event | Visual | Haptic (expo-haptics) | Sound |
|---|---|---|---|
| Tap any button | Scale to 0.97, spring back (120 ms) | none (avoid haptic fatigue) | none |
| Mic press / release | Mic grows, live level ring; release collapses into a waveform thumbnail | `impact(Medium)` / `impact(Light)` | none (keeps the recording clean) |
| Translation arrives | Text fades up word by word (40 ms stagger, capped at 400 ms) | none | none |
| Tap a word chip | Chip lifts; bottom sheet with gloss, tone glyph and audio | `selection` | plays the word |
| Catch | Arc flight to the tab, badge +1 | `impact(Light)` → `notification(Success)` | soft "pop" |
| Correct answer | Card tilts and slides off right; lamp flash | `notification(Success)` | "tock" (percussive, single pitch) |
| Almost / tone issue | Amber underline on the syllable; card stays | `notification(Warning)` | none |
| Wrong | Card shakes gently (6 px, 2 cycles); answer revealed with audio | `impact(Soft)` | none (the target audio plays instead) |
| Tone Mirror syllable match | Syllable fills with its tone colour | `selection` per syllable (cascade) | none |
| Goal ticked in a scene | Chip fills, confetti *burst of 6* (not a shower) | `notification(Success)` | "tock" after the character's line ends |
| Session complete | Summary counts up; Life Map lamps animate on | `notification(Success)` | 3-note *same-pitch* chime |
| Swipe to dismiss / undo | Snackbar with Undo (5 s), replacing the prototype's instant Remove with no undo [audit-learn] | `selection` | none |
| Offline | Calm banner slides in; offline-ready decks show a badge | none | none |

### 4.5 Motion system

- **Tokens:** `instant` 80 ms, `quick` 160 ms, `base` 240 ms, `slow` 360 ms. Springs: `snappy` (damping 20, stiffness 300) for UI, `gentle` (damping 15, stiffness 120) for celebrations.
- **Rules:**
  - Motion explains where things come from and go (Catch flies to Learn).
  - No motion ever delays input.
  - Celebrations stay under 900 ms and can be skipped by tapping.
- **Reduced motion** (OS setting or in-app): flights become cross-fades, shakes become colour pulses, the Life Map glow becomes static fills.

### 4.6 Haptics vocabulary

There are five meanings, used consistently, and there's a global toggle:

| Haptic | Meaning |
|---|---|
| `selection` | "I noticed" |
| `impact(Light/Medium)` | "physical action" |
| `notification(Success)` | "achievement" |
| `notification(Warning)` | "look again" |
| `impact(Soft)` | "wrong, gently" |

**Budget:** at most 1 haptic per 150 ms, except the Tone Mirror cascade. **Web:** Android Chrome gets `navigator.vibrate` equivalents; iOS web gets visuals only.

### 4.7 Sound design (built for tonal languages)

- **The problem:** in a tone-learning app, melodic earcons (a rising "ding-ding" for correct) teach the wrong thing, because they prime pitch contours.
- **Palette:** 5 short **percussive, single-pitch** sounds (woodblock "tock", soft pop, paper swish, low thud, a same-pitch triple chime). They differ by *timbre and rhythm, never contour*.
- **Priority:** target-language audio always wins. Earcons wait for it to finish or are dropped.
- **Settings:** mute by default when the device is on silent, and a "sounds" toggle.
- **Voice:** learning audio offers *normal* and *slow* versions made with a pace prompt at render time, **not** by playbackRate. That avoids the prototype's pitch-shift at 0.5x, which learners notice most [audit-fe][science].

### 4.8 Onboarding: first win in 90 seconds or less

Most trial cancellations happen on day 0, so the first session decides conversion [market]. Praktika's 10–20 minute onboarding is a documented complaint [market].

1. **"What language is around you?"** Pick Thai; your own language is detected from the device locale and can be edited. (5 s)
2. **"Who are you learning for?"** Chips: *my partner and family · living here · a trip · work*. This sets which missions and scenes you see and which household prompts appear. (5 s)
3. **"How do you end polite sentences?"** Two big cards, **ครับ khráp** and **ค่ะ khâ**, each with audio. This sets your form in every card and scene, and fixes the prototype's "ครับ/ค่ะ" slash strings [audit-learn][science]. (10 s)
4. **First win: say hello.** Hear สวัสดีครับ/ค่ะ in your form, hold the mic, say it, and see **Tone Mirror** draw your line. Whatever the score, the app celebrates and gives exactly one tip ("Great start. Keep *dii* level and mid"). (30 s)
5. **First Catch.** "What do you actually need to say this week?" Suggestions depend on your persona (for example "Not spicy, please", "Where's the pharmacy?"). Translate one, and it flies into your deck. (20 s)
6. **Set your rhythm.** "5 minutes, 5 days a week?" Notification permission is asked *here*, with the reason shown, not at launch. (10 s)
7. **Save progress (optional).** Sign in with Apple, Google or email to "keep your phrases safe". You can skip and stay a guest; linking later keeps everything [stack].
8. **Soft paywall:** an annual trial with a reminder 48 h before the charge. It can be dismissed, and you land on the Daily 5 home screen.

Accessibility options (large text, reduced motion, haptics, sounds) are offered as *one* "Comfort" card in step 6. Many retirees need them from the start [market].

### 4.9 Forgiving gamification

- **Rhythm over streaks.** The primary habit metric is *days per week* (the default goal is 5 of 7). A daily streak is optional. Its freezes are **earned** by completing a Daily 5 on a rhythm day and bought only as a fallback, and a missed day can be repaired once [science].
- **No hearts, no energy, no blocking.** Duolingo's Energy system caused a large backlash [market].
- **Effort-verified milestones** tied to real skill, for example "Ordered food with 4 of 5 tones right" or "First scene without rescue". No XP for tapping [science].
- **Social through the household first:** shared rhythm, voice gifts, a co-op weekly goal ("together: 300 reviews"). Leagues are opt-in only, in v2, and grouped by effort [science].
- **Notifications:** at most 1 a day, templates rotate with penalties for repeats [science], they are timed from the FSRS due forecast, and there is never guilt copy ("Your lamps at the Market are flickering. 2 minutes to rescue them?" rather than "You're letting your streak die").

### 4.10 Accessibility is part of delight

- **Tone colour always comes with a contour glyph** (for example — mid, ⌄ low, ⌒ falling, ⌃ high, ∨ rising for Thai), so colour-blind users can read it.
- **Large-text mode** (retirees).
- **Looped Thai font** (Noto Sans Thai Looped) for learning text, because loopless fonts are harder for learners. Latin and Thai fonts are set per script via the registry.
- All controls are labelled, results use aria-live or accessibility announcements, targets are at least 44 pt, zoom is allowed, and contrast is 4.5:1 or better. The prototype fails several of these today [audit-fe][audit-qa].
- **Everything has a non-voice path** (a tile or typed answer) for users who can't speak aloud in that moment.

---

## 5. Architecture sketch

### 5.1 Repo layout (new private repo, for example `C:\Projects\homeword`)

```
apps/
  app/        Expo SDK 57 + Expo Router (iOS, Android, web)
  api/        Hono on Vercel (region sin1)
  site/       Astro landing + programmatic SEO (M12)
  admin/      (tiny) content review + cost dashboard (can be an Expo web route behind an admin role)
packages/
  core/       zod schemas, FSRS wrapper, exercise engine, session composer, answer matcher
  tone/       pitch detection (YIN/McLeod), semitone normalisation, DTW contour compare, Thai tone calculator
  audio/      AudioController state machine; player.web.ts (port of streaming-audio.js) / player.native.ts
  ai/         provider ports + adapters + model registry client + cost ledger
  db/         Drizzle schema + migrations (Neon) + client SQLite schema
  content/    content pipeline CLI (generate → lint → review → render → publish)
  feel/       design tokens, motion, haptics map, earcons, FeelEvent API
  i18n/       i18next resources (en, th), pseudo-locale
  languages/  language registry (profiles, tiers, tone systems, romanization schemes)
AGENTS.md     exact pnpm commands, conventions, Feel Contract, "definition of done"
tasks/        one spec file per Codex task (see §8.0)
```

### 5.2 Language-neutral data model

This builds on [audit-learn] and [science]; every field is language-agnostic.

```ts
LanguageProfile { code /*BCP-47*/, englishName, nativeName, script, dir: 'ltr'|'rtl',
  fonts: { ui, learning }, segmentation: 'space'|'intl'|'server',
  tones: { system: 'none'|'th5'|'zh4n'|'vi6'|'yue6', tones: [{ id, label, color, glyph, refShape }] },
  romanization: { default: SchemeId, schemes: SchemeId[] },
  politeness: { axis: 'speakerForm'|'register'|'honorific', forms: [{ id, label, example }] },
  capabilities: { translate, tts: VoiceRef[], stt, pronunciationLocale?, scenes, courses },
  tier: 'A'|'B'|'C' }

Concept   { id, glossEn, category, cefr, notes }                       // language-neutral curriculum spine
Item      { id /*stable, never text-derived*/, conceptId?, lang, text,
            variants: [{ form, text }],                                  // ครับ/ค่ะ, tú/usted, です/だ
            romanization: [{ scheme, text }],
            syllables: [{ text, rom, tone?, startMs?, endMs? }],
            tokens: [{ text, lemma?, gloss? }],
            audio: [{ voice, speed: 'normal'|'slow', assetHash }],
            pitchRef: [{ assetHash, contour: Int16Array /*cents*/, hopMs }],
            notes: { usage?, culture? },
            origin: 'system'|'user'|'teacher'|'gift', ownerId?,
            review: 'machine'|'checked'|'native_verified', version }
Gloss     { itemId, lang, text, review }
Deck      { id, ownerType: 'system'|'user'|'household'|'class', ownerId, targetLang,
            title: I18nMap, itemIds: string[] /*ordered*/, version, visibility, shareCode? }
Mission   { id, lang, cefr, canDo: I18nMap, deckId, sceneIds, drill }
Scene     { id, lang, cefr, missionId, character: { name, persona, voice }, goals: Goal[],
            targetItemIds, promptTemplateId, maxTurns, version }

UserItem  { userId, itemId, deckIds, caughtFrom: { kind: 'translate'|'camera'|'scene'|'conversation'|'pack'|'gift',
            situation?, at }, favorite, form, giftAssetHash? }
SkillState{ userId, itemId, skill: 'recognize'|'recall'|'listen'|'speak'|'tone', fsrs: FsrsCard }  // derived
ReviewLog { id, userId, deviceId, clientSeq, itemId, skill, exercise, grade: 1|2|3|4, auto: boolean,
            correct, latencyMs, hintUsed, override: boolean, attemptId?, at }                        // append-only = truth
Attempt   { id, userId, itemId?, kind: 'say'|'tone'|'shadow'|'scene_turn', transcript?,
            scores: { match, toneBySyllable?: number[], azure?: {...} }, contour?, rawAudioHash? /*null by default*/ }
SceneRun  { id, userId, sceneId, turns, goalsMet, fixes, caughtItemIds, seconds, costMicros }
LearnerProfile { userId, nativeLang, uiLang, persona,
            targets: [{ lang, cefr, newPerDay, retention, romanization, showScript, form }],
            rhythm: { daysPerWeek, minutes }, comfort: { largeText, reduceMotion, haptics, sounds } }
Group     { id, kind: 'household'|'class', name, plan? }   Membership { groupId, userId, role }
Gift      { id, fromUserId, groupId, itemId, assetHash?, message?, heardAt? }
Entitlement { userId, plan, source: 'revenuecat', expiresAt, limits }
AiCall    { id, userId?, capability, provider, model, units, costMicros, cacheHit, latencyMs, status, requestId, at }
AudioAsset{ hash, url, format, durationMs, bytes }        TranslationMemo { keyHash, result, modelVersion, expiresAt }
```

**Key decisions:**
- **The review log is the source of truth.** FSRS state is derived by replaying the log, deterministically, as a pure function that takes `now`. This keeps the prototype's good pure-function style [audit-learn]. Offline devices append with `clientSeq`, sync is idempotent, and the server recomputes state, so there are no merge conflicts.
- **Content and progress are kept separate.** A typo fix bumps `Item.version` without touching anyone's progress. This fixes the prototype's text-equality coupling [audit-learn].
- **Migration.** A one-shot importer maps the prototype's `thai_learning_cards_v1` to new item IDs by Thai text [audit-learn]. The owner's own progress survives.

### 5.3 Exercise, session and tone engines (`packages/core`, `packages/tone`)

- **Exercise ladder** per skill state: New → Listen-pick / Read-pick → Build (tiles from tokens) → Type or **Say it** (production) → Use in a scene. Production decays fastest, so production cards get priority once recognition is stable [science]. Distractors come from the same category and, for tonal languages, include **tone-minimal distractors**.
- **Session composer (Daily 5):** a time budget becomes a slot plan (due, new, tone, speak), aiming for 80–85% predicted success [science]. New cards per day are capped, and in-session relearning handles lapses, fixing the prototype's lapse bug and the "121 cards due at once" problem [audit-learn].
- **Answer matcher:**
  - Normalises per language (Thai: strip spaces and zero-width characters, normalise the order of vowel and tone marks, tolerate the politeness particle).
  - Fuzzy-matches the STT transcript against the target and its variants.
  - Returns `correct | tone_issue | almost | wrong`.
  - `tone_issue` fires when the transcript matches but the syllable contours from Tone Mirror disagree.
- **Tone engine:**
  - Pitch extraction (YIN or McLeod, about 16 kHz frames, hop of about 10 ms).
  - Speaker-relative semitone normalisation, so men, women and children compare fairly [science].
  - DTW alignment against the reference.
  - Per-syllable shape features (start, end, slope, curvature), checked against the tone templates in the registry.
  - The **Thai tone calculator** (consonant class + live or dead syllable + vowel length + tone mark) is a rule engine. It powers Script Academy *and* cross-checks LLM tone labels in the content QA pipeline [science].

### 5.4 AI provider abstraction and model registry

```ts
interface Translator        { translate(i: TranslateIn): Promise<TranslateOut> }            // JSON-schema output
interface Enricher          { enrich(i: EnrichIn): Promise<EnrichedItem> }                    // tokens, syllables, romanization, variants, example, notes
interface SpeechSynth       { stream(i: TtsIn): AsyncIterable<PcmChunk>; render(i: TtsIn): Promise<AudioFile> }
interface Transcriber       { transcribe(i: SttIn /*with language hint*/): Promise<SttOut> }
interface VisionReader      { read(i: ImageIn, mode: 'ocr'|'describe'|'labels'): Promise<VisionOut> }
interface SceneTutor        { turn(i: SceneTurnIn): Promise<SceneTurnOut> }                  // reply, goalUpdates, correctionPrompt, hint
interface PronunciationScorer { score(i: PaIn): Promise<PaOut> }                             // v1.x
interface ContentJudge      { review(i: JudgeIn): Promise<JudgeOut> }                         // QA, DIFFERENT vendor than generator
```

- All ports use zod input and output schemas, JSON response modes, and **never pass raw model text through** [audit-be].
- Middleware: timeout, one jittered retry on 429/503 for unary calls, a circuit breaker, a fallback chain, and a **cost ledger row for every call**.
- Adapters are built on AI SDK 7 where it supports the call. Gemini ephemeral tokens and Azure scoring use their REST APIs directly [stack].

**Model registry** (a Postgres table plus a PostHog flag override, keyed by `capability × language × tier`). Starting defaults come from [stack]. **Every ID must be verified against live docs in M1.**

| Capability | Default | Fallback | Notes |
|---|---|---|---|
| translate | Gemini 3.1 Flash-Lite, minimal thinking | gpt-6-luna / gpt-5.4-nano | Thinking must be off or minimal; it currently inflates cost [audit-be] |
| enrich | Gemini 3.8 Flash, low thinking | gpt-5.4-mini | Once per unique text, cached |
| tts | gemini-3.8-flash-tts (the Lite TTS model has **no Thai**) | Azure Neural th-TH (Premwadee, Niwat) | One model for both stream and unary, fixing the mixed-model issue [audit-be][stack] |
| stt | Gemini 3.5 Transcribe | Groq whisper-large-v3-turbo / gpt-4o-mini-transcribe | Always pass a language hint [audit-be] |
| vision | Gemini Flash-Lite multimodal (OCR + translate in **one** call) | Flash | Client downscale to 1600 px [audit-fe] |
| scene tutor | Gemini 3.8 Flash or Flash-Lite with cached scene context | gpt-5.4-mini | Target language pinned; drift detection [science] |
| content judge | Claude Haiku 4.5 or an OpenAI mini (a different vendor from the generator) | | Reduces correlated errors (my recommendation) |
| pronunciation (v1.x) | Azure Pronunciation Assessment th-TH | Transcribe-and-compare, labelled "beta" | Prosody scoring is en-US only, so tones come from our own engine [science][stack] |
| realtime (v2) | Gemini Live / gpt-realtime-2.1-mini | | Pro or credits only, ephemeral tokens [stack] |

Switching a model is a **registry row change backed by eval results**, not a code change [stack].

### 5.5 Audio pipeline and caching

1. **Content-addressed keys:** `sha256(provider | model | voice | locale | style/speed | normalizedText)` → R2 → CDN [stack].
2. **Curated content is pre-rendered** by a batch job (50% cheaper [stack]) at `normal` and `slow` speeds, transcoded to AAC or m4a for universal playback. The **pitch reference contour is extracted at the same time**, so Tone Mirror is free and works offline.
3. **Dynamic text** (translations, caught phrases) streams over the existing NDJSON PCM protocol [audit-fe]. The server tees the stream, uploads on completion and never caches partial audio (keeping the prototype's rule [audit-fe]). The next request for the same key is a CDN hit.
4. **Client cache:** expo-file-system on native and Cache Storage on web, with an LRU cap and "downloaded for offline" pinning per mission. **Never base64 in localStorage** [audit-fe][audit-learn].
5. **Player:** a 200–300 ms jitter buffer, and one AudioController state machine with all its tests ported from `test/streaming-audio.test.cjs` [audit-fe][audit-qa].

### 5.6 Auth and sync

- **Better Auth.** Guests start anonymous with a device session. Apple, Google or email OTP linking keeps all progress (`onLinkAccount`) [stack]. Sign in with Apple is required once Google login is offered (guideline 4.8), and account deletion must be in the app (5.1.1(v)) [stack].
- **Offline-first.** Local SQLite mirrors the user's tables. `POST /sync` pushes batches of review-log entries, gifts and user items (idempotent by `deviceId + clientSeq`), then pulls changes since a cursor. Content packs are immutable, versioned JSON plus an audio manifest [stack].

### 5.7 Payments and entitlements

- **RevenueCat** handles StoreKit, Play Billing and Web Billing (Stripe). Webhooks update `Entitlement`, and the quota middleware reads it [stack].
- **Storefront flags:** the US iOS link-out to web checkout sits behind a per-storefront flag, because the Supreme Court is reviewing it from Oct 2026 [stack]. The EU and Google external-offer programmes stay off until the fee tables are compared [stack].
- **Household plan:** the owner's entitlement is shared with group members via `Membership`. The server resolves "effective entitlement" as the best of the user's own and their groups'.

### 5.8 Cost and abuse controls

Every AI route runs through one pipeline, in this order [audit-be][stack]:

1. Session (guest or user)
2. Bot check (Turnstile for web guests; consider App Attest / Play Integrity for native, to verify)
3. Rate limit per user, device and IP (Upstash)
4. Plan quota (from the ledger)
5. zod caps: text up to 2K characters, TTS up to 500 characters per call, audio up to 60 s, an image MIME allowlist, a voice allowlist, language as an enum from the registry
6. Handler
7. Error mapper (stable codes, friendly copy, a requestId; **no provider text**)

On top of that:
- A **daily spend circuit breaker** per provider, fed by `AiCall`.
- Provider-side quota caps as a backstop.
- Scene minutes metered per plan.

**Cost per feature (it shapes the design):**

| Feature | Runs where | Marginal cost per use | Source |
|---|---|---|---|
| Daily 5 review, Tone Duel, Tone Mirror, Life Map | Device | about $0 | design |
| Catch (enrich + 2 clips), per *unique* phrase | Server, cached globally | about $0.002–0.007 | [stack] prices |
| Text translation | Server (+ memo cache) | about $0.0003 | [stack] |
| Say-it STT (3 s) | Server | about $0.0003 | [stack] |
| Photo (OCR + translate) | Server | about $0.001 | [stack] |
| "Why?" explanation | Server, cached per item | about $0.001 once | estimate |
| Scene minute (turn-based) | Server | about $0.011 now, $0.017 in 2027 | [stack] |
| Azure pronunciation attempt (v1.x) | Server | about $0.0015 | [stack] |

### 5.9 Analytics and observability

- **PostHog events** (the taxonomy is fixed in M2 and documented in `docs/analytics.md`):
  - Activation: `first_catch`, `first_daily5_complete`, `first_tone_mirror`.
  - Habit: `rhythm_day_met`, `freeze_used`.
  - Learning: `review_logged` (with skill and exercise), `tone_accuracy`, `scene_goal_met`.
  - Social: `gift_sent`, `gift_heard`, `household_joined`.
  - Money: `paywall_view`, `trial_start`, `purchase`, `cancel`.
  - Reliability: `stt_override`, `audio_error`.
- **Learning-outcome dashboards:** predicted retention (FSRS), tone accuracy trend per tone, speaking minutes, phrases caught from real life per week [science].
- **Sentry** for app and API, with PII scrubbing. Structured logs with a requestId and timings per stage.
- **Cost dashboard:** AI cost per active user and per payer at list *and* 2027 prices, and cache hit rates [market][stack].
- **Nightly live smoke test** against the real providers. A model sunset has already broken production once (fb9afc4) [audit-qa].

### 5.10 Testing and CI

| Layer | Tooling | What it guards |
|---|---|---|
| Pure domain | Vitest (+ property tests) | FSRS replay determinism, lapse handling, session composer mix, answer matcher, tone calculator (300+ golden syllables), DTW verdicts |
| API | Vitest + MSW-recorded provider fixtures | Pipeline rejections, error codes, **no provider text leaks**, cost ledger rows, fallback on 503. Ports the prototype's streaming cases: split chunks, 429 without leaking the key, disconnect [audit-be][audit-qa] |
| Audio | Vitest + the ported fake AudioContext | Play-before-complete, stop, abort, no caching of partial audio [audit-qa] |
| Feel | Unit tests: every `FeelEvent` has haptic, sound and motion mappings; the reduced-motion variant exists; earcons never overlap target audio (scheduler test) | The Feel Contract |
| UI e2e | Playwright (web, Chromium + WebKit, with axe); Maestro (Android locally or in EAS; iOS via EAS Workflows) | Onboarding, Catch, Daily 5, Say it (fake mic), scene (mocked), purchase (sandbox) |
| AI quality | Eval harness with golden sets per language and capability (translation chrF + LLM judge + native spot checks; STT CER; enrichment tone-label agreement with the calculator) | Model or prompt changes need eval results above thresholds [science][stack] |
| Content | Content lint: every item has romanization, audio, pitch reference and glosses; no "/" sent to TTS; no personal names; tone marks present for tonal languages | [audit-learn] |
| CI | GitHub Actions: lint, typecheck, unit, API, web e2e, evals (nightly), build; a Neon branch per PR; production promotion only when checks are green; protected `main` | [audit-qa] |

### 5.11 Content pipeline

1. **Concept list.** Start from the 121 prototype phrases and 10 categories, then grow by mission [audit-learn].
2. **Generate** realisations per language and form (LLM).
3. **Auto-enrich:** tokens, syllables, romanization, examples.
4. **Lint** (§5.10).
5. **Second-model review.**
6. **Rule checks:** tone calculator vs. the LLM's labels, particle vs. form.
7. **Native review** in the admin screen, which sets `review = native_verified`.
8. **Batch TTS pre-render** (normal and slow) and pitch-reference extraction.
9. **Publish** a versioned pack.

In the app, users can **report a problem** in one tap, and those reports feed back into the queue. The best model scores about 85% on L2-Bench, so verification isn't optional [science].

---

## 6. Monetization, pricing and sellability

### 6.1 Plans

| Plan | Price | What's included |
|---|---|---|
| **Free** | $0 | **Unlimited** reviews, Tone Duel, Tone Mirror on mission items, Life Map and rhythm. 20 text translations a day; 3 voice or photo translations a day. **100 saved cards.** Mission 1 of each course. **1 taster scene a week** (4 minutes or less). Household of 2 (shared deck and voice gifts) |
| **Plus** | **$9.99/mo or $59.99/yr** (shown as "about $5/mo"; test $69.99). 7-day trial on the **annual plan only**, with a reminder 48 h before the charge [market] | Unlimited cards and all missions and courses; fair-use translation; Tone Mirror on *any* card; 90 scene-minutes a month; offline downloads; stories and Pocket Drive when they ship |
| **Household** | **$99/yr** for up to 6 [market] | Plus for every member, plus household goals and progress |
| **Founders lifetime** | **$149**, web only, capped at 300 [market] | Plus for life, with fair-use scenes (30 min a month). Keep lifetime sales under 15% of revenue [market] |
| **Trip Pass** (v1.x) | $7.99 for 14 days, non-renewing [market] | Plus for a trip, with an offer afterwards |
| **Scene minutes top-up** (v1.x) | $4.99 per 100 min [market] | |
| **Thai local pricing** | about THB 149/mo or THB 990/yr [market] | For the English-for-Thais track |
| **Tutor** (v1.x / v2) | Free for up to 5 students; about $15/mo for up to 30 [market] | Students get discounted Plus |

The prices sit at the education-category medians ($9.99/mo, $44.99/yr) and below Ling ($79.99), Speak ($84) and Praktika/Talkpal ($119.99) [market].

**Why a free household of 2:** invites are the cheapest acquisition channel, and the Thai partner is a second user who later pays for Household (Plus for both people for $99 instead of 2 × $59.99).

### 6.2 Paywall moments that keep the delight intact

Show the paywall **only at moments where the value is obvious**:
- After the first win in onboarding (soft, dismissible).
- The 101st Catch ("Your deck is growing. Keep everything").
- A second scene in a week.
- Tone Mirror on a *saved* card.
- Downloading a mission for offline use.

**Never** show it mid-review, during audio, or after a mistake. Test a hard paywall after onboarding as an A/B variant only after beta. Hard paywalls convert more across categories, but the brand promise here is "forgiving" [market].

**Honest billing as a feature:**
- A trial reminder email and push.
- One-tap "how to cancel" in Settings.
- Dunning for failed payments (31% of Play cancellations are involuntary [market]).
- A clear refund page.

Billing traps are the category's most common complaint [market].

### 6.3 AI cost per user (budget at 2027 list prices)

- **Free user:** about $0.18 now, $0.26 in 2027 [stack]. My caps (1 taster scene a week, 3 voice or photo a day) keep the expected cost at **$0.20–0.40**, because most interactivity is on-device.
- **Typical Plus user:** about $1.75 now, **$2.64 in 2027** [stack]. At caps: about $3.75 now, $5.70 in 2027 [stack]. Against $4.25–5.00 net per month on annual plans (iOS vs. web), the cap is tight. So scene minutes are the *only* heavy line, they are metered, and top-ups exist. Target: **AI cost under 15% of net revenue per payer** and gross margin of **75% or more** after store fees [market].
- **Fixed platform costs** at launch: about $25–100/mo [stack], plus Apple ($99/yr) and Google ($25 one-time).

### 6.4 What makes this sellable later

Buyers pay 3–5x profit for verified, durable, independent businesses and mark down thin "AI wrappers" [market]. Build for that from day one:

1. **Verified revenue:** RevenueCat and Stripe from the first charge. Track MRR, churn, annual-plan share, trial conversion, and D1, D7, D30 and M3 cohorts [market].
2. **Proof of learning:** predicted retention, tone-accuracy trends and phrases caught from real life. That makes it a *learning product* with outcome data, not a wrapper.
3. **Owned IP:**
   - A **company** owns the code, content, audio, trademark, domains and store accounts [market].
   - Native reviewers and voice contributors sign **IP assignment and voice-licence agreements**.
   - Users' voice gifts stay user content and are never part of the IP sold.
4. **Provider independence:** a registry with a fallback adapter that is *exercised monthly* (canary traffic), and a cost dashboard at list prices [market][stack].
5. **Clean code:**
   - Strict TypeScript, tests, CI, AGENTS.md, ADRs, a runbook, `.env.example`, and a one-command local setup.
   - A buyer's engineer can run `pnpm verify` on day 1.
   - Private repo and a proprietary LICENSE [audit-qa].
6. **Diversified acquisition:** App Store search, Play, web SEO phrase pages, household invites and tutor referrals [market].
7. **Rough value:** $5K MRR at a 70% margin is worth about $125–190K; $20K MRR about $500–750K [market].

---

## 7. Phase 0: do this now to the live prototype

**Why now:**
- Every `/api/translate/*` endpoint is public, unauthenticated and unlimited, on a **public** repo. It is an open proxy to Gemini (text, vision, TTS) and Groq. Scripted abuse could plausibly cost $5–15 a minute, and hitting quota also takes the app down for real users [audit-be][audit-qa].
- The `targetLang` prompt injection plus the raw-text fallback turns `/text` into a free general-purpose chat API [audit-be].
- `gemini-3.1-flash-tts-preview` is deprecated, and access to the 2.5 models is limited to prior users [stack][audit-be].

### 7.1 Owner actions (today, about 45 minutes; no code)

| # | Action | Why |
|---|---|---|
| O1 | Google Cloud console → APIs & Services → Generative Language API → **Quotas**: lower requests per minute and per day to a small ceiling (for example 30 RPM and 2,000 a day) | A **hard** cap. Budgets only alert and never cap [audit-be] |
| O2 | Billing → **Budget alerts** at $10, $25 and $50 | Early warning |
| O3 | Groq console: check usage and set any available spend limit | Second vendor [audit-be] |
| O4 | GitHub → repo Settings → **Change visibility → Private** | The code and request shapes are public [audit-qa]. Vercel keeps deploying from a private repo |
| O5 | *If code fixes can't land within 48 h:* remove `GOOGLE_AI_API_KEY` from the Vercel production environment and redeploy | An emergency kill switch; the app stops translating but can't be abused |
| O6 | Don't charge anyone on the Hobby plan | Hobby is non-commercial [stack] |
| O7 | Key rotation isn't required (no key patterns in git history [audit-qa]); rotate only if the key was ever shared elsewhere | |

### 7.2 Codex tasks on a `hardening` branch of the prototype (2–3 days)

Each task has a spec file and runs through `codex exec` (§8.0). Acceptance criteria (AC) are listed per task.

| ID | Task | Acceptance criteria |
|---|---|---|
| P0-1 | **Access gate + kill switch.** Server checks an invite code (env `ACCESS_CODES`), then issues a signed httpOnly cookie. All `/api/translate/*` return 401 without it. `AI_DISABLED=1` returns 503 `SERVICE_PAUSED` | Tests: no cookie → 401; valid code → 200; kill switch → 503; code never logged |
| P0-2 | **Rate limits.** Upstash free tier: per IP 30/min and 300/day; global daily cap (env) | Tests with a mocked Redis: limits enforced; 429 `RATE_LIMITED` with Retry-After |
| P0-3 | **Input validation and safe outputs.** Languages validated against the list (enum); text up to 2,000 characters; TTS up to 500; image MIME allowlist (jpeg, png, webp, heic) up to 4 MB; audio allowlist up to 60 s; voice allowlist. Gemini `responseMimeType: application/json` + `responseSchema`; **no raw-text fallback**; stable error codes with friendly messages and no provider text; key sent in the `x-goog-api-key` header | Probe tests from [audit-be]: the Klingon injection → 400; fenced JSON → parsed; empty or blocked → `CONTENT_BLOCKED`; PDF upload → 415; provider 401 message never reaches the client |
| P0-4 | **Model migration** (IDs verified against live docs on the day): translate and vision → current Flash-Lite with minimal thinking; TTS stream and unary → `gemini-3.8-flash-tts` (confirm Thai support); STT → whisper-large-v3-turbo with a `language` hint, or Gemini Transcribe. Add `npm run smoke` (live, manual) | Existing 44 tests pass (updated fixtures); smoke passes against real keys; one TTS model everywhere |
| P0-5 | **Text first for voice and photo.** Send `tts:false` and use the streaming Play path; client-side image downscale (1600 px, JPEG q0.8); `apiFetch` tolerates non-JSON bodies | Tests: the voice result renders before any TTS call; a 12 MB fixture uploads at under 1 MB; an HTML 413 body shows a friendly error |
| P0-6 | **Protect the owner's own progress.** Stop persisting base64 audio in localStorage; wrap all writes in try/catch; add an **"Export my cards (JSON)"** button | Test: 200 cards save without QuotaExceeded; the export round-trips (this feeds the M3 migration) |
| P0-7 | **vercel.json**: `regions: ["sin1"]`, CSP, nosniff, Referrer-Policy, `Permissions-Policy: microphone=(self), camera=(self)`; drop the no-op rewrite | The deployed headers are verified with curl |
| P0-8 | **CI**: a GitHub Actions workflow running `npm test` on push and PR | A green check on the PR |

**After Phase 0:** freeze feature work on the prototype. It stays live, gated, for the owner and invited beta testers, and becomes the behavioural reference for the rebuild.

---

## 8. Milestone roadmap (sized for Codex)

### 8.0 How Claude orchestrates Codex

- **One task = one spec file** (`tasks/M3-T2-fsrs.md`). It contains: Goal, Context links, Files to touch, **Acceptance tests (written first, failing)**, Non-goals, Commands, Definition of done. Claude writes the spec and the failing tests; Codex makes them pass.
- **Invocation** (PowerShell; confirm flag forms with `codex exec --help` for 0.156.1):

```powershell
codex exec -C C:\Projects\homeword --worktree -s workspace-write `
  --output-schema .codex\task-result.schema.json `
  -o .codex\results\M3-T2.json `
  (Get-Content tasks\M3-T2-fsrs.md -Raw)
```

- **The `task-result` schema:** `{ status: "done"|"blocked", summary, filesChanged[], testsAdded[], commandsRun[], openQuestions[] }`.
- **The loop:** Claude runs `pnpm verify` (lint, typecheck, test, and the e2e smoke where relevant). Then a review pass: correctness, the Feel Contract, no provider-text leaks. Then merge, and update `ROADMAP.md`.
- **At most 2 parallel worktrees** in the same package area. Keep tasks vertical and at no more than about 400 changed lines each [stack].
- **AGENTS.md** pins pnpm (Codex otherwise defaults to npm [stack]), Node 22 LTS, and the commands. It also embeds the Feel Contract and the no-raw-provider-text rule.

### 8.1 Timeline overview

| Milestone | Weeks (solo + Codex) | Cumulative |
|---|---|---|
| M0 Phase 0 lock-down | 0.5 | 0.5 |
| M1 Spikes & evals (gate) | 1.5 | 2 |
| M2 Foundation & Feel kit | 1 | 3 |
| M3 Core domain & content | 2 | 5 |
| M4 Backend platform | 2 | 7 |
| M5 Translate experience | 2 | 9 |
| M6 Learn loop | 2 | 11 → **web + Android beta** at about week 12 |
| M7 Tone Studio | 1.5 | 12.5 |
| M8 Situation Simulator | 2 | 14.5 |
| M9 Household | 1 | 15.5 |
| M10 Monetization & compliance | 1.5 | 17 |
| M11 Hardening, beta & launch | 2 + a 2–3 week beta | **about 20–22: paid launch** |
| M12 Landing page & SEO | 1.5 (parallel from about week 10) | |

### M0: Phase 0 lock-down (see §7)
**Exit:** owner actions O1–O4 done; P0-1…P0-8 merged; the prototype is gated and on current models.

### M1: Spikes & evals (a go/no-go gate)
**Goal:** remove the platform, audio and provider unknowns before building product.

| Task | Acceptance criteria |
|---|---|
| T1 **Streamed TTS playback on device**: a throwaway Expo dev build with react-native-audio-api playing the NDJSON PCM stream (a port of `streaming-audio.js` scheduling) | Android mid-range + iPhone: first audio within 1.2 s of the request on Wi-Fi; no gaps over 50 ms with a 250 ms jitter buffer; Stop within 100 ms |
| T2 **Live mic PCM + pitch**: expo-audio AudioStream (or the react-native-audio-api recorder) → YIN/McLeod in TS | 30 or more pitch frames per second on mid-range Android and the UI holds 60 fps; distinguishes falling, high and rising on "mâi / mái / mǎi" for 3 test speakers in at least 9 of 10 trials; decision recorded: live line vs. record-then-overlay |
| T3 **Thai TTS blind test**: Gemini 3.8 Flash TTS vs. Azure Premwadee/Niwat vs. ElevenLabs vs. gpt-4o-mini-tts, 30 phrases, normal and "slow" style, 3 native raters [stack] | Mean-opinion-score table; default and fallback chosen per voice gender; the slow style sounds natural (not pitch-shifted) |
| T4 **STT golden set**: 100 short Thai utterances from learners (owner + 2 others) → Gemini Transcribe vs. whisper-turbo vs. gpt-4o-mini-transcribe | Character error rate per provider; default chosen; matcher thresholds calibrated |
| T5 **Translation + enrichment golden set**: 150 EN↔TH items including politeness forms | chrF + LLM-judge + native spot checks; model chosen; tone labels agree with the calculator prototype ≥ 90% |
| T6 **Azure th-TH pronunciation** prototype on 40 attempts vs. native ratings | Correlation reported → decide whether Azure ships in v1.1 (Shadowing) |
| T7 **Auth + payments sandbox**: Better Auth Expo OAuth deep link on device; RevenueCat sandbox on iOS, Android and web [stack] | A purchase unlocks an entitlement on all three; a guest links without losing data |

**Exit:** one ADR per spike in `docs/adr/`, and the **model registry seeded with verified IDs and prices**.

### M2: Foundation & Feel kit
| Task | Acceptance criteria |
|---|---|
| T1 Monorepo scaffold (pnpm, turbo, `apps/app` Expo SDK 57 + Router, `apps/api` Hono, packages from §5.1); AGENTS.md; `.env.example` (with `!.env.example` in .gitignore [audit-qa]) | `pnpm i && pnpm verify` is green on Windows and in CI; the app boots on the Android emulator, web and an iPhone dev build |
| T2 CI (GitHub Actions) + EAS dev-build workflow | PR checks required; dev builds downloadable |
| T3 **Feel kit** (`packages/feel`): colour tokens (light and dark, tone palette with glyphs, AA contrast), type scale with per-script fonts (Noto Sans Thai Looped for learning), motion tokens and springs, `FeelEvent` → haptic, sound and motion map, 5 earcons, Comfort settings | A "Feel gallery" dev screen shows every event; unit tests prove each event has all mappings and reduced-motion variants; contrast test passes |
| T4 i18n (i18next + expo-localization), en + th + pseudo-locale; a lint rule against hard-coded strings | Pseudo-locale screenshots show no untranslated UI strings |
| T5 **Language registry** (20 languages, tiers, tone systems, romanization schemes, politeness axes, BCP-47 codes) | Zod-validated; tests for RTL (ar), segmentation modes, Thai tone system |
| T6 Analytics taxonomy doc + PostHog/Sentry wiring (no PII) | Events fire in the dev build; the Sentry test error arrives scrubbed |

### M3: Core domain & content
| Task | Acceptance criteria |
|---|---|
| T1 Zod content and progress schemas (§5.2) + Drizzle server and SQLite client schemas | Round-trip tests; migrations apply on a Neon branch |
| T2 **FSRS** wrapper (ts-fsrs) per skill; automatic grading map; new-per-day cap; in-session relearning; replay from the log | Property tests: replaying the same log gives the same state; a lapse lowers stability; 121 new cards never all come due at once [audit-learn] |
| T3 **Exercise engine** + distractors (same category, tone-minimal for tonal languages) | Fixture decks produce a valid ladder progression; no distractor equals the answer; tone-minimal distractors present for Thai |
| T4 **Session composer** (Daily 5) | 2, 5 and 10 minute budgets land within ±20%; the mix includes due, new, tone and speak slots when available |
| T5 **Tone engine**: pitch (YIN/McLeod), semitone normalisation, DTW, per-syllable verdicts; **Thai tone calculator** | ≥ 97% agreement on 300 golden syllables; ≥ 95% accuracy on synthetic contours; runs in under 30 ms per 2-second clip on mid-range Android |
| T6 **Answer matcher** (Thai normalisation, politeness tolerance, fuzzy STT) | Golden cases from M1-T4 give the expected `correct / tone_issue / almost / wrong` |
| T7 **Thai content rebuild**: 121 phrases → concepts + items with tone-marked romanization (scheme per D5), politeness variants (no slashes), personal names removed, register fixes [audit-learn]; English starter deck for Thai speakers; importer for `thai_learning_cards_v1` + the P0-6 export | Content lint green; items marked `checked`, with native review tracked; the importer maps the owner's export with progress preserved |

### M4: Backend platform
| Task | Acceptance criteria |
|---|---|
| T1 Hono app on Vercel (`sin1`), zod env validation, `/health` readiness (config present, DB reachable; no secrets) | A missing env fails at boot, not per request |
| T2 Better Auth: anonymous → link (Apple, Google, email OTP), in-app account deletion | Test: guest progress survives linking; deletion removes user rows and R2 gifts |
| T3 **Request pipeline middleware** (§5.8) with stable error codes | A test per rejection path; a snapshot test that no response body ever contains provider text |
| T4 `packages/ai`: ports, Gemini adapters (translate, enrich, TTS stream and unary, STT, vision, scene), one fallback adapter per capability, **registry table**, **AiCall ledger**, MSW fixtures | Switching a registry row changes the model with no code change; a simulated 503 triggers the fallback; every call writes a ledger row with costMicros |
| T5 **Audio service**: content-addressed keys, R2, stream tee → cache on complete, signed CDN URLs, Inngest pre-render job (normal + slow + pitch reference) | The second request for a phrase makes 0 provider calls; a partial stream is never cached; pre-rendering the Thai missions completes and passes lint |
| T6 **Sync API** (`/sync` push and pull, idempotent) | 500 offline reviews sync exactly once; server-derived FSRS state matches the client's |
| T7 Spend circuit breaker + an admin cost page | A breaker trip in tests returns `PROVIDER_PAUSED`; the page shows cost per active user per day |

### M5: Translate experience
| Task | Acceptance criteria |
|---|---|
| T1 Composer: text; **hold-to-talk** with a live level ring, timer and 60 s cap; camera **and** gallery with crop and downscale; codec detection per platform | Works on Android, iPhone and web; mic tracks always released; distinct errors for permission denied, no device and unsupported [audit-fe] |
| T2 **Result card**: stage text, text first then streamed audio, tone-coloured romanization with glyphs, word chips (server tokens on native, `Intl.Segmenter` on web), slow and normal, detected-language chip, swap that swaps text, share | p50 text translation under 1.2 s, voice end to text under 2.5 s, photo under 3.5 s (measured from `sin1` in a staging build); correct `dir` and `lang` on all text (Arabic renders RTL) [audit-fe] |
| T3 **Catch**: one tap and swipe-up, arc flight to the Learn tab, background enrichment with shimmer, dedup, auto-offer on the 2nd translation, situation tag | Card audio and romanization always come from the target-language side (regression test for [audit-learn]); the Feel events fire |
| T4 History + favourites (any pair), offline read, delete with undo | Offline e2e: history is visible in airplane mode |
| T5 Playwright + Maestro e2e for text, voice (fake mic) and photo (fixture) | Green in CI |

### M6: Learn loop
| Task | Acceptance criteria |
|---|---|
| T1 Lesson player (card stack, gestures, progress, exit/resume) | Resume after an app kill lands on the same card |
| T2 Exercise UIs: Listen-pick, Read-pick, Build-tiles, Type, **Say it** (all 5 outcome states + override) | Each exercise works with screen readers and has a non-voice path; override logged with `override=true` |
| T3 **Daily 5** home (one big button, time chooser, due forecast, flickering lamps → rescue) | A session starts in one tap from a cold start in under 3 s |
| T4 **Session summary + Life Map** (SVG town, districts driven by mastery) | Map state matches FSRS aggregates; the reduced-motion variant is static |
| T5 **Rhythm + optional streak with earned freezes** + local notifications from the due forecast (at most 1 a day, rotating templates, no guilt copy) | Unit tests for freeze earning and repair; the notification scheduler respects caps and quiet hours |
| T6 8 Thai A1 missions + the English starter deck wired in; offline download per mission | Full offline Daily 5 on a downloaded mission (airplane-mode e2e) |

**Beta checkpoint (about week 12):** web + Android internal testing with 30–100 users from expat and couple communities [market]. Measure activation, D1 and D7, Daily 5 completion and STT override rate.

### M7: Tone Studio
| Task | Acceptance criteria |
|---|---|
| T1 **Tone Duel** (which tone / same-different, several voices, adaptive to about 80%, confusion matrix) | Adaptive difficulty converges within 20 items in simulation; the matrix persists and feeds the exercise engine |
| T2 **Tone Mirror v1** (record → overlay → per-syllable verdict → Native/You/Both replay; low-confidence guard) | Overlay appears within 400 ms of release on mid-range Android; works offline on downloaded items; the haptic cascade matches verdicts |
| T3 Tone glyph and colour integration across romanization, chips and cards | Visual snapshot tests; colour-blind simulation check |
| T4 *(If M1-T2 passed)* live contour while speaking | Live line at ≥ 30 fps with no dropped UI frames |

### M8: Situation Simulator
| Task | Acceptance criteria |
|---|---|
| T1 Scene schema + **6 Thai scenes** authored, generated, reviewed and natively verified; illustrated characters (consistent style, cached) | Content lint passes; each scene has 2–4 goals mapped to target items |
| T2 **Turn engine**: STT → SceneTutor (structured reply, goal updates, prompt-style correction, hint) → TTS stream; target language pinned; drift detection; turn and minute caps | p50 turn latency under 3 s; on 30 scripted transcripts, goal detection precision ≥ 90% and English drift is caught 100% |
| T3 Scene UI: character, transcript with romanization toggle, goal chips, hint from *your* deck, native-language rescue, slow-down, text fallback | Usable with no microphone at all (text path) |
| T4 **Recap**: 3 fixes, best-line replay, "Catch these 5" | Caught items appear in the deck with `caughtFrom.kind='scene'` |
| T5 Metering: scene minutes by plan; ledger | Cost per scene-minute ≤ $0.02 at 2027 prices in the ledger report |

### M9: Household
| Task | Acceptance criteria |
|---|---|
| T1 Create a household, invite deep link, roles, shared deck | The invitee joins in 3 taps or fewer from the link, including guest signup |
| T2 **Voice gift** recording (consent screen for the speaker, private R2 object, playback in reviews with a speaker label, delete anytime) | Deleting removes the file from R2 and the caches; never sent to any AI provider except for optional scoring the user asked for |
| T3 Phrase of the day + **Say it back** voice replies + reactions; push | End-to-end on two devices |
| T4 Shared rhythm (opt-in) | Off by default; visible only to members |

### M10: Monetization & compliance
| Task | Acceptance criteria |
|---|---|
| T1 RevenueCat offerings (Plus monthly and annual, Household, Founders on web), paywall screen, restore, Web Billing, per-storefront link-out flag | Sandbox purchases on 3 platforms; entitlement visible within 60 s; the flag toggles link-out per storefront |
| T2 Quotas bound to entitlements (§6.1) with graceful limits UI | Hitting a limit shows the offer, never an error |
| T3 Trial reminder (push + email, 48 h), cancel instructions, dunning via RevenueCat | Reminder scheduled on trial start (test) |
| T4 **Legal & privacy**: privacy policy (AI processors: Google, Microsoft if Azure, Groq/OpenAI fallbacks; voice retention), terms, **18+ age gate** (D6), consent for recording, data export, account deletion; store privacy labels / data-safety form | Checklist for guidelines 4.8 and 5.1.1(v) passes; age gate blocks under-18 sign-up |

### M11: Hardening, beta & launch
| Task | Acceptance criteria |
|---|---|
| T1 Offline download manager (storage quota handling, LRU, "offline ready" badges) | Handles a full-storage error gracefully (test) |
| T2 Observability dashboards (activation funnel, D1/D7/D30, Daily 5 completion, STT override rate, AI cost per active user and per payer) | Dashboards populated from the beta |
| T3 Accessibility audit (axe web; manual VoiceOver and TalkBack; large text) | No critical axe issues; every onboarding step completes with a screen reader |
| T4 Full e2e suites (Playwright web; Maestro Android, iOS via EAS) | Green on release branch |
| T5 Store assets (icons, screenshots with the Tone Mirror hero, preview video), listing copy (en + th) | Submitted; TestFlight and Play internal approved |
| T6 **Beta → launch gate** | Crash-free sessions ≥ 99.5%. Activation (first Catch + first Daily 5 within 24 h) ≥ 50%. D7 ≥ 25%. Trial start ≥ 5% of new users. Validation target from [market]: trial → paid ≥ 30% (measured through launch) |

### M12: Landing page & SEO (parallel from about week 10)
The owner's existing `website-craft` workflow (the skill available in this environment) fits this milestone.

| Task | Acceptance criteria |
|---|---|
| T1 Astro `apps/site`: hero with a Tone Mirror demo video, the Catch loop explained in 3 frames, household story, pricing, FAQ, legal, download and web-checkout links, waitlist (live from week 10) | Lighthouse ≥ 95 on performance, accessibility, best practices and SEO; three motion tiers (full, lite, reduced) |
| T2 **Programmatic phrase pages** in English and Thai ("How to say 'not spicy' in Thai" / Thai pages for English phrases) generated **only from `native_verified` items**: audio, tone breakdown, "Catch in app" deep link | hreflang, sitemap and OG images; each page links to the app's deep link [market] |
| T3 Share cards: milestone / level-up images; (v1.x) Tone Mirror clip export for TikTok, Reels and LINE [market] | Cards render correctly in the LINE and Instagram previews |

### After launch: v1.x and v2 milestones (outline)

| Milestone | Key acceptance criteria |
|---|---|
| **M13** Live Tone Mirror + Shadowing Studio (+ Azure th-TH if M1-T6 passed) | Shadow speed ladder 0.7x → 1.0x; scores stored as numbers and contours only |
| **M14** Conversation Mode with recap → Catch; Camera Labels and Quests; Menu mode → scene | Recap offers the top 5 phrases; quests persist on the Life Map |
| **M15** Graded Story Studio (95–98% known words [science]) + Pocket Drive (background, lock screen, offline) | A story uses ≥ 3 due words; Pocket Drive keeps playing with the screen locked on iOS and Android |
| **M16** Script Academy (Thai) with an animated tone calculator on caught words | Calculator walkthrough for any Thai word in the deck |
| **M17** Vietnamese to Tier A; full English track for Thai speakers; Trip Pass; widget | Vietnamese golden sets pass; M1-style TTS and STT checks for vi-VN |
| **M18** Tutor Lite (share codes, opt-in progress) + Friend voice challenges | Tutor sees only consented students |
| **v2** Teacher Studio, AI Lesson Builder, Party Quiz, premium realtime, adaptive placement, B2B hospitality pilot (2–3 hotels [market]) | Gated on D6 (age and provider terms) and on metrics from launch |

---

## 9. Risks & open decisions

### 9.1 Risk register

| Risk | Likelihood / impact | Mitigation |
|---|---|---|
| **Gemini API terms bar apps "likely to be accessed" by under-18s** [stack] | Medium / High (could block schools and teens) | 18+ age gate and store age rating at launch. No teen or school marketing. Teacher Studio targets adult learners and tutors first. Before any school or teen sale: legal review, and evaluate Vertex AI (Google Cloud) terms or an alternative provider through the registry |
| **Voice data and privacy** (PDPA, GDPR; recordings of learners *and* family members) | Medium / High | Paid API tiers only (free tiers may train on data [stack][market]). **Raw audio deleted after processing by default**; keep scores and contours only; consent screens; voice gifts private, deletable and never sent to AI; **no voice cloning of relatives, ever**; DPAs with processors; data export and deletion |
| **AI content errors in Thai** (tones, register, particles) | High / High for trust | QA pipeline (§5.11): tone-calculator cross-check, second-vendor judge, native verification of *all* system content, "auto" badges on machine content, one-tap reporting. L2-Bench tops out around 85% [science] |
| **Speech recognition unreliable for accented, short Thai** (Ling's main complaint [market]) | High / Medium | Language hints; matcher tolerance; `tone_issue` and `almost` states; "I said it" override; never block progress; override rate monitored in dashboards |
| **Pitch detection in noise / varied voices** | Medium / Medium | Speaker-relative semitones, noise gate, confidence threshold (verdict hidden when unsure), "quiet spot" tip |
| **React Native audio on iOS** (streaming, live mic) | Medium / High | M1 gate with defined fallbacks (record-then-overlay; whole-file cached clips) |
| **Cost: Gemini 3.x prices double on 1 Jan 2027** [stack]; scenes are the heavy line; abuse | Medium / Medium | Budget at 2027 prices; on-device delight; global caching; metered scenes; spend breaker; provider fallback |
| **App Store rules** (4.2 minimum functionality; 4.8 Sign in with Apple; 5.1.1(v) deletion; 3.1.1 in-app purchase; link-out flux) [stack] | Low with Expo / Medium | Native app; SIWA; deletion in the app; RevenueCat; storefront flags |
| **Google Translate adds Thai to Practice** [market] | Medium / Medium | Compete on memory, tones, household and scenes from *your* deck; ship fast; own the couples niche |
| **Romanization scheme IP** (Paiboon+ is a publisher's system) | Low / Low | Use an in-house, documented tone-diacritic scheme, or license; decision D5 |
| **Solo-founder bandwidth; Codex output quality** | High / Medium | Small specs with tests written first; review gates; at most 2 parallel worktrees; milestone exits are demos, not "done-ish" |
| **Trademark / name collision** | Medium / Medium | §1.4 checks before any spend on branding |

### 9.2 Open decisions for the owner (with my recommended defaults)

| # | Decision | Recommended default |
|---|---|---|
| D1 | Platform | **Expo universal (iOS, Android, web)**; Astro for the site. Reopen only if the M1 audio gate fails on iOS |
| D2 | Rebuild location | **New private repo** (`C:\Projects\homeword`); the prototype is gated and frozen after Phase 0 |
| D3 | Launch language scope | **Thai for English speakers (Tier A, deep)** + **English for Thai speakers (starter)**; Tier B "learn what you catch" for about 20 languages; Vietnamese next |
| D4 | Product name | **Homeword**, pending §1.4 checks; fallback **Pasa** |
| D5 | Thai romanization | An in-house **tone-diacritic scheme** (Paiboon-style marks for all 5 tones and vowel length) + contour glyphs; RTGS hidden; "script only" option |
| D6 | Age policy | **18+ at launch**; revisit before Teacher Studio or schools |
| D7 | Paywall | **Soft paywall** after the first win, with an annual trial and a reminder; A/B test a hard paywall after beta |
| D8 | Pricing | Plus **$9.99 / $59.99**, Household **$99**, Founders **$149** (web, 300 cap), free household of 2 |
| D9 | Conversation tech | **Turn-based** scenes at MVP; realtime only as a v2 premium add-on |
| D10 | Pronunciation scoring | On-device tones + STT at MVP; **Azure th-TH in v1.1 only if M1-T6 shows correlation** |
| D11 | Native reviewers | Hire **2 Thai reviewers** (freelance) under IP assignment; budget about $500–1,000 for MVP content (my estimate) |
| D12 | Company | **Form the company before the first charge**; it owns the code, content, marks and store accounts |
| D13 | Test devices | **One iPhone (12 or newer) + one mid-range Android** + an Apple Developer account ($99/yr) |
| D14 | Location on Catch | **Manual situation tags only**; no GPS by default |
| D15 | Habit mechanic | **Weekly Rhythm is primary**; daily streak optional with earned freezes; no leagues at MVP |
| D16 | Vercel plan | Stay on Hobby (gated) until M10, then **Pro** before the first charge |
