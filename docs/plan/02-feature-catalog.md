# 02 · Feature catalog

Every worthwhile idea from the research and the three proposals, grouped by pillar. Nothing here is lost; the **Release** column decides when it ships.

**Legend**
- **★** = signature feature (7 in total; see 01 §4.1).
- **Effort:** S (≤1 Codex run), M (1–3 runs), L (4–8 runs or heavy content), XL (a product line of its own).
- **Release:** `MVP` (above the cut line; required for the web paid beta) · `MVP·cut` (below the cut line; may slip to v1.1 without breaking the paid proposition) · `v1.1` (first post-launch release, launch + 4–8 weeks) · `v1.2` (launch + ~3 months) · `v2` (after gate G3) · `Later`.
- **Task:** the Codex brief(s) in `codex/tasks/` that build it (MVP items only).
- Anything tone-scoring is additionally gated by **GT** (native-rater agreement ≥80%, 05 §2).

---

## 1. Translate

| ID | Feature | Description | Why it matters | Effort | Release | Task |
|---|---|---|---|---|---|---|
| TR-01 | Text translation + auto-detect | Structured output (translation, detected language, romanization, register note); detected-language chip | The daily reason to open the app | S | MVP | T23, T26 |
| TR-02 | Language bar | Searchable picker, recents, remembered pair, swap that uses the detected language **and swaps the text** | Prototype resets the pair every load and swap silently fails on auto [FE] | S | MVP | T26 |
| TR-03 | Register- and gender-aware output | Output uses the learner's form (ครับ/ค่ะ) and register; variants stored, never a "ครับ/ค่ะ" slash | Thai particles must match the speaker; prototype sends the slash to TTS [LRN][BE] | M | MVP | T23 |
| TR-04 ★ | **Tone-coloured, tone-marked romanization** | Every Thai syllable coloured by tone **and** paired with a contour glyph; Paiboon-style diacritics (`th-tmr`); tap a syllable to hear it, long-press for slow | Brand signature; fixes "khao = rice/news/he" ambiguity [LS][LRN] | M | MVP | T11, T15, T26 |
| TR-05 | Text-first, streamed audio | Translation text appears immediately; speech streams behind it; replay from cache <300 ms | Prototype voice/photo still block on TTS [FE][BE] | M | MVP | T22, T25 |
| TR-06 | Normal + slow audio | "Slow" is a separate pre-rendered TTS rendition (pace prompt), not playbackRate; live rate 0.8–1.2x | Prototype pitch-shifts at 0.5x, the speed learners use most [FE] | S | MVP | T22, T29 |
| TR-07 | Voice input | Hold-to-talk + tap toggle, live level meter, timer, 60 s cap, 16 kHz WAV from our own recorder, distinct errors (denied / no device / insecure) | Prototype hard-codes WebM and fails on iOS [FE] | M | MVP | T27 |
| TR-08 | Photo translate | Camera **or** gallery, downscaled on device to 1600 px JPEG q0.8, preview/crop, OCR + translation in **one** call | Full-res photos exceed Vercel's 4.5 MB limit [FE][BE] | M | MVP | T23, T27 |
| TR-09 | "What is this?" | Photo description in the learner's native language, then translated | Useful traveller idea; prototype used the wrong source language [FE] | S | MVP | T23, T27 |
| TR-10 | History | Any pair, local-first + synced, searchable; 90-day default retention, user can clear | Prototype has none [FE] | S | MVP | T28 |
| TR-11 | Favourites | Star any translation (any pair) | Prototype favourites only work for Thai [FE] | S | MVP | T28 |
| TR-12 | Copy and share | Native share sheet / Web Share; clipboard with fallback | Basic utility | S | MVP | T26 |
| TR-13 | Offline phrase search | When offline, the translator searches packs and saved cards instead of failing | Travellers are often offline [LS] | S | MVP | T28 |
| TR-14 | Inline stage text, no blocking overlay | "Listening… Transcribing… Translating… Speaking…" inline; errors inline with Retry; never `alert()` | Prototype blocks the whole UI [FE] | S | MVP | T26 |
| TR-26 | Report a translation | Overflow action on every result: wrong translation / offensive or harmful AI output / other → `/v1/reports` (target `translation`) | Store AI-content rules (Play AI-generated content, Apple 1.2); QA loop | S | MVP | T23, T24, T26 |
| TR-27 | AI-processing consent | Disclosure + permission naming Google and OpenAI before the first translation/photo/scene; revocable; server-gated | Apple 5.1.2(i) third-party-AI disclosure | S | MVP | T18, T26, T36 |
| TR-15 | Web keyboard shortcuts | Ctrl/Cmd+Enter to translate; shortcuts in review | Desktop web users | S | MVP·cut | T26 |
| TR-16 | Tap-a-word chips | Word chips from server tokens (Hermes lacks `Intl.Segmenter`, verify) with gloss + audio + "add to deck" | Scripts without spaces [LS] | S | MVP·cut | T26 |
| TR-17 | Auto-offer "Save this?" | Offer Catch when the same phrase is translated a second time | Removes effort from the loop [LS] | S | v1.1 | — |
| TR-18 | Politeness / culture warnings | Warn when a literal translation would sound rude (elders, monks, in-laws) | Visible reliability; partners meeting family [MKT] | S | v1.1 | — |
| TR-19 | Source-text TTS | Hear what you typed | Cheap nicety | S | v1.1 | — |
| TR-20 | Conversation interpreter | Split-screen face-to-face mode, auto language flip, turn-based; recap of 5 phrases worth learning → Catch | Trip Pass hero; sells both halves [MKT][LS] | M | v1.2 | — |
| TR-21 | Camera menu mode | Per-dish translation, allergy warnings, "practise ordering this" launches a Scene | Traveller hook → learning [LS] | M | v1.2 | — |
| TR-22 | Camera labels & quests | "What is this?" becomes tappable object labels; "collect 10 street-sign words" quests | Play + memory [LS] | M | v2 | — |
| TR-23 | Photo overlay translation | Translated text drawn over the original image | Parity with Google Lens | L | v2 | — |
| TR-24 | Premium live interpreter | Gemini Live Translate (~$0.037/min, verify) in Pro | Premium upsell [STK] | M | v2 | — |
| TR-25 | On-device offline translation | ML Kit-class model as offline fallback | Full offline | L | Later | — |

