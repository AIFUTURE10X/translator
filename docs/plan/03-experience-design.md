# 03 · Experience design

What the app feels like, screen by screen, and the rules that make it "super interactive" without spending AI money. Everything here that Codex builds has an objectively testable form in a task brief; everything that can only be *felt* (haptics, audio quality, motion smoothness) is on an **owner device checklist** (05 §2.2) and never blocks a Codex task.

---

## 1. The Feel Contract

These ten rules are copied into `AGENTS.md` and enforced in review (Del, adopted by both judges).

1. **Respond within 100 ms.** Every tap gets visual feedback at once, plus a haptic where it's meaningful. Network work shows **inline stage text** ("Listening… Transcribing… Translating… Speaking…"), never a full-screen spinner.
2. **Text first, sound second, never blocked.** Text appears as soon as it exists; audio streams in behind it.
3. **Audio can always be interrupted.** Any new audio stops the old within 100 ms. One `AudioController` owns all playback.
4. **Target-language audio always wins.** Earcons wait for it to finish or are dropped; they never overlap it.
5. **Earcons are percussive and single-pitch.** They differ by timbre and rhythm, **never by pitch contour** (no rising "ding-ding"). A melodic contour primes the wrong tones in a tone-learning app.
6. **Celebrate effort, not taps.** Rewards come only from verified recall, speaking and completed goals.
7. **Mistakes are soft.** No red crosses on a first miss; the correct answer plays automatically.
8. **Speech recognition never blocks progress.** Every spoken answer has an "I said it" override and a non-voice path.
9. **Comfort settings are first-class:** reduced motion, haptics off, sounds off, large text — set in onboarding, respected everywhere.
10. **Offline is a state, not an error.** Calm banner; downloaded content works in full.

---

## 2. The core loop

```
          ┌──────────────── CATCH ─────────────────┐
          │ translate text / voice / photo / scene │
          │ → one tap "Learn this" (or swipe up)   │
          └───────────────────┬────────────────────┘
                              ▼
    ┌──── USE ─────┐    ┌──── KEEP ─────┐   enriched card: syllables, tone colours + glyphs,
    │ Scene built  │    │ card flies    │   ครับ/ค่ะ form, example, note, normal + slow audio,
    │ from YOUR    │    │ into the deck │   "caught Tue 14:20 · Food"
    │ deck         │    └──────┬────────┘
    └──────▲───────┘           ▼
           │           ┌── PRACTISE ────┐
           └───────────│ Daily session: │  FSRS-due items, exercise ladder,
       recap → Catch   │ Say it · Duel  │  one tone slot, one speaking moment
                       └────────────────┘
```

Translation is the daily reason to open the app; practice is what makes it worth paying for. The **north-star metric** — weekly learners who said at least one phrase they saved from real life — is the loop completing.

---

## 3. Information architecture

Four tabs, identical on iOS, Android and web (Expo Router `(tabs)`):

| Tab | Contents | Badge |
|---|---|---|
| **Translate** | Language bar, composer (text / hold-to-talk / camera), result card (with Report), history & favourites (sheet) | — |
| **Learn** | Target-language switcher, big **Start** button (Daily session), Weekly Rhythm ring, due forecast, packs catalogue, **My decks** (My phrases + your own decks + shared decks you imported) | Due count |
| **Speak** | Scenes (with minutes left), Tone Duel, "Say it" practice list | Taster scenes left (free) |
| **Me** | Plan & usage meters, account link, Comfort settings (incl. "can't listen right now", Tone Duel timer), language & form (ครับ/ค่ะ) or speaker gender, romanization options, notifications / email reminders, privacy (consents, export, delete), **Help & feedback**, legal, **acknowledgements**, **install the app** (web), app version | — |

Routes (Expo Router): `(tabs)/translate`, `(tabs)/learn`, `(tabs)/speak`, `(tabs)/me`, `onboarding/*`, `review/[sessionId]`, `deck/[id]`, `card/[itemId]`, `scene/[id]`, `scene/[id]/recap`, `tone-duel`, `paywall`, `settings/*` (incl. `acknowledgements`), `help`, `import/prototype`, `share/[token]`, `save` (deep link), `blocked` (age gate). Tab badges are set through a store (`useTabBadges`), never by editing the tab layout.

---

## 4. Key screens and flows

### 4.1 Translate