---

## 2. Learn

| ID | Feature | Description | Why it matters | Effort | Release | Task |
|---|---|---|---|---|---|---|
| LE-01 ★ | **Catch → Save & Learn** | One tap (or swipe up) turns any translation into an enriched card: syllables, tones, forms, example, usage/culture note, normal + slow audio **from the target-language side**; card flies into the deck | The core differentiator [MKT][LS]; fixes wrong-language audio bug [LRN] | M | MVP | T23, T28 |
| LE-02 | Language-neutral content engine | Concepts → items (stable IDs, never text-derived) → glosses per native language → decks; content separate from progress; versioned | Content fixes reach users without losing progress [LRN] | L | MVP | T11, T17, T29 |
| LE-03 | FSRS-6 scheduling | ts-fsrs per skill (recognize / recall / listen / speak / tone), day-based due in the user's timezone, daily new-card cap, in-session relearning, mastery from stability | ~20–30% fewer reviews for the same retention [LS]; fixes lapse bug [LRN] | M | MVP | T12 |
| LE-04 | Automatic grading | Correct + fast → Good/Easy; slow/hinted → Hard; wrong → Again; self-rating only for pure flashcards | Better scheduling with less friction [LS] | S | MVP | T12, T30 |
| LE-05 | Daily session ("Daily 5") | One big Start button builds a 2/5/10-minute session: due reviews, capped new items, a tone slot, a speaking moment; ~80–85% predicted success | Removes decision fatigue; micro-learning [LS] | M | MVP | T30, T31 |
| LE-06 | Exercise ladder | Listen→meaning, script→meaning, meaning→script, tile builder (server tokens), typed answer with fuzzy/romanization matching, self-graded recall; every exercise has a **non-voice** and a **non-audio** ("can't listen now") path | Production decays fastest; feedback doubles recall benefit [LS]; accessibility | M | MVP | T30, T31 |
| LE-07 | Tone-minimal distractors | Multiple-choice distractors include tone-minimal pairs for tonal languages | Trains the hard part [LS] | S | MVP | T30 |
| LE-08 | Thai situation packs | **≥300 native-verified items at launch, target ~400**, incl. Partner & Family, Meeting the family, Condo & landlord, Immigration & 90-day report, Pharmacy & clinic, Grab & directions, plus the original 8 packs re-reviewed | Verified content is the product and the IP [MKT] | L | MVP (300) · MVP·cut (300→400) | T29 |
| LE-09 | Tier B "learn what you catch" | Save/review/Say it for every translation language; machine glosses labelled "auto" | Honest "any language" at launch (Del) | M | MVP | T11, T23, T28 |
| LE-10 | Session summary + retention forecast | "12 phrases stronger · you'll remember 42 next week" | Real progress, not XP farming [LS] | S | MVP | T31 |
| LE-11 | Packs catalogue + "Add missing N" | Idempotent pack adds keyed on stable IDs, authored order preserved | Fixes reversed order and duplicates [LRN] | S | MVP | T31.B2 |
| LE-12 | Card detail + card actions | Tones, variants, notes, audio at two speeds; **edit** text/gloss/notes of your own phrases, **suspend**, **delete with Undo** (restores the prototype's Remove); one-tap "this seems wrong" report (incl. bad audio) | Trust + QA feedback loop [LS]; control over your deck | S | MVP | T31.B3 |
| LE-13 | Prototype import | Imports any prototype user's "Export my deck" JSON; maps to new item IDs; knownCount → approximate FSRS state | Everyone's progress survives [LRN] | S | MVP | T31.B1 |
| LE-14 | English starter for Thai speakers | ~80 items with Thai glosses; romanization off for Latin targets; behind a flag (the owner accepts it may be missing at beta, D05) | Thai partner + reverse market [MKT] | M | MVP·cut | T29 |
| LE-31 | Target-language switcher | Learn tab lists the learner's languages; add a Tier A/B language ("auto" labelled) | Any-language promise made visible | S | MVP | T31.A |
| LE-32 | Two-device identity | Deterministic card ids + item dedupe keys + server aliases, so two devices (or a guest merging into an account) never duplicate phrases or lose reviews | "Zero lost progress" for real users with a phone and a laptop | M | MVP | T12, T18, T24, T28 |
| LE-15 | Full English track + Thai UI | Thai→English Tier A course with local pricing | Volume market, Household partner [MKT] | L | v1.1 | — |
| LE-16 | Words-at-risk rescue | "4 words you'll forget this week. Rescue them in 2 minutes" | Guilt-free re-engagement [LS] | S | v1.1 | — |
| LE-17 | "Why?" explain button | Level-appropriate explanation (word order, particles, politeness, classifiers, alternatives), cached per item, report button | Moment-of-need learning [LS] | S | v1.1 | — |
| LE-18 | Trip packs | Downloadable airport / allergies / hospital / temple etiquette packs | Trip Pass value | S | v1.1 | — |
| LE-19 | Mistake notebook + weak-spot drills | Errors logged by type (tone, vowel length, particle, word order); weekly pattern grouping; 3-minute targeted drill | Tutor-like feedback [LS] | M | v1.2 | — |
| LE-20 | Can-do missions | CEFR "I can…" quests bundling a deck, a Scene, a tone drill and a real-world check-in | Meaningful progress for adults [LS] | M | v1.2 | — |
| LE-21 | Target-retention slider + 7-day forecast | Learner chooses 80–95% retention | Control for power users [LS] | S | v1.2 | — |
| LE-22 | Graded Story Studio | Stories at ~95–98% known words + due words; two-voice narration; karaoke; tap-to-Catch | Comprehensible input [LS] | L | v2 | — |
| LE-23 | Pocket Drive | Pimsleur-style hands-free audio episodes from due cards; lock-screen/car controls; offline | Commute time [LS] | M | v2 | — |
| LE-24 | Script Academy | Thai consonant classes, vowels, animated tone calculator on your own words; later kana/hangul | Reading barrier [LS] | L | v2 | — |
| LE-25 | Adaptive placement | 5–8 min test (Elo → IRT once item stats exist) | Avoid boredom/overwhelm [LS] | L | v2 | — |
| LE-26 | Per-user FSRS parameter fitting | Server job refits parameters from the review log | Personalisation [LS] | M | v2 | — |
| LE-27 | Second Tier-A language: Vietnamese | Full readiness checklist | Proves "a language is mostly content" | L | v2 (after G3) | — |
| LE-28 | Isan/Lao "in-laws" pack | Phrases for the partner's family region | Nobody serves it [MKT] | M | v2 | — |
| LE-29 | Mandarin, Indonesian, Filipino → Japanese, Korean, Spanish | Tier A courses via the pipeline | Market expansion | L each | Later | — |
| LE-30 | CEFR certificates | Shareable level certificates | Adult/school credibility | M | Later | — |

---

## 3. Speak & Tones

| ID | Feature | Description | Why it matters | Effort | Release | Task |
|---|---|---|---|---|---|---|
| SP-01 ★ | **Say it (intelligibility)** | Record → STT with language hint → normalised compare → **Understood / Close / Not yet**; native and your recording side by side; **"I said it"** override (logged, rating capped at Hard); for tonal languages a neutral note "tones aren't scored yet — compare with the native audio" | Honest: STT auto-corrects tone errors and Azure prosody is en-US only, so a score would lie (Rev) | M | MVP | T33 |
| SP-02 | Side-by-side replay | Native / Mine / Both; your attempt stays on the device | The learner judges tones themselves | S | MVP | T33 |
| SP-03 ★ | **Tone Duel** | Ear trainer: "which tone?" and "same or different?", minimal pairs from **your deck** first, several voices, adapts to ~80% accuracy, stores a confusion matrix | Hear tones before producing them; $0 on cached audio [LS] | M | MVP | T32 |
| SP-04 | Thai tone calculator (engine) | Rule engine: consonant class + live/dead syllable + vowel length + tone mark → tone; cross-checks LLM tone labels in content QA | Catches LLM tone errors before native review [LS] | S | MVP | T29 |
| SP-05 | First-mic consent | Versioned consent to voice processing (processors named) before first recording | Privacy compliance | S | MVP | T33 |
| SP-06 ★ | **Tone Mirror (record-then-overlay)** | After recording, your pitch line (semitones relative to your own range) is drawn over the native reference contour; verdict hidden when pitch confidence is low. **Per-syllable verdicts only after GT** (needs real-audio forced alignment + ≥80% native-rater agreement) | Visual feedback beats static feedback [LS]; wrong verdicts destroy trust | L | v1.1 (behind GT) | — |
| SP-07 | "Right words, check tone" state | Say it state that opens a mini Tone Mirror | Needs trustworthy tone verdicts | S | v1.1 (behind GT) | — |
| SP-08 | Azure pronunciation assessment (th-TH: word-level accuracy/fluency/completeness + unnamed phoneme scores only) | Only if the M1 spike shows it catches deliberately wrong-tone clips, and GT passes. Prosody, syllable scores and phoneme names are en-US only, so tone and vowel-length mistake types must come from our own pitch pipeline | Vendor added only with evidence | M | v1.1 (behind GT) | — |
| SP-09 | Live Tone Mirror | Line draws while you speak (≥30 pitch frames/s on mid-range Android) | Wow factor [LS] | M | v1.2 | — |
| SP-10 | Shadowing Studio | Sentence-by-sentence shadowing with speed ladder 0.7→1.0x | Fluency, prosody [LS] | M | v1.2 | — |
| SP-11 | Karaoke syllable highlight | Syllables highlight in sync with audio | Reading ↔ listening link | M | v1.2 | — |
| SP-12 | Shareable "Say it right" clips | Vertical video: attempt + native + tone graph + deep link | Free TikTok/LINE reach [MKT] | S | v1.2 | — |
| SP-13 | Hands-free drill mode | VAD auto-stop + auto-advance for walking practice [LS] | Commute use | M | v2 | — |

---

## 4. Converse / Role-play

| ID | Feature | Description | Why it matters | Effort | Release | Task |
|---|---|---|---|---|---|---|
| CO-01 ★ | **Scenes** | Turn-based AI role-play (STT → scene LLM with structured output → streamed TTS); illustrated character **disclosed as an AI character**; goal cards tick off live; **hint** from your deck; native-language **rescue**; slow-down; text fallback; **Report** on every reply | Voice practice converts to paid; nobody offers Thai [MKT]; EU AI Act transparency; store AI-content rules | L | MVP | T34 |
| CO-02 | Recap → cards | 3 fixes (self-correction prompts during the scene, explicit fixes in the recap), best-line replay, "add these phrases" | Mistakes feed the deck; answers "no memory" complaint [LS] | S | MVP | T34 |
| CO-03 | Target-language pinning + drift detector | Script check on every reply; regenerate once on drift | Models drift into English [LS] | S | MVP | T34 |
| CO-04 | Scene minute metering | Plus 30 min/month; free 3 lifetime tasters ≤3 min; upsell at the limit | Scenes are the heavy cost line | S | MVP | T34 |
| CO-05 | Launch Thai scenes | 4 above the line: taxi/Grab, street food ("no chilli"), pharmacy, dinner with your partner's parents | Segment 1 and 2 needs | M | MVP | T34 |
| CO-06 | Extra launch scenes | Market bargaining, condo landlord | Breadth | S | MVP·cut | T34 |
| CO-07 | 6 more Thai scenes | Hospital, immigration office, temple, massage shop, phone call, restaurant complaint | Breadth after launch | M | v1.1 | — |
| CO-08 | "Did you use it for real?" check-in | After a scene, a prompt to report real-world use | North-star instrumentation [LS] | S | v1.2 | — |
| CO-09 | Premium realtime scenes | Gemini Live / `gpt-realtime-2.1-mini` via ephemeral tokens, minute caps, context compression | Pro upsell [STK] | L | v2 | — |
| CO-10 | Tutor/community-authored scenes | Scene editor for tutors with QA | Long tail | L | Later | — |
| CO-11 | Video-call character | Avatar calls | Parity with Duolingo Max | XL | Later | — |

---

## 5. Teach (people teaching through the app)

| ID | Feature | Description | Why it matters | Effort | Release | Task |
|---|---|---|---|---|---|---|
| TE-01 | Decks you author and share | Create a deck; add caught phrases or **type a phrase in** (auto-enriched); edit, reorder, remove; share by link with **"made by"** attribution; **revoke**; recipients import an idempotent read-only copy; public titles pass a moderation filter; shared decks can be **reported** and taken down | Growth loop; the MVP test of the "teach" goal (any language) | M | MVP | T24, T31.B3, T38.B |
| TE-01b | Recipient progress (opt-in) | Recipients choose to share their progress on a deck; the creator sees "Learner 1…n": phrases started/mastered, last active | Teachers and partners see the effect; no personal data | S | MVP | T24, T31.B3 |
| TE-01c | Tutor beta pilot | 3–5 tutors from the waitlist's "I teach" segment use decks + progress with their adult students; explicit success metrics (05 B8) | Tests the teaching hypothesis before Tutor Lite | — | MVP (business) | — |
| TE-02 | Household + teach schema | `households`, `household_members`, `voice_gifts`, `classes`, `class_members`, `assignments` created at MVP | No migration pain later (judges' must-fix) | S | MVP | T17 |
| TE-03 ★ | **Household voice gifts** | Partner records **their own voice** onto any card after a consent screen for the person recorded; private, deletable; **never sent to AI, never voice-cloned, excluded from IP sold** | #1 segment's emotional hook + invite loop [MKT] | M | v1.1 | — |
| TE-04 | Household basics | Create/invite by link (free for 2; costs no AI), shared deck, phrase of the day, "Say it back" voice reply, reactions | Two users per household | M | v1.1 | — |
| TE-05 | Household plan | $99/yr up to 6; shared Plus entitlement resolved server-side | Revenue from the wedge | S | v1.1 | — |
| TE-06 | Tutor Lite | Class code, assign a deck, opt-in progress view; free ≤5 students | B2B2C seed | M | v1.2 | — |
| TE-07 | Teacher Studio | Assignments with due dates, per-word and per-tone mastery, role-play transcripts, CSV/PDF export | Second revenue line [LS] | XL | v2 (after G3 + legal review of provider terms) | — |
| TE-08 | AI Lesson Builder | CEFR-levelled lessons from a topic/text/photo; every item passes QA | Twee-style demand [LS] | L | v2 | — |
| TE-09 | Live Party Quiz | Kahoot-style rounds incl. tone-ID and "say it" | Classroom engagement [LS] | L | Later | — |
| TE-10 | Creator marketplace | 15–25% share, native-verified badges, ratings, strict QA | Platform play; Memrise's lesson [LS] | XL | Later | — |
| TE-11 | Hospitality English (B2B) | Thai UI, role tracks, manager dashboard, THB seats | Government training push [MKT] | XL | Later (2–3 manual pilots first) | — |

---

## 6. Engagement & Social

| ID | Feature | Description | Why it matters | Effort | Release | Task |
|---|---|---|---|---|---|---|
| EN-01 | Weekly Rhythm | Primary habit metric: days per week (default 5 of 7) | Avoids streak anxiety [LS] | S | MVP | T30, T31 |
| EN-02 | Optional streak | Earned freezes (not bought first), one-day repair, **pause (up to 14 days)** and **weekend mode** | Freezes cut churn [LS]; no streak anxiety | S | MVP | T30 |
| EN-03 | Reminders | ≤1 a day, timed from the FSRS due forecast, rotating templates with repeat penalty, quiet hours, no guilt copy; permission asked in context; **web users: opt-in daily email** | Habit without harassment [LS]; web beta retention | S | MVP | T30, T35.A, T36 |
| EN-04 | Feel kit | Card flight, badge count-up, springs, haptic vocabulary, percussive single-pitch earcons, reduced-motion variants | "Super interactive" at $0 AI cost | M | MVP | T15 |
| EN-05 | **No hearts, energy or leagues** | A product rule, enforced in review | Duolingo Energy backlash [MKT] | — | Always | AGENTS.md |
| EN-06 | Effort-verified milestones | "Ordered food with 4 of 5 tones right" | Rewards real effort [LS] | S | v1.1 | — |
| EN-07 | Weekly recap card + email | "You learned 23 phrases from your real life this week", shareable to LINE/IG/TikTok | Free distribution [MKT] | S | v1.1 | — |
| EN-08 | Affiliate codes | 20–30% of first-year revenue for micro-creators | Creator channel [MKT] | S | v1.1 | — |
| EN-09 | Home-screen widget | Phrase of the day with audio | Retention [MKT] | M | v1.2 | — |
| EN-10 | Shared rhythm + co-op goals | Household/friends "together: 300 reviews" | Social retention [LS] | M | v1.2 | — |
| EN-11 | Weekly quests | Small weekly goals | Variety | S | v1.2 | — |
| EN-12 | Learner dashboard | Retention curve, tone confusion radar, speaking minutes, phrases from real life | Competence motivation [LS] | M | v1.2 | — |
| EN-13 | Life Map | Stylised town whose lamps glow with mastery | Delight; cut from MVP as decoration | M | v1.2 | — |
| EN-14 | Server-timed push | Push from the server (MVP uses local notifications) | Reliability | S | v1.1 | — |
| EN-15 | Friend voice challenges | "Say this" challenges between friends | Social + speaking | M | v2 | — |
| EN-16 | Opt-in effort leagues | Grouped by effort, never by taps | Only if metrics justify | M | v2 | — |

---

## 7. Offline & Reliability

| ID | Feature | Description | Why it matters | Effort | Release | Task |
|---|---|---|---|---|---|---|
| OR-01 | Offline packs | Immutable pack JSON + MP3 manifest downloaded to device; progress, pause/resume, storage estimate, "offline ready" badge, LRU cap + pinning | Travellers; zero marginal TTS cost [MKT] | M | MVP | T29, T31 |
| OR-02 | Zero-network review | Review session and Tone Duel make **zero** network requests when the pack is downloaded (asserted in Playwright) | Reliability | S | MVP | T31, T32 |
| OR-03 | Local-first store + log-structured sync | Dexie (web) / expo-sqlite (native) behind one LocalStore port; append-only review log synced idempotently; **guests sync too** | Zero lost progress; web storage can be evicted | L | MVP | T16, T24, T28 |
| OR-04 | One AudioController | Single state machine owns every playback (translator, cards, scenes, Tone Duel) | Replaces 5 overlapping handles [FE] | M | MVP | T14, T25 |
| OR-05 | Content-addressed audio cache | R2/CDN server cache + client cache (Cache Storage / expo-file-system); never base64 in localStorage | Margin + latency [STK][FE] | M | MVP | T22, T25 |
| OR-06 | Stable error codes + friendly UI | Envelope with codes; inline errors with Retry; toasts; never raw provider text | Prototype leaks provider internals [BE] | S | MVP | T11, T17, T25 |
| OR-07 | Offline banner + queued sync | Offline is a state, not an error | Feel Contract | S | MVP | T28 |
| OR-08 | Persistent storage request (web) | `navigator.storage.persist()`; server sync regardless | iOS Safari eviction | S | MVP | T16 |
| OR-09 | Model registry + fallbacks | Capability × language × tier routing, effective-dated prices, one tested fallback per capability | Sunsets already broke prod once [QA] | M | MVP | T20, T21 |
| OR-10 | Nightly smoke / verify-models / evals | Open a GitHub issue on failure | Catch deprecations early | S | MVP | T24 |
| OR-11 | Backups + restore drill | Neon PITR; documented monthly restore test; "zero lost progress" SLO | Trust | S | MVP | T37 |
| OR-14 | Web PWA shell | Service worker: hashed app-shell precache, **offline cold start**, audio served read-only from the app's cache, no error caching, "update available" prompt; manifest with PNG/maskable/apple-touch icons; install guidance (Android prompt, iOS "Add to Home Screen") | The web beta is the first channel and targets travellers | M | MVP | T39 |
| OR-15 | Reliability ops | Uptime checks (API, CDN, site), Sentry alert routing, Renovate, maintenance calendar (SDK upgrades, Play target API, Xcode minimums), in-app incident notice | 99.5% SLO needs eyes on it | S | MVP | T37.B |
| OR-12 | App Attest / Play Integrity | Attest anonymous session creation on native | Guest-abuse hardening | M | v1.1 | — |
| OR-13 | Offline audio episodes | Pocket Drive offline | v2 | S | v2 | — |

---

## 8. Platform & Business

| ID | Feature | Description | Why it matters | Effort | Release | Task |
|---|---|---|---|---|---|---|
| PB-01 | Accounts | Anonymous first (after the 18+ answer); link Apple / Google / email OTP without losing any progress — Better Auth creates a new user id, so every row is moved and merged in one transaction (ADR 0006), including into an existing account; verified email stored as a second identifier | Sync, subscriptions, clean app transfer | M | MVP | T18, T36 |
| PB-02 | Subscriptions on 3 platforms | RevenueCat (App Store, Play, and the D11 web engine — Paddle as merchant of record or Stripe); entitlements mirrored by a webhook that maps every event type (refunds arrive as cancellations); lifecycle events captured server-side | Verified revenue [MKT] | M | MVP | T35 |
| PB-03 | Honest billing | Trial on annual only; our own 48 h reminder (push + email); manage-subscription links; no cancel dark patterns | Category's top complaint [MKT] | S | MVP | T35 |
| PB-04 | Founders lifetime | $149, web only, hard cap 200 via counter, flag | Early cash, advocates | S | MVP·cut | T35 |
| PB-05 | Paywall | Our own UI, remote-configured placements and goal-specific copy; shown only after the first win | Conversion without hurting delight | S | MVP | T35 |
| PB-06 | Guard pipeline | requestId → CORS → auth → rate limit → validation → quota → spend guard → handler → ledger → error mapper | Stops the open-proxy problem for good [BE] | L | MVP | T17–T19 |
| PB-07 | Spend guard | Daily budget; degrade at 80%, stop free at 100%, hard cap stops all; `AI_ENABLED` kill switch; owner alert | Budgets alert, they don't cap [BE] | M | MVP | T19 |
| PB-08 | Cost ledger + reports | `ai_calls` with list-price cost; daily cost email; `report:unit-economics` | Pricing decisions + buyer evidence | S | MVP | T19, T37 |
| PB-09 | Analytics | Typed PostHog events (no PII), cohorts, experiments, consent-aware | Everything a buyer asks for | M | MVP | T11, T36 |
| PB-10 | Monitoring | Sentry app + API with PII scrubbing; structured logs with requestId | Reliability | S | MVP | T17, T36 |
| PB-11 | Compliance | 18+ attestation first (+ store age signals) + 18+ store rating; AI-processing, voice and analytics consents; export; **in-app deletion** (+ web request page; web subscription cancel; Apple token revoke; anonymised retained records); legal pages (en + th); processor list with transfer basis; privacy manifest | Store rules 4.8, 5.1.1(v), 5.1.2(i); PDPA/GDPR | M | MVP | T18, T36, T38.B |
| PB-12 | Per-storefront link-out flag | US iOS link-out to web checkout behind a flag, default off | Legal flux (Supreme Court review from Oct 2026) [STK] | S | MVP | T35 |
| PB-13 | Waitlist + pricing survey | One-page waitlist with segment question + Van Westendorp (4 questions); double opt-in | Demand work from day 0 | S | P0 week | T06 |
| PB-14 | Landing page | Astro site: loop demo, tone demo, pricing from the plan catalog, FAQ, honest-billing promise, en/th | Conversion + trust | M | M10 (with store launch) | T38 |
| PB-15 | Programmatic SEO | "How to say X in Thai" (en) and Thai pages for English phrases; **native-verified items only**; hreflang, structured data | Durable organic channel [MKT] | M | M10 | T38 |
| PB-16 | Deep links + share cards | Universal/app links, deferred "save this phrase", OG images | Growth loops | S | M10 | T38 |
| PB-17 | Data-room export + transfer checklist | Automated monthly MRR/churn/cohorts/AI-cost export + P&L/SDE, CAC/payback by channel, support/refund stats; SBOM; license report; NOTICE + in-app acknowledgements | Sale readiness | S | MVP | T10, T37 |
| PB-21 | Help & feedback | In-app FAQ, support email, feedback form with prefilled diagnostics (app version, platform, locale, request ids) and optional screenshot; beta feedback prompts | Beta learning + support without a helpdesk | S | MVP | T24, T36.B1 |
| PB-22 | Admin CLI + report triage | Owner CLI with audit log: report status workflow, daily digest, entitlement grant/revoke, user lookup, share takedown, registry overrides, flags, invite codes; support/admin/triage runbooks | Operate without raw SQL; 72 h triage promise | M | MVP | T40 |
| PB-23 | Beta invite gate | Invite codes gate the web beta; waitlist id carried through the invite for analytics | Controlled beta; clean cohorts | S | MVP | T39, T40 |
| PB-24 | Prototype sunset | Move-over banner with Export + importer link, standalone export page that survives the redirect, self-unregistering service worker; redirect ≥4 weeks later | Existing prototype users keep their progress | S | MVP | T04, T41, T31.B1 |
| PB-25 | Learning-outcome report | True retention at due, calibration, mastered/week, tone change, Understood-rate change (01 §9.2) | Buyer evidence; experiment guardrails | S | MVP | T37.B |
| PB-18 | Trip Pass, top-ups, Household plan, Thai local pricing | Extra SKUs | Revenue breadth | S each | v1.1 | — |
| PB-19 | Pro tier | Realtime voice allowance | Heavy users | M | v2 | — |
| PB-20 | Tutor Pro / seats | Tutor and school billing | B2B2C | M | v2 | — |

---

## 9. Explicitly rejected or deferred indefinitely

| Idea | Decision | Reason |
|---|---|---|
| Hearts / energy / blocking mechanics | Never | Documented backlash; contradicts "forgiving" brand [MKT][LS] |
| Leagues at MVP | No (opt-in effort leagues v2 at most) | XP farming, streak anxiety [LS] |
| Showing an Azure word/syllable heatmap as Thai pronunciation feedback at MVP | No | Azure prosody (tone) scoring is en-US only; tonally wrong speech could show as correct |
| Melodic earcons (e.g. a "two-note rise" for correct) | Never | Pitch contours prime the wrong tone patterns in a tonal-language app |
| Voice cloning of partners/relatives | Never | Consent, trust, legal |
| Teen/school products | Not before legal review of provider terms | Gemini API under-18 terms [STK] |
| Inngest / AI Gateway / custom CMS at MVP | No | Vendor sprawl for a solo owner; Vercel Cron + CLI scripts + CSV review instead |
| Web admin UI at MVP | No (owner CLI, D44) | Smallest attack surface; a buyer or support hire can add one |
| PWA-first then Capacitor wrapper | No | Two build worlds, Mac dependency, weak iOS audio (04 §1). (The Expo web build still ships a proper service worker — OR-14) |
| Raw learner audio retention on the server | Never by default | Privacy; scores and transcripts only |
| ElevenLabs as a TTS vendor | **Adopted as a T08 blind-test candidate only**; no adapter unless it wins | Research recommends testing it; vendor count stays small otherwise |
| Device/browser TTS as a last-resort fallback | **Deferred to v1.1** (flagged "low quality", Tier-B languages offline only) | MVP returns cached audio or `SERVICE_PAUSED`; a robotic voice teaching tones would mislead |
| Khmer and Lao registry entries | **Adopted** as hidden (`status: 'hidden'`, tier C) in T11 | The Isan/Lao pack (LE-28) and later SE-Asian languages need no schema change |
| Streak pause / weekend mode | **Adopted** in T30 (EN-02) | Forgiving mechanics |
| Expo Codex plugin, skills and MCP | **Adopted:** skills copied into the repo for offline Codex runs; the remote MCP server is orchestrator-only | Codex runs without network |
| Cantonese tone system (`cantonese6`) | **Deferred** until a Cantonese course is considered after G3 | No Cantonese in the registry at launch |