1. **Language bar:** `Auto ▾  ⇄  Thai ▾`. Tap opens a searchable sheet with recents on top. Swap uses the detected language and swaps the text. Detected-language chip ("Detected: English") under the source box.
2. **Composer:** text box with character counter; mic button (press-and-hold to talk, tap to toggle); camera button (sheet: Camera · Gallery · "What is this?").
3. **In progress:** inline stage text under the composer, skeleton result card, Stop button inline. The user can keep editing.
4. **Result card (large, emphasised):**
   - Translation in target script (learning font for Thai: Noto Sans Thai Looped).
   - Romanization row of **syllable chips**, each coloured by tone **with a contour glyph**; tap = hear the syllable, long-press = slow.
   - Form chip ("ครับ · polite, male") and register note when relevant.
   - Audio row: ▶ Play (streams; replay is instant) · 🐢 Slow · voice (female/male) · auto-play toggle.
   - Actions: **Learn this** (primary), ☆ favourite, copy, share, and **Report** in the overflow menu (wrong translation · offensive or harmful AI output · other).
   - Tier-B languages show romanization and glosses with an **"auto"** tag.
   - Mixed-direction text (Thai, romanization, an Arabic gloss) is wrapped in bidi isolates so each run keeps its direction.
5. **Errors:** inline card with a friendly message from the error code and **Retry**; never raw provider text; never `alert()`. The first AI call without the AI-processing permission opens the consent sheet (Google and OpenAI named), then retries.
6. **Offline:** calm banner "Offline · searching your phrases"; typing searches packs and saved cards.

### 4.2 Catch (Save & Learn)

- Tap **Learn this** or swipe the result card up → the card shrinks into a chip and flies along an arc to the Learn tab; badge ticks +1; toast "Caught · comes back tomorrow". The phrase lands in **My phrases** (the default deck); from there it can be added to any of your decks.
- Enrichment runs in the background; the card shows a shimmer until enriched; audio and romanization are always taken from the **target-language side** (reverse-direction bug fixed).
- Duplicates merge instead of multiplying. Free users see the paywall on the **51st** saved phrase ("Your deck is growing. Keep everything").

### 4.3 Daily session

- **Learn home:** one big **Start (5 min)** button; length chooser 2 / 5 / 10; Weekly Rhythm ring ("3 of 5 days this week"); due forecast.
- **Session:** a card stack. Exercise types per item state (recognise → produce): listen → meaning, script → meaning, meaning → script, tile builder, typed answer, **Say it**, Tone Duel round. The next item's audio is **prefetched** so there is no wait between cards.
- **Grading:** automatic from correctness, latency and hints; swipe right (Good) / left (Again) / up (Easy) on self-graded cards (buttons remain).
- **Summary:** "12 phrases stronger · you'll remember 42 next week"; rhythm ring fills; one suggestion ("Try the Pharmacy scene — it uses 4 of today's phrases").

### 4.4 Say it

| State | Shown when | Copy | Feedback |
|---|---|---|---|
| **Understood** | Normalised transcript matches the target or an accepted variant | "A Thai speaker would understand you." | Success haptic, "tock" earcon after audio |
| **Close** | Fuzzy match above the "close" threshold | "Almost — listen once and try again." | Warning haptic; target plays |
| **Not yet** | Below threshold | "Not yet. Hear it slowly, then try again." | Soft haptic; slow audio plays |
| **I said it** (override) | Learner taps the small link under any verdict | "Logged — we'll check it again soon." | Logged `override=true`; FSRS rating capped at Hard |

- Always shown: **Native · Mine · Both** replay (your recording stays in memory on the device; the server never stores it).
- For tonal languages at MVP, a neutral note: "Tones aren't scored yet — compare with the native audio." The state **"Right words, check tone"** appears only after gate GT (v1.1).
- Thresholds are calibrated from the M1 STT golden set (T08) and live in config.

### 4.5 Tone Duel

- 30-second rounds — the learner can **extend (×2) or turn off the timer** (WCAG 2.2.1), on the round screen or in Comfort settings. **Which tone?** — five big buttons, each a colour + contour glyph + name (mid, low, falling, high, rising). **Same or different?** — two clips. With "can't listen right now" on, Tone Duel explains it needs sound instead of starting.
- Items: tone-minimal pairs from **your deck** first (e.g. ใกล้/ไกล, ไม่/ไหม/ไหม้), then a curated list; several voices when available.
- Adapts difficulty to ~80% accuracy; on a miss both clips replay side by side; combo meter; confusion matrix ("you hear falling as high 40% of the time") feeds future rounds.

### 4.6 Scenes

1. **Intro card:** character illustration with a plain label **"AI character"** ("You're practising with an AI"), situation, 2–4 goal cards ("Get the price under 200 ฿", "Ask for no chilli"), 3 pre-taught phrases from your deck with audio.
2. **Turns:** hold to talk (or type); the character replies in Thai with streamed audio, romanization toggle and optional gloss; each reply has a small **Report** action. Buttons: **Hint** (suggests the phrase from your deck), **Rescue** (say it in your language, hear how to say it in Thai), **Slow down**.
3. **Goal cards tick live** with a spring and success haptic (earcon waits for the character's line to end).
4. **Corrections during the scene are prompts** ("Do you mean…? Try with ครับ") rather than silent recasts [LS].
5. **Recap:** 3 fixes, your best line (replayable on device), **"Add these phrases"** → cards with `source=scene`. Minutes left shown ("22 min left this month").

### 4.7 Paywall (soft, remote-configured)

- Shown **only where value is obvious:** after the onboarding first win; the 51st saved phrase; opening a locked pack; after the 3rd taster scene; on a quota wall; after a 7-day rhythm.
- **Never** mid-review, during audio, or after a mistake.
- Content: annual plan highlighted ("$5.83/mo · save 55%"), monthly shown, trial terms stated plainly, "We'll remind you 2 days before", restore purchases (native; the web shows "Manage subscription" instead), terms & privacy links. Copy varies by onboarding goal ("Talk with Nok's family by Songkran").
- **Web checkout:** a guest first links an account ("Save your progress first" — email code, Apple or Google) so access never depends on browser storage; EU/UK buyers tick the withdrawal-right acknowledgement. A billing problem shows a calm banner with the manage link, never a lock-out during the store's grace period.

### 4.8 Other flows

- **Decks (teach and organise):** Learn → My decks → **New deck** (title, description, "made by" name) → add phrases from My phrases, from a caught translation, or **type a phrase in** (it's enriched with romanization, tones and audio automatically) → edit, reorder (drag, or up/down on web), remove; **delete** a deck with Undo (cards stay).
- **Card actions:** card detail → **Edit** (your own phrases: text, meaning, notes), **Suspend**, **Delete** (Undo for 5 s), **Report** (wrong translation, wrong tone, bad audio, offensive, other).
- **Share a deck:** deck → Share → link (native share sheet); **Stop sharing** any time. The recipient opens `share/[token]` → preview (title, made by, sample phrases) → Import (idempotent) with an opt-in "Share my progress on this deck with its creator"; the creator sees "Learner 1…n" progress only for people who opted in. Anyone can **report** a shared deck from its preview.
- **Prototype import (every prototype user):** the old app's banner links to `import/prototype?from=prototype`; Me → "Import from the old app" → pick the exported JSON → summary "118 matched · 3 kept as your own phrases".
- **Account link:** "Keep your phrases safe" → Apple / Google / email code; all progress carries over to the linked account (even into an account that already has data on another device).
- **Delete account:** Me → Privacy → Delete → if an App Store / Play subscription is active, a warning that deleting doesn't cancel it + the store's manage link; a web subscription is cancelled automatically → confirm; completes in-app (store rule 5.1.1(v)). A web page (`/account/delete`) handles requests from people without the app.
- **Help & feedback:** Me → Help → short FAQ, email support, or send feedback with diagnostics already filled in (app version, device, request ids) and an optional screenshot. During the beta a one-question prompt appears after the 3rd session and on day 7 (never mid-session).
- **Web install and beta:** on the web, Me → "Install the app" (Android/desktop install prompt; iOS "Share → Add to Home Screen" steps); during the beta the web app asks for an invite code first.
- **Under 18:** the first onboarding question; "No" (or a store age signal saying under 18) → `blocked` screen with a respectful explanation; **nothing is stored or sent**.

---

## 5. Onboarding (≤90 seconds, ≤10 screens; every step after step 1 is an analytics event)

| # | Step | Detail | Time |
|---|---|---|---|
| 1 | **Are you 18 or older?** | Asked **first, before any server call or profile write** (store age signals checked beforehand where available). **Yes** → the anonymous session is created with the attestation. **No** → `blocked` screen (D06); nothing is stored or sent | 3 s |
| 2 | **What language is around you?** | Target language (Thai suggested first; the searchable list labels Tier-B languages "learn what you catch · auto") + native language from the device locale (editable); sets the UI language (en/th at launch) | 5 s |
| 3 | **Who are you learning for?** | Chips: my partner & family · living here · a trip · work · I teach. Sets pack order, featured scenes, paywall copy | 5 s |
| 4 | **Form step (only when the language needs it)** | Thai (politeness axis): two big cards **ครับ khráp** / **ค่ะ khâ** with audio, or skip — sets the form everywhere (no slash strings). Gendered Tier-B languages (Spanish, French, Arabic…): "How should sentences refer to you?" female / male / skip → `speaker_gender`. Other languages: skipped | 10 s |
| 5 | **Privacy choices** | **AI-processing permission:** "Translations, photos and practice are processed by Google (Gemini) and, as a backup, OpenAI" → Allow / Not now (Not now keeps packs and review; the sheet returns at the first AI feature). EU/EEA/UK: an **analytics opt-in** toggle (default off); elsewhere a disclosure line with an off switch | 5 s |
| 6 | **First win: say hello** | Thai: hear สวัสดีครับ/ค่ะ in your form (pack audio, tone-coloured chips), hold the mic, say it → **Say it** verdict ("A Thai speaker would understand you"), success haptic; the card flies into My phrases. **Tier B:** "Hello" translated into your language → Say it → card. **English for a Thai speaker:** English starter audio if available, else the Tier-B path. Voice consent shown here, before recording | 30 s |
| 7 | **First Catch** | "What do you need to say this week?" Suggestions by goal ("Not spicy, please", "Where's the pharmacy?"); translate one → card flight | 20 s |
| 8 | **Rhythm + Comfort** | "5 minutes, 5 days a week?"; one Comfort card (large text, reduced motion, haptics, sounds, "can't listen right now"); notification permission asked **here** on native, with the reason; on the web an opt-in daily email reminder | 10 s |
| 9 | **Save progress (optional)** | Apple / Google / email; skip keeps you a guest (still synced) | 5 s |
| 10 | **Soft paywall** | Annual trial with reminder promise; dismiss → Learn home | 5 s |

**Placement at MVP** is self-reported (goal + "Read the script? Yes / Later") and FSRS adapts quickly. The adaptive placement test (Elo → IRT) is v2 (LE-25). Learners can add or switch target languages later from the Learn tab.

---

## 6. "Super interactive", concretely

### 6.1 Zero-wait audio (the techniques)

| Technique | Effect | Where |
|---|---|---|
| Unlock/resume the AudioContext synchronously inside the tap, before any `await` | No iOS autoplay block | `packages/audio` + platform adapter (T13, T25) |
| Text first; audio streams NDJSON PCM and starts before generation finishes | Speech starts <1.2 s p50 fresh | T22, T25 |
| 200 ms jitter pre-buffer | No gaps on flaky networks | T13 |
| Content-addressed cache (server R2/CDN + device cache) | Replays and pack audio <300 ms | T22, T25 |
| Pre-rendered **slow** rendition | Slow audio without pitch shift | T29 |
| Prefetch the next card's audio during a session | Zero wait between cards | T31 |
| One AudioController (idle → loading → streaming → playing → error) | New audio interrupts old within 100 ms; Stop always visible while playing | T14 |

### 6.2 Latency budgets

| Interaction | Budget | Verified by |
|---|---|---|
| Tap → visual response | <100 ms | Device checklist; component tests assert synchronous state change |
| Next exercise rendered | <150 ms (audio prefetched) | Playwright timing on web; device checklist |
| Text translation | p50 <1.2 s, p95 <2.5 s from `sin1` | Ledger latency + staging measurement |
| First audio (fresh / cached) | p50 <1.2 s / <300 ms | Ledger + device checklist |
| Say it verdict | <2 s | Staging measurement |
| Scene turn (end of speech → character audio starts) | p50 <2.5 s | Ledger per-stage timings |
| Cold start (mid-range Android) | <2.5 s | Device checklist |

### 6.3 Micro-interaction catalogue (`packages/ui/feedback`, one `FeelEvent` API)

| FeelEvent | Visual (Reanimated) | Haptic (native; no-op on web) | Earcon (percussive, single pitch) |
|---|---|---|---|
| `tap` | Scale 0.97, spring back (≤120 ms) | none (avoid fatigue) | none |
| `select` (chip, syllable) | Chip lifts | `selection` | none (the syllable audio plays) |
| `mic_press` / `mic_release` | Mic grows + live level ring / collapses into a waveform thumbnail | `impact(Medium)` / `impact(Light)` | none (keeps the recording clean) |
| `result_arrived` | Text fades up word by word (40 ms stagger, cap 400 ms) | none | none |
| `catch` | Arc flight to the Learn tab, badge +1 | `impact(Light)` → `notification(Success)` | soft "pop" |
| `correct` | Card tilts and slides off right | `notification(Success)` | "tock" (woodblock) |
| `close` / `tone_issue` | Amber underline on the syllable; card stays | `notification(Warning)` | none |
| `wrong` | Gentle shake (6 px, 2 cycles); correct answer revealed and played | `impact(Soft)` | none (target audio plays instead) |
| `goal_met` (Scene) | Goal chip fills; burst of 6 confetti (not a shower) | `notification(Success)` | "tock", after the character's line ends |
| `session_complete` | Summary counts up; rhythm ring fills | `notification(Success)` | same-pitch triple chime |
| `undo_available` | Snackbar with Undo (5 s) | `selection` | none |
| `offline` / `error` | Calm banner / inline card with Retry | none | none |

Every `FeelEvent` has a haptic, sound, motion **and reduced-motion** mapping; a unit test fails if any is missing (T15). Haptic budget: ≤1 per 150 ms (except the v1.1 Tone Mirror tick cascade).

### 6.4 Motion system

- Tokens: `instant` 80 ms, `quick` 160 ms, `base` 240 ms, `slow` 360 ms. Springs: `snappy` (damping 20, stiffness 300) for UI; `gentle` (damping 15, stiffness 120) for celebrations.
- Motion explains where things come from and go (Catch flies to Learn). No motion ever delays input. Celebrations <900 ms and skippable by tap.
- **Reduced motion** (OS setting or Comfort): flights → cross-fades ≤150 ms; shakes → colour pulses; no confetti.

### 6.5 Haptics vocabulary

| Haptic | Meaning |
|---|---|
| `selection` | "I noticed" |
| `impact(Light/Medium)` | physical action |
| `notification(Success)` | achievement |
| `notification(Warning)` | look again |
| `impact(Soft)` | wrong, gently |

Global toggle in Comfort. Web: visuals only (Android Chrome may use `navigator.vibrate`; iOS web has none).

### 6.6 Sound design (built for tonal languages)

- **Palette:** 5 short percussive, **single-pitch** sounds — woodblock "tock", soft pop, paper swish, low thud, same-pitch triple chime. Generated by a script and verified by a test that measures a flat pitch (±50 cents) across each earcon (T15).
- **Priority:** target-language audio always wins (the AudioController drops or delays earcons).
- **Defaults:** muted when the device is on silent; "Sounds" toggle in Comfort.
- **Never:** melodic rises/falls, pitch-glide "success" sounds, or earcons over speech.

---

## 7. Gamification rules

| Rule | Detail |
|---|---|
| **Weekly Rhythm is primary** | Days-per-week goal (default 5 of 7). Shown as a ring on Learn. |
| **Daily streak is optional** | Off by default for users who pick "no streaks"; freezes are **earned** by completing a Daily session on a rhythm day (bought only as a fallback in v1.x); one missed day can be repaired once; **pause** for up to 14 days (holiday, illness) and **weekend mode** never break it. |
| **No hearts, no energy, no blocking** | Ever. Review is never paywalled for free users — including in the hard-paywall test arm (which gates Scenes, extra packs and saves beyond 20 only). |
| **No leagues at MVP** | Opt-in, effort-grouped leagues are a v2 experiment at most. |
| **Rewards from effort** | Milestones tied to real skill ("First scene without rescue"); no XP for tapping. |
| **Notifications** | ≤1 a day; timed from the FSRS due forecast; rotating templates with repeat penalty; quiet hours; no guilt copy ("4 phrases are ready for a 2-minute review" — never "your streak is dying"). |
| **Social first through the household** (v1.1) | Voice gifts, shared rhythm (opt-in), co-op goals. |

---

## 8. Accessibility

- **Contrast ≥4.5:1** for all text/background token pairs (unit-tested; fixes the prototype's 2.86:1 white-on-#FF6B00 [FE]). Primary accent darkened or paired with dark text.
- **Tone colour always comes with a contour glyph**, and screen readers announce the tone name ("sà, low tone"). Colour is never the only carrier of meaning.
- **Learning font:** Noto Sans Thai **Looped** for learning text (loopless fonts are harder for learners); per-script font stacks from the language registry.
- **Large-text mode** (Comfort) honours OS dynamic type; layouts reflow without truncation at 200%.
- **Zoom allowed** on web (no `user-scalable=no` [FE]); targets ≥44 pt; visible focus rings; full keyboard paths on web.
- Every control labelled; results and status use `aria-live` / accessibility announcements; tabs use tablist semantics; the auto-play switch has a name [FE].
- **Every exercise has a non-voice path** (tiles or typing) for users who can't speak aloud, **and a non-audio path** ("can't listen right now" in Comfort: no listening exercises, no auto-play, Tone Duel explains it needs sound).
- **Timing is adjustable:** Tone Duel's 30-second timer can be extended ×2 or turned off (WCAG 2.2.1); no other timed interaction exists.
- **Mixed-direction text** (Thai script, Latin romanization, an Arabic gloss) is wrapped in Unicode bidi isolates (`BidiText`), so each run keeps its direction.
- axe (web) reports no serious/critical issues on core flows; **VoiceOver/TalkBack walkthroughs of onboarding, a Daily session, Tone Duel and the paywall** are on the device checklists (DC2–DC4).

---

## 9. UI localisation, RTL and scripts

- **i18next + expo-localization**; UI locales at launch: **en** and **th**; strings live in **one namespace file per feature** (`locales/<lang>/<feature>.json`, so parallel work never edits the same file); a pseudo-locale and a **`pseudo-rtl`** locale for layout testing; ICU plurals. An ESLint rule forbids literal strings in `apps/app/src/features/**`; a key lint fails on missing `th` keys.
- The **UI locale** (from native language) is separate from the **target language**; explanations and hints come in the learner's native language (LLM-generated for non-UI locales, labelled "auto").
- **Every piece of user or model text** carries `lang` and `dir` from the language registry (`dir="auto"` fallback). Arabic output renders RTL [FE]. App chrome stays LTR at launch (no RTL UI locale yet); the layout uses logical start/end properties, and that claim is **tested**: a `forceRTL` snapshot test (T15.B) and a `pseudo-rtl` overflow check on core screens (T37.A).
- **Fonts per script** from the registry (Thai looped for learning, system UI font for chrome; CJK glyph selection via `lang`).

---

## 10. Tone-marked romanisation

### 10.1 Thai: `th-tmr` (our own documented scheme)

A Paiboon-style, fully tone- and length-marked scheme that we document and own (avoids licensing a publisher's scheme name; D16). RTGS is offered as a toggle (`th-rtgs`), and "script only" hides romanization.

| Tone | Diacritic | Example | Colour token | Glyph (contour) | Screen-reader name |
|---|---|---|---|---|---|
| Mid | none | *maa* | `tone.th.mid` | flat line, mid height | "mid tone" |
| Low | grave | *màa* | `tone.th.low` | flat line, low | "low tone" |
| Falling | circumflex | *mâa* | `tone.th.falling` | rise then fall | "falling tone" |
| High | acute | *máa* | `tone.th.high` | rising to high | "high tone" |
| Rising | caron | *mǎa* | `tone.th.rising` | dip then rise | "rising tone" |

Rules: long vowels doubled (*aa, ii, uu*); aspirated **kh / ph / th** vs unaspirated **k / p / t**; **bp** for ป and **dt** for ต; syllables hyphenated (*sà-wàt-dii khráp*). The scheme is specified in `packages/core/src/romanization/th-tmr.md` and enforced by `content:lint` (every Thai syllable has exactly one tone and a diacritic consistent with it; the rule-based tone calculator must agree or the item is flagged).

### 10.2 Other languages

| Language | Default scheme | Tones shown |
|---|---|---|
| Mandarin | pinyin with tone marks | 4 + neutral (colours + glyphs, same system) |
| Vietnamese | native script (Latin with diacritics) | 6 tones coloured in v2 |
| Japanese | Hepburn | pitch accent not shown |
| Korean | Revised Romanization | — |
| Others (Tier B) | LLM romanization labelled "auto" where the script is non-Latin | — |

Tonal colours and glyphs are defined per tone system in the language registry, so the same components serve Thai now and Mandarin/Vietnamese later.

---

## 11. Copy voice

- Warm, plain, second person. No guilt, no shame, no exclamation spam.
- Errors say what happened and what to do: "We couldn't reach the translator. Check your connection and tap Retry." Never provider names, stack traces or codes in the UI (codes appear only in a "details" row for support).
- Billing copy is explicit: price, period, trial end date, how to cancel.
- Thai UI strings are written by a native reviewer, not machine-translated, before launch.
