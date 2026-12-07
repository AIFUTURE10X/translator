# 04 · Architecture

The technical design for the rebuild. Task briefs in `codex/tasks/` reference sections of this document by number (e.g. "04 §5.3"). **Every model ID, price and SDK version below is "verify at build time"**: it lives in the model registry / price table / pinned lockfile, never in business logic. Sources checked on 2026-09-29 are cited inline where a critic verified them.

---

## 1. Platform decision

### 1.1 Decision

**One Expo (React Native) universal codebase for iOS, Android and web**, in a **new private pnpm + Turborepo monorepo**. Backend: **Hono API on Vercel Pro, region `sin1`**, Neon Postgres, Better Auth, RevenueCat (with the web billing engine chosen in D11). A separate **Astro site** handles the waitlist, landing page, programmatic SEO, share previews and the web account-deletion page.

**Release order:** web **paid beta** first (a link, invite-gated, web checkout, captured email) → TestFlight / Play testing **during** the beta → **public store launch at least 4–6 weeks after the web beta opens and only after gate G1**, via **EAS cloud builds and EAS Submit**.

### 1.2 Why (the deciding reasons are concrete)

| Reason | Detail |
|---|---|
| **No Mac** | The owner is on Windows 11. EAS Build/Submit compile, sign and upload iOS in the cloud [STK]. Capacitor iOS needs Xcode or macOS CI and hand-managed signing. |
| **Audio and mic are the product** | Streamed TTS, speak-to-answer, later live pitch, background audio, push. iOS web is weakest exactly there (autoplay blocks, MediaRecorder format problems already broken in the prototype [FE], limited background audio, no haptics, evictable storage). (Home Screen web apps do work in the EU — Apple reversed its 2024 plan; that is not a reason.) |
| **One revenue system** | `react-native-purchases` runs on iOS, Android and web (≥9.7.6) with shared entitlements, producing the verified store revenue a buyer asks for [STK]. |
| **One UI codebase** | A solo owner cannot maintain a web UI now and a native UI later ("build the UI twice"). |
| **Codex fit** | Expo ships first-party agent support: a Codex plugin (`codex plugin add expo@openai-curated`), skills, and a remote MCP server [STK]. Sandboxed Codex runs use the **skills offline** (snapshot in `docs/vendor/expo/`); the remote MCP server needs network and an Expo login, so only the orchestrator uses it (T01 records this). |
| **Keep web-first go-to-market** | The same codebase exports to web on day one (with a service worker, T39); web checkout captures email; SEO lives on the Astro site [MKT]. |

**About App Store guideline 4.2** ("repackaged website"): the research presents it as a decisive Capacitor risk. It is overstated — a functional Capacitor app with native plugins usually passes review. We **do not** rely on that argument; the reasons above decide it.

**Rejected:** web PWA only (no store presence, weak iOS audio); PWA now + Capacitor later (two build worlds + Mac dependency); web UI now + native later (UI built twice); Flutter (no code sharing with the TypeScript API, weak web); separate Swift/Kotlin apps (three codebases).

### 1.3 Hard gate G0: the audio spike (before product code depends on it)

Must pass on the **owner's real iPhone and a mid-range Android** (task T07):

1. Streamed NDJSON PCM plays through `react-native-audio-api` (with its **prebuilt FFmpeg disabled**, §13) with `expo/fetch` streaming bodies: first audio <1 s on LAN, no audible gaps (200–250 ms jitter buffer), Stop ≤100 ms, replay without a request.
2. PCM microphone capture → 16 kHz mono WAV accepted by the STT provider.
3. (Informational for v1.1) ≥30 pitch frames per second on mid-range Android.

**Pre-agreed fallbacks (they do not reopen the platform decision):**
- **Fallback A — unary cached MP3 on native:** first play of dynamic text waits for a whole MP3 (+1–2 s once); web keeps streaming. Most learning audio is pre-rendered anyway.
- **Fallback B — Expo DOM component** (`'use dom'`) hosting the existing Web Audio player inside a WebView, started by the user's tap.
- **Reopen the platform decision only if iOS fails both fallbacks.**

### 1.4 Platform matrix

| Capability | Web (Expo web / react-native-web) | iOS / Android (Expo dev & production builds) |
|---|---|---|
| Streamed TTS | `packages/audio` Player (the prototype's `streaming-audio.js` ported, **logic unchanged**) on `window.AudioContext`; `fetch` streams | Same Player on `react-native-audio-api` AudioContext (FFmpeg disabled); `expo/fetch` for streaming bodies (plain RN fetch has no ReadableStream; verify) |
| Cached audio | `HTMLAudioElement` (preservesPitch) from Cache Storage bucket `sayloop-audio-v1` (written only by `AudioCache`) | `expo-audio` from a file in `expo-file-system` |
| Slow speech | Separate pre-rendered **slow** rendition; live rate 0.8–1.2x only | Same |
| Microphone | AudioWorklet PCM → our own 16 kHz mono WAV encoder (MediaRecorder container problems disappear) | `react-native-audio-api` recorder **or** `expo-audio`'s PCM stream (`useAudioStream`; float32/int16, configurable sample rate) — ADR 0002 picks one → same JS WAV encoder |
| Local store | IndexedDB via **Dexie** | `expo-sqlite` via Drizzle |
| Offline shell | **Service worker** (T39): hashed app-shell precache, offline cold start, update prompt, manifest + PNG/maskable/apple-touch icons | Bundled in the binary |
| Word segmentation | Not needed on client | **Hermes lacks `Intl.Segmenter` (verify)** → tokens always computed on the server and stored on items |
| Payments | `react-native-purchases` web mode (≥9.7.6) on the D11 engine; **account linked before any web purchase**; restore hidden (customer portal instead) | App Store / Play IAP via `react-native-purchases` |
| Reminders | Opt-in **email** reminders (T35.A cron); web push later | Local notifications (`expo-notifications`) at MVP; server push v1.1 |
| Auth session | httpOnly cookie scoped to the parent domain | Better Auth Expo plugin; `expo-secure-store` |
| Haptics | no-op (optional `navigator.vibrate` on Android Chrome) | `expo-haptics` |
| Persistence safety | `navigator.storage.persist()` requested; **server sync for everyone, guests included** | SQLite + file system; server sync |
| Performance | Lighthouse budget (web export is heavier than the prototype's ~50 KB page) | Cold start <2.5 s on mid-range Android |

---

## 2. Stack

Versions are pinned at scaffold time (T10) and marked verify.

| Layer | Choice | Notes |
|---|---|---|
| Monorepo | pnpm workspaces + Turborepo, TypeScript strict | Node 24 LTS **≥24.3** (`.nvmrc`, `engines`), `packageManager` pinned (corepack); `.gitattributes` forces LF; scope **`@repo/*`**; `onlyBuiltDependencies` allow-list; turbo telemetry and daemon off |
| App | Expo SDK per **D43** (SDK 57 is current stable with RN 0.86 / React 19.2; **SDK 58** beta was announced 2026-09-15 with RN 0.88 and breaking changes — UIScene lifecycle, async `File.write()`, expo-router restructuring, R8 on by default — so start on 58 if stable at T10, else schedule an SDK 58 upgrade task before TestFlight/store builds; verify), Expo Router, React 19, Reanimated, Gesture Handler, TanStack Query, Zustand, i18next + expo-localization, expo-haptics | Development builds (not Expo Go) |
| Audio | `@repo/audio` (Player, AudioController, NDJSON reader, WAV codec, resampler), `react-native-audio-api` (native, **`disableFFmpeg: true`** and `disableStaticExternalLibs: true` in its Expo config plugin — we stream PCM from our API, record PCM/WAV and play URLs through `expo-audio`, so the FFmpeg decoders aren't needed), `expo-audio` | Proven in T07 with FFmpeg disabled |
| API | Hono on Vercel (Node runtime, Fluid compute, `sin1`); zero-config Hono entry **`src/index.ts` (default export)**; local runner `src/dev-server.ts` (`@hono/node-server`); Hono RPC typed client (chained, auto-registered routes) | **Vercel Pro** for every commercial deployment (Hobby is non-commercial) [STK] |
| Database | Neon Postgres (Singapore), Drizzle ORM **0.45.x** + drizzle-kit 0.31.x (pinned; 1.0 is RC), **`neon-serverless` WebSocket Pool** (interactive transactions; never `neon-http`), **PGlite in tests** | Branch per preview deployment |
| Auth | Better Auth (self-hosted): anonymous, email OTP, Apple, Google, Expo plugin | No per-user fees [STK]; a link **creates a new user id** — we merge (§10) |
| Payments | RevenueCat (App Store, Play, and the web engine chosen in **D11**: Paddle Billing (merchant of record) via RevenueCat, Stripe Billing + Managed Payments (eligible countries only), or RevenueCat Billing on Stripe + Stripe Tax) | RevenueCat free to $2.5K MTR, then 1% [STK] |
| Storage/CDN | Cloudflare R2 + custom CDN domain via `@repo/storage` (ObjectStore, AudioEncoder, `audioKey`, presigned URLs) | Zero egress; shared by API and content CLI |
| Rate limits / counters | Upstash Redis (Singapore) via REST | Fails **closed** if config is missing in production |
| Jobs | **None at MVP**: Vercel Cron routes + CLI scripts (`pnpm content:*`, `pnpm admin`) | Add a queue only when a durable multi-step job is truly needed |
| Email | Resend | OTP codes, trial/renewal/habit reminders, daily cost report, report digest, waitlist double opt-in |
| Monitoring / analytics | Sentry (RN + Hono), PostHog (events, flags, experiments; autocapture and replay **off**) | PII scrubbed |
| Bot protection | Cloudflare Turnstile (web guests, waitlist, public report/delete forms) | App Attest / Play Integrity in v1.1 |
| Landing & SEO | Astro (`apps/site`) on Vercel **Pro** (commercial from the waitlist on) | Built from published, native-verified content |
| Tests | Vitest, fast-check, MSW, jest-expo + React Native Testing Library, Playwright (Chromium + WebKit) + `@axe-core/playwright`, Maestro (EAS Workflows on the **Starter** plan, gates only), k6 | See §15 |
| Vendors for AI | **Gemini** (primary), **OpenAI** (cross-vendor fallback for translate, vision, enrich/scene and STT; content judge), the ADR-0004 **fallback TTS vendor** (OpenAI or Azure), **Groq only if** `gpt-transcribe` fails the Thai CER threshold (ADR 0003) | ElevenLabs is a blind-test candidate only |

---

## 3. Monorepo layout

New private repo (working folder `C:\Projects\sayloop`; renaming later changes nothing in code).

```
sayloop/
  AGENTS.md                         # codex/AGENTS.md from this plan
  package.json  pnpm-workspace.yaml  turbo.json  tsconfig.base.json  renovate.json  NOTICE.md (generated)
  .nvmrc  .gitattributes  .editorconfig  .env.example  .gitignore (with !.env.example)
  license-allowlist.json  license-exceptions.json (server-only LGPL / excluded native binaries, justified)
  .github/workflows/  ci.yml  nightly.yml  release.yml  uptime.yml
  scripts/                          # Node scripts only (Windows + Linux): verify.mjs, verify-task.mjs, check-scope-overlap.mjs,
                                    #   check-env-names.mjs, check-licenses.mjs, licenses-notices.mjs, sbom.mjs, turbo.mjs,
                                    #   smoke-deploy.mjs, legal-render.mjs, report-*.mjs, store-screenshots.mjs, codex-task.ps1
  docs/
    adr/0001-platform-expo-universal.md … 0008-expo-sdk.md (one per spike + major decision)
    tasks/                          # copies of codex/tasks briefs (long names) + per-run split files Txx.A.md …
    codex/task-result.schema.json  codex/sandbox.md
    reference/prototype/*.txt       # read-only prototype sources for porting (never imported, outside test globs)
    vendor/expo/                    # offline Expo docs + Codex skills snapshot
    runbooks/ deploy spend-spike provider-outage model-deprecation key-rotation restore store-rejection incident
              support admin reports-triage maintenance performance (.md)
    legal/facts.yaml  privacy.md  terms.md  ai-disclosure.md  subscription-terms.md  (+ th versions)
    transfer-checklist.md  progress.md  analytics.md
  apps/
    app/                            # Expo Router universal app (@repo/app)
      app/                          # routes: (tabs)/translate|learn|speak|me, onboarding/*, review/[sessionId], deck/[id],
                                    #   card/[itemId], scene/[id], scene/[id]/recap, tone-duel, paywall, settings/*, help,
                                    #   import/prototype, share/[token], save, blocked
      src/features/*                # thin UI + feature stores (Zustand); logic lives in packages
      src/platform/                 # *.web.ts / *.native.ts: audioContext, fetchStream, recorder, clipPlayer, audioCache,
                                    #   localStore (+ migrations/), secureStore, haptics, notifications, purchases, analytics,
                                    #   ageSignals, turnstile
      src/pwa/                      # service worker template + registration (web)
      src/stores/badges.ts          # useTabBadges (features set counts; the tab layout never changes)
      e2e/  .maestro/  app.config.ts  eas.json  scripts/build-sw.mjs
    api/                            # Hono (@repo/api)
      src/index.ts (Vercel entry, default export)  src/dev-server.ts  src/server-e2e.ts
      src/app.ts  src/routes/<name>.route.ts (auto-registered → gitignored _generated.ts)  src/middleware/*
      src/services/*  src/ports/*  src/deps/<port>.ts (one factory per port)  src/admin/* (owner CLI)
      test/factories/<feature>.ts  test/e2e-seeds/<feature>.ts
    site/                           # Astro (@repo/site): waitlist (T06), landing + SEO + share + delete pages (T38)
  packages/
    core/        # @repo/core — pure TS, takes `now`: brand, languages registry (voices), zod model + API contracts, errors,
                 # plans (+ variants), analytics schemas, legal constants, moderation, srs (FSRS, cardIdFor, foldLogs),
                 # deck logic (dedupeKeyFor, applyAliases), exercise engine, session composer, rhythm/streak, reminders,
                 # matcher, rng, romanization (th-tmr), Thai tone calculator, tone-duel, pack upgrade, prototype importer
    audio/       # @repo/audio — Player (ported), AudioController, NDJSON reader, WAV codec, resampler
    ai/          # @repo/ai — ports, adapters, middleware, registry (+ sunsets, voice map), prices, fakes, fixtures, evals
    storage/     # @repo/storage — ObjectStore (R2, memory), AudioEncoder (server-only), audioKey
    db/          # @repo/db — Drizzle schema + migrations, USER_OWNED_TABLES / RETAINED_ANONYMISED_TABLES, PGlite helper
    content/     # @repo/content — sources (YAML), pipeline CLI, golden sets, audio review
    ui/          # @repo/ui — tokens (AA), tone palette + glyphs, fonts, motion, FeelEvent map, earcons, primitives, BidiText
    i18n/        # @repo/i18n — locales/<lang>/<feature>.json (en, th), generated index, pseudo + pseudo-rtl, key lint
    config/      # @repo/config — eslint, prettier, tsconfig, vitest presets
  spikes/        # throwaway M1 spike code (audio, evals, auth-billing); never imported by apps
```

**Design principles for Codex:** logic lives in `packages/*`, verifiable by Vitest on Windows. Apps stay thin; device-only code sits behind small ports in `apps/app/src/platform/` with fakes. **Shared hot files are generated, never hand-edited** (route index, i18n index, test factories, e2e seeds, tab badges, LocalStore collections declared once) so parallel Codex runs in the same package don't conflict.

---

## 4. Data model (language-neutral)

Postgres schema in `@repo/db` (Drizzle is the source of truth). Zod mirrors in `@repo/core` define API and client shapes. Client stores (Dexie / SQLite) hold only user-owned and downloaded subsets.

### 4.1 Language registry (code, not a table)

`packages/core/src/languages.ts`, served at `GET /v1/languages` (cacheable 1 h). Per entry:

| Field | Example (Thai) |
|---|---|
| `code` (BCP-47) | `th` (fixes the prototype's `fil` inconsistency [BE]) |
| `nameEn`, `nameNative` | Thai, ไทย |
| `script` (ISO 15924), `dir` | `Thai`, `ltr` (Arabic `rtl`) |
| `tier` | `A` (Thai), `B` (other 16 translation languages), `C` (incl. hidden `km`, `lo`) |
| `toneSystem` | `thai5` (also `mandarin4n`, `viet6`, `none`) with tone ids, colour tokens, glyph ids |
| `romanization` | `{ default: 'th-tmr', schemes: ['th-tmr','th-rtgs'] }` |
| `politeness` | `{ axis: 'speakerForm', forms: ['khrap','kha'] }`; Romance languages: `{ axis: 'register' }` + `grammaticalGender: true` (needs the learner's `speaker_gender`) |
| `voices` | provider-neutral `[{ id: 'female-1', gender: 'female' }, { id: 'male-1', gender: 'male' }]` (the AI registry maps ids to provider voices) |
| `fonts` | `{ ui: system, learning: 'Noto Sans Thai Looped' }` |
| `uiLocale` | `true` for en, th |
| `status` | `hidden` / `beta` / `launched` |

Which **providers** support which language lives in the **model registry** (§6), not here.

### 4.2 Content and decks

| Table | Key fields | Notes |
|---|---|---|
| `concepts` | `id`, `gloss_en`, `category`, `cefr`, `sort_order`, `notes` | Language-neutral spine; the prototype's 121 phrases seed it [LRN] |
| `items` | `id` (ULID, **stable, never text-derived**), `concept_id?`, `lang`, `kind` (word/phrase/sentence/line), `text`, `variants` jsonb `[{form, register, speaker_gender, text}]`, `romanization` jsonb, `syllables` jsonb `[{text, rom, tone}]`, `tokens` jsonb, `usage_note`, `culture_note`, `origin` (system/user/teacher/gift/scene), `owner_id?`, **`dedupe_key?`** (user items: sha256 of `lang|normalised text`; partial unique per owner), `verification` (`auto` / `ai_checked` / `native_verified`), `reviewer_id?`, `second_reviewer_id?`, `reviewed_at?`, `qa` jsonb, `version`, `status`, `updated_at`, `deleted_at?` | Content fixes bump `version` without touching progress |
| `item_aliases` | `user_id`, `alias_id`, `canonical_id`, `created_at` | Written when the server merges duplicate user items (§4.3.1) |
| `glosses` | `item_id`, `native_lang`, `text`, `verification` | "auto" when machine-made |
| `audio_assets` | `hash` PK, `provider`, `model`, `voice`, `locale`, `style` (normal/slow), `text_norm`, `r2_key`, `mime`, `duration_ms`, `bytes`, **`audio_verified_at?`, `audio_reviewer_id?`**, `pitch_ref_key?` (v1.1) | Content-addressed (§8); verified packs need every clip audio-verified |
| `item_audio` | `item_id`, `variant_key`, `voice`, `style`, `audio_hash` | |
| `decks` | `id`, `owner_type` (system/user/household/class), `owner_id`, `target_lang`, `title` jsonb, `description?`, **`made_by?`** (display name ≤40), `level`, `kind` (`pack`/`user`/`user_default`/`shared`/`class`/`mission`), `visibility` (private/link/class/public), `version`, `share_token?`, **`share_revoked_at?`**, `updated_at`, `deleted_at?` | One `user_default` deck ("My phrases") per user, created with the user |
| `deck_items` | `deck_id`, `item_id`, `position`, `updated_at`, `deleted_at?` | Authored order preserved (fixes reversed order [LRN]) |
| `deck_imports` | `id`, `deck_id` (recipient copy), `source_deck_id`, `recipient_user_id`, **`share_progress`** (default false), `created_at` | Opt-in recipient progress for deck owners (teaching seed) |
| `scenes` | `id`, `lang`, `cefr`, `persona` jsonb, `goals` jsonb, `target_item_ids`, `politeness`, `max_turns`, `version`, `verification` | |
| `content_releases` | `lang`, `version`, `manifest_key`, `checksum`, `published_at` | Immutable offline packs |

### 4.3 Learner state (always separate from content)

| Table | Key fields |
|---|---|
| Better Auth tables (generated) | `user`, `session`, `account`, `verification` (+ `is_anonymous`) |
| `user_extras` | `user_id` PK, `second_email`, `second_email_verified`, `last_active_at` |
| `learner_profiles` | `user_id`, `native_lang`, `ui_lang`, `goal` (partner/living/trip/work/teach), `speaker_form` (khrap/kha/none), **`speaker_gender?`**, `romanization_pref`, `show_script`, `daily_goal_min`, `rhythm_days_per_week`, `streak_enabled`, **`streak_paused_until?`**, `target_retention`, `timezone`, `reminder_time`, **`reminder_email`**, `comfort` jsonb (largeText, reduceMotion, haptics, sounds, **audioAllowed**, **duelTimer**), `age_attested_at` |
| `user_languages` | `user_id`, `target_lang`, `level_est`, `daily_new_limit`, `active` |
| `cards` | **PK `(user_id, id)`** with `id = cardIdFor(item_id, skill)`, `item_id`, `skill` (recognize/recall/listen/speak/tone), FSRS fields, `suspended`, `favorite`, `source` (pack/translate/scene/share/gift/import/manual), `updated_at`, `deleted_at` · unique (`user_id`,`item_id`,`skill`) |
| `review_logs` | `id` (client ULID) PK, `user_id`, `card_id`, `client_card_id?`, `item_id`, `skill`, `rating` 1–4, `exercise_type`, `correct`, `auto`, `override`, `latency_ms`, `hints`, `reviewed_at` (client), `received_at`, `device_id` · **append-only, idempotent** |
| `translations` (history) | `id` (= `translationId`), `user_id`, `mode`, `source_lang`, `target_lang`, `source_text`, `target_text`, `romanization`, `detected_lang`, `saved_item_id?`, `favorite`, `created_at`, `deleted_at` · retention per user (default 90 days) |
| `attempts` | `id`, `user_id`, `item_id?`, `kind` (say/tone/scene_turn), `transcript` (nulled after 90 days), `verdict`, `scores` jsonb, `created_at` · **no audio** |
| `mistakes` | `id`, `user_id`, `item_id?`, `type`, `detail` (nulled after 180 days), `source`, `created_at` |
| `daily_activity` | `user_id`, `local_date`, `minutes`, `reviews`, `speaking_s`, `rhythm_met`, `freeze_used`, `freeze_earned` |
| `scene_sessions` | `id`, `user_id`, `scene_id`, `turns` jsonb (**text only**, 30 days), `goals_met`, `seconds`, `cost_micros_list`, `created_at` |
| `tone_stats` | `user_id`, `lang`, `confusion` jsonb (5×5 for Thai), `updated_at` |

#### 4.3.1 Identity rules (two devices, one learner)

- **Cards:** `cardIdFor(itemId, skill)` is deterministic (`@repo/core`), so every device of a user computes the same card id; the card PK is `(user_id, id)`.
- **User items:** created with a client ULID **and** a `dedupe_key`. When a push (or an account merge) brings a second live item with the same `(owner, dedupe_key)`, the server keeps the canonical item (earliest `created_at`, tie by id), writes `item_aliases`, re-points `deck_items`, `translations.saved_item_id`, cards (recomputed ids) and logs (`client_card_id` keeps the original), and refolds the affected cards. Pull returns the aliases; the client applies them (`applyAliases`) before flushing more logs.
- **Account linking:** Better Auth creates a new user and deletes the anonymous one; `onLinkAccount` runs `mergeUserData(from, to)` in one transaction using each table's strategy in `USER_OWNED_TABLES` (§4.6), then the client calls RevenueCat `logIn(newUserId)`.

### 4.4 Together / Teach (schema created at MVP; features v1.1+)

| Table | Key fields |
|---|---|
| `households`, `household_members` | `id`, `owner_id`, `name`, `plan?` / `household_id`, `user_id`, `role`, `joined_at` |
| `voice_gifts` | `id`, `from_user_id`, `household_id`, `item_id`, `asset_key` (private R2, versioned bucket or nightly backup when shipped in v1.1), `speaker_consent_version`, `created_at`, `heard_at?`, `deleted_at?` · never sent to AI, never cloned, excluded from IP sold |
| `classes`, `class_members`, `assignments` | `id`, `owner_id`, `name`, `target_lang`, `join_code` / `class_id`, `user_id`, `role` / `class_id`, `deck_id?`, `scene_id?`, `due_at` |

### 4.5 Commerce and operations

| Table | Purpose / key fields |
|---|---|
| `entitlements` | `user_id`, `entitlement` (plus/founder/household/trip/pro), `product_id`, `store` (app_store/play_store/web/manual), `active_until`, `will_renew`, **`billing_issue`**, `trial_reminded_at?`, `renewal_reminded_at?`, `updated_at` — mirrored from RevenueCat (or `manual` via the admin CLI); the client's claim is never trusted |
| `revenuecat_events` | `event_id` PK, `type`, `body` jsonb, `subject_hash`, `received_at` (idempotency; retained anonymised) |
| `product_caps` | `product_id`, `cap`, `sold` (Founders ≤200) |
| `ai_calls` (cost ledger) | `request_id`, `user_id?`, `subject_hash`, `device_id?`, `capability`, `provider`, `model`, `units_in`, `units_out`, `unit_type`, **`cost_micros_list`**, `price_row_id`, `cache_hit`, `fallback_depth`, `latency_ms`, `status`, `created_at` — **the buyer-facing cost evidence**; retained anonymised |
| `model_registry_overrides` | `capability`, `lang`, `tier`, `priority`, `provider`, `model`, `params` jsonb, `enabled` (admin CLI) |
| `reports` | `id`, `user_id?`, `target_type` (item/translation/scene_turn/share), `target_id`, `target_version?`, `snapshot?` (reply text for scene turns), `kind` (wrong_translation/wrong_tone/bad_audio/offensive/**ai_output_offensive**/other), `text`, `status` (new/triaged/fixed/wontfix/duplicate), `resolution_note`, `content_patch_ref`, `created_at`, `triaged_at` |
| `feedback` | `id`, `user_id`, `category`, `message`, `diagnostics` jsonb (app version, platform, locale, request ids), `attachment_key?`, `created_at` |
| `consents` | `user_id?`, `subject_hash`, `kind` (**ai_processing**/voice_processing/analytics/marketing/reminder_email/partner_voice), `version`, `granted_at`, `revoked_at?` · append-only; retained anonymised as proof |
| `admin_actions` | `id`, `actor`, `action`, `target`, `params` jsonb, `created_at` (every admin CLI mutation) |
| `beta_invites` | `code` PK, `max_uses`, `uses`, `expires_at`, `note` |
| `app_flags` | `key` PK (`scenes_unreviewed`, `plan_variant`, `beta_gate`, `beta_feedback_prompts`, `incident_notice`, `founders_enabled`), `value` jsonb, `updated_at` |
| `devices` | `id`, `user_id`, `platform`, `app_version`, `push_token?` |

Quota counters live in Redis (`q:{user}:{capability}:{period}`); Postgres keeps the ledger.

### 4.6 Deletion categories

- **`USER_OWNED_TABLES`** (`@repo/db`): every table with a user reference that **cascades** on user deletion — each with its **merge strategy** for account linking: `move` (default), `keep_target_merge_fields` (learner_profiles), `sum_by_key` (daily_activity by local_date; tone_stats by lang), `cards_merge` (keep target row, move logs, refold), `logs_ignore_conflicts` (review_logs), `items_dedupe` (alias on `dedupe_key`), `default_deck_merge`.
- **`RETAINED_ANONYMISED_TABLES`**: `ai_calls`, `revenuecat_events`, `consents`, `reports`, `admin_actions` — foreign key `ON DELETE SET NULL`; on deletion `user_id` is nulled, `subject_hash = HMAC(SUBJECT_HASH_SECRET, user_id)` kept, free-text columns nulled. Retention periods come from `docs/legal/facts.yaml` (defaults: billing events 7 years, consent proofs 3 years after withdrawal, ledger 3 years — **verify with the accountant/counsel**).

---

## 5. API surface and the request pipeline

### 5.1 Endpoints (all under `api.<domain>/v1`)

```
POST /session/anonymous          {ageAttested:true} required · web: Turnstile (+ x-beta-token when beta_gate) · native: platform header · per-IP limit
ALL  /auth/*                     Better Auth: email OTP, Apple, Google, link (→ merge), sign-out
GET  /languages                  registry (cache 1 h)
GET  /config/public              {betaGate, incidentNotice?, minAppVersion?} (cache 60 s)
POST /beta/redeem                {code} → beta token (public, Turnstile)
POST /translate                  {text≤2000, from|'auto', to, register?, speakerForm?, speakerGender?} → TranslationResult (+translationId)
POST /translate/voice            audio/wav 16 kHz mono ≤60 s ≤2 MB (magic bytes) → {transcript, ...TranslationResult}
POST /translate/image            image/jpeg|png|webp ≤1.5 MB (magic bytes), mode=ocr|describe → VisionResult (one model call)
POST /tts                        {text≤500, lang, voice (registry id), style normal|slow, stream?} → {url} on hit | NDJSON → {done:true,url}
POST /enrich                     {translationId | text+lang(+gloss) for manual phrases} → ItemDraft (tokens, syllables, tones, variants, notes, glosses, dedupeKey)
POST /say-it                     wav ≤15 s + {itemId|referenceText, lang} → SayItResult (audio never stored)
POST /scenes/:id/start           plan check (free: 3 lifetime tasters ≤180 s) → {sessionId, intro, goals, preteach}
POST /scenes/:sessionId/turn     wav|text → {turnIndex, transcript, reply, romanization, gloss, correctionPrompt, goalsMet[], hint, audio, ended?}
POST /scenes/:sessionId/end      → recap {fixes≤3, suggestedPhrases, goalsMet}
GET  /billing/config             {foundersAvailable, foundersRemaining, linkoutStorefronts, trialDays, webPurchaseRequiresAccount, euWithdrawalNotice, manageUrls}
GET  /content/manifest?lang=     current release manifest (packs + audio on CDN)
POST /sync/push · GET /sync/pull?cursor=   logs, upserts, tombstones for SYNC_TABLES; pull returns changes, aliases, foldVersion
     Deck CRUD is offline-first through sync: create/rename/describe/delete a user deck (decks rows), add/remove/reorder items
     (deck_items rows), card favourite/suspend/delete (cards rows), user item edits (items rows); server validates ownership,
     limits (≤50 decks, ≤2,000 items/deck), lengths; "My phrases" (user_default) exists from session creation
POST /decks/:id/share · DELETE /decks/:id/share (revoke) · GET /decks/:id/progress (owner; opted-in recipients only)
GET  /share/:token (public preview: title, made by, lang, count, sample; no ids) · POST /share/:token/report (public, Turnstile)
POST /decks/import/:token        idempotent read-only copy + deck_imports row (shareProgress opt-in, default off)
GET  /me · PATCH /me/profile · POST /me/email · POST /me/email/verify (second verified email)
GET  /me/usage · GET /me/export (→ presigned URL to a private archive) · DELETE /me
POST /account/delete-request · POST /account/delete-confirm   (web deletion page for Play; email OTP)
POST /consents · POST /reports · POST /feedback
POST /webhooks/revenuecat
GET  /cron/daily-cost · /cron/trial-reminders · /cron/renewal-reminders · /cron/reminders · /cron/retention-purge · /cron/report-digest  (CRON_SECRET)
GET  /health · GET /health/ready   (ready lists *names* of missing config; never values)
```

Admin operations are **not** HTTP routes at MVP: the owner CLI (`pnpm admin …`, T40) runs against the database with an audit log (D44).

### 5.2 Envelope and error codes

- Success `{ok: true, data}`; failure `{ok: false, error: {code, requestId, retryAfter?, upgrade?}}`. The client maps `code` → localized friendly text. Provider text and stack traces **never** leave the server [BE].
- Codes (`packages/core/src/errors.ts`): `UNAUTHENTICATED` 401, `FORBIDDEN` 403 (incl. missing consent), `NOT_FOUND` 404, `INVALID_INPUT` 400, `UNSUPPORTED_LANGUAGE` 400, `INPUT_TOO_LARGE` 413, `UNSUPPORTED_MEDIA` 415, `CONTENT_BLOCKED` 422 (incl. moderation of public titles), `RATE_LIMITED` 429, `QUOTA_EXCEEDED` 429 (with an `upgrade` hint), `PROVIDER_BUSY` 503, `SERVICE_PAUSED` 503, `INTERNAL` 500.
- NDJSON TTS wire format is **kept from the prototype**: lines `{"audioBase64": "...", "sampleRate": 24000}`, terminal `{"done": true, "url": "..."}` or `{"error": "<CODE>"}`.

### 5.3 Pipeline (Hono middleware; order fixed and tested)

| # | Step | Behaviour |
|---|---|---|
| 1 | `requestId` | Accept/generate `x-request-id`; attach to logs, Sentry, ledger |
| 2 | `cors` | Allowlist (`APP_ORIGINS`): app, site, preview origins. No `*` |
| 3 | `auth` | Resolve session (bearer on native, cookie on web). Every AI route requires a session, even anonymous |
| 4 | `rateLimit` | Upstash sliding windows per user **and** per IP; `Retry-After`; **fails closed** if Redis config is missing in production |
| 5 | `consent` | `ai_processing` for every AI route; plus `voice_processing` for audio input — else `FORBIDDEN` (Apple 5.1.2(i): disclose and get permission before sharing personal data with third-party AI) |
| 6 | `validate` | zod: languages are registry enums and are **never interpolated from client strings** into prompts; media type by **magic bytes**; size caps |
| 7 | `quota` | Per-capability counter vs the plan (+ `plan_variant`) from `entitlements`; **cache hits don't consume quota** |
| 8 | `spendGuard` | `AI_ENABLED` kill switch; daily spend state (§9.3) |
| 9 | handler | Calls `@repo/ai` services |
| 10 | `ledger` | Writes `ai_calls` rows via `waitUntil` (never delays the response) |
| 11 | `errorMapper` | Any error → stable code; original to Sentry |

An **authorization-matrix test** enumerates every route (from the generated `ROUTE_META`) and asserts that user A can never read or write user B's data, that consent-gated routes reject users without consent, and that a new route without an owner check fails CI.

---

## 6. AI provider ports and the model registry (`@repo/ai`)

### 6.1 Ports (zod input/output schemas live in `@repo/core`)

```ts
interface Translator          { translate(i: TranslateInput, ctx): Promise<TranslationResult> }   // structured
interface Enricher            { enrich(i: EnrichInput, ctx): Promise<ItemDraft> }
interface VisionReader        { read(i: { image, mime, mode: 'ocr'|'describe', from, to, nativeLang }, ctx): Promise<VisionResult> } // ONE call
interface SpeechSynth         { synth(i: TtsInput, ctx): Promise<AudioClip>; stream(i: TtsInput, ctx): AsyncIterable<PcmChunk> }
interface Transcriber         { transcribe(i: { wav, langHint }, ctx): Promise<Transcript> }
interface SceneTutor          { turn(i: SceneTurnInput, ctx): Promise<SceneTurn> }                  // structured, language-pinned
interface ContentJudge        { review(i: JudgeInput, ctx): Promise<JudgeResult> }                  // DIFFERENT vendor from generator
interface PronunciationScorer { score(i: { wav, reference, locale }, ctx): Promise<PronunciationScore> } // v1.1, behind GT
interface RealtimeTokens      { mint(i, ctx): Promise<EphemeralToken> }                              // v2
```

### 6.2 Middleware (wraps every adapter call, in order)

1. `withTimeout` — 15 s unary; streams: 8 s to first chunk, 55 s total (as the prototype).
2. `withRetry` — **one** jittered retry on 429/503, unary only. Streams never retry.
3. `withFallback` — walks the registry chain; ledger records `fallback_depth`.
4. `withBreaker` — per-provider circuit breaker, state in Redis (memory fake in tests).
5. `withCache` — translation memo; TTS content-address check.
6. `withLedger` — units + list-price cost from the effective-dated price table.
7. `withTracing` — request ID + per-stage timings.

**Adapter safety rules:** structured output only then zod validation; handle `finishReason`/`blockReason` → `CONTENT_BLOCKED`; user and OCR text only in a delimited data block; output sanity checks (target script present; length ratio bounds) — failing twice → `PROVIDER_BUSY`; keys only in headers (`x-goog-api-key`, `Authorization`), never in URLs. Adapters are thin `fetch` clients; the prototype's SSE parser (`lib/tts-stream.ts`) is reused for Gemini streaming. Vercel AI SDK may be used *inside* an adapter but never leaks into ports.

### 6.3 Registry defaults (code default `packages/ai/src/registry.ts`, overridable by DB table or env) — **all IDs verify**

Routing key: **(capability, language, tier)** where tier ∈ `guest | free | plus | degraded`. Choices are confirmed by the M1 bake-off (T08, ADRs 0003–0005). **Every capability has a fallback from a different vendor** (D13, R14).

| Capability | Primary | Cross-vendor fallback (tested) | Notes |
|---|---|---|---|
| translate | **`gemini-3.5-flash-lite`** (thinking `minimal`, its default) | `gpt-6-luna` (OpenAI) | `gemini-3.1-flash-lite` is a bake-off candidate only: Google lists its **shutdown on 2027-05-07** with 3.5 Flash-Lite as the replacement (ai.google.dev/gemini-api/docs/deprecations) |
| enrich / explain / scene tutor | `gemini-3.8-flash`, low thinking | `gpt-5.4-mini` (OpenAI) | Static prompt prefix first for implicit caching [STK] |
| vision (OCR+translate, describe) | **`gemini-3.5-flash-lite`** | an OpenAI vision-capable model (e.g. `gpt-5.4-mini`; verify image input) | One call replaces today's two [BE] |
| tts (th) | `gemini-3.8-flash-tts` | Blind-test winner (ADR 0004): Azure Neural (`th-TH-Premwadee`/`Niwat`, or HD `th-TH-Krit:MAI-Voice-2`/`th-TH-Nattapong:MAI-Voice-2`) **or** `gpt-4o-mini-tts` | **Never** `gemini-3.8-flash-lite-tts` for Thai (no Thai support [STK][LS]); a **capability-matrix test** enforces it |
| tts (other langs) | `gemini-3.8-flash-lite-tts` where the language is supported | the **same fallback TTS vendor** as Thai (it serves every language it supports) | Cheaper per minute |
| tts (guest; free/guest in degraded) | **cached only** | — | Free fresh TTS is capped at 20 s/day (§9.2) |
| stt | `gemini-3.5-transcribe` (GA, th-TH; language hint field **unverified** — T08 confirms it or uses vocabulary biasing with the reference text) | **`gpt-transcribe`** ($0.0045/min; replaces the `gpt-4o-*-transcribe` family removed 2027-02-26 — Thai support must pass the CER bar in T08), else Groq `whisper-large-v3-turbo` | Only 16 kHz WAV from our recorder |
| content judge | `gpt-5.4-mini` (OpenAI) | — | **Different vendor from the Gemini generator** |
| back-translation check | OpenAI translate | — | Different vendor from the generator (§7.1) |
| pronunciation (v1.1, only after GT) | Azure Pronunciation Assessment th-TH (word-level + unnamed phoneme scores only) + our pitch contour | STT intelligibility | Azure prosody and phoneme names are en-US only; tone/vowel-length mistake types must come from our own pitch pipeline [LS] |
| realtime (v2, Pro) | `gemini-3.8-live` | **`gpt-realtime-2.1-mini`** | `gpt-realtime-mini` / `gpt-realtime` are deprecated (shutdown 2027-01-20); ephemeral tokens, context compression, minute caps [STK] |

Registry rows carry an optional **`sunsetAt`** (announced shutdown). Exceptions to the cross-vendor rule must be documented in `packages/ai/src/support.ts` and `docs/runbooks/provider-outage.md`.

### 6.4 Price table (effective-dated; `packages/ai/src/prices.ts`) — **all values verify**

| Row | 2026 introductory | From 2027-01-01 (budget on this) |
|---|---|---|
| Gemini **3.5 Flash-Lite** (per 1M in/out) | $0.30 / $2.50 | $0.30 / $2.50 (no doubling listed) |
| Gemini 3.1 Flash-Lite (candidate; sunset 2027-05-07) | $0.25 / $1.50 | $0.25 / $1.50 |
| Gemini 3.8 Flash | $0.75 / $3.75 | $1.50 / $7.50 |
| Gemini 3.8 Flash TTS (audio) | ≈$0.0135/min | ≈$0.027/min (Batch API supported at ~50% off for pre-rendering — verify) |
| Gemini 3.5 Transcribe | ≈$0.005/min | ≈$0.005/min (verify) |
| gpt-6-luna | $0.10 / $0.50 | (verify) |
| **gpt-transcribe** | $0.0045/min | (verify) |
| gpt-4o-mini-tts | $0.60 / 1M text in, $12 / 1M audio out | (verify) |
| Azure Neural TTS | **confirm in the Azure calculator** (the pricing page loads rates dynamically; research quoted ~$16 / 1M chars) | Neural HD **$22 / 1M chars** (Microsoft, from March 2026) |
| gpt-realtime-2.1-mini (v2) | $10 in / $20 out per 1M audio tokens | (verify) |

The ledger always records **list** price; reports show cost at the 2027 rows even during 2026.

### 6.5 Model lifecycle guardrails

- `pnpm smoke:live` (nightly) calls every enabled registry row with a tiny input.
- `pnpm ai:verify-models` (nightly) checks every registry model ID against the provider's model list **and fails when an enabled row's announced shutdown (`sunsetAt`) is within 180 days**, naming the replacement to evaluate. The orchestrator updates `sunsetAt` from the providers' deprecation pages monthly (`model-deprecation.md`).
- `pnpm eval` (nightly sample; full on registry/prompt change) runs golden sets for **translate, enrich, vision, scenes and STT** with thresholds from ADRs 0003–0005.
- Any failure opens a GitHub issue. This catches sunsets like fb9afc4 (Groq Maverick removal broke production [QA]).
- A model switch is **a registry row change backed by an eval run**, never a code change.
- **Production keys live in a separate Google Cloud project** with lowered quotas; rotate keys within the same project (a new project may lose model access). Codex worktrees never contain any real key.

---

## 7. Content pipeline and QA

### 7.1 Pipeline (`@repo/content`, CLI; run by owner/orchestrator with real keys, tested by Codex with fakes)

```
sources/concepts/*.yaml ─► content:import-legacy (121 legacy phrases → concepts + Thai items; fixes known issues)
                         ─► content:generate (LLM drafts: realisations per form, th-tmr romanization, syllables+tones, tokens, glosses, notes)
                         ─► content:check (tone calculator vs LLM tone labels; particle vs form; script present;
                                           BACK-TRANSLATION by a different vendor, chrF vs gloss → flag)
                         ─► content:judge (OpenAI judge: correctness, naturalness, register, level fit) → flags
                         ─► content:lint (schema, stable IDs, no '/', no personal names, tone marks consistent, audio present,
                                          no provisional tone list, no open review disagreement, clips audio-verified…)
                         ─► content:review:export → CSV/Sheets → native reviewer marks verified/fixed → content:review:import
                                (reviewer_id, reviewed_at; IP assignment on file; a deterministic 10% sample goes to the SECOND
                                 reviewer; disagreement → review_disagreement flag blocks publish)
                         ─► content:audio (batch TTS: normal + slow × 2 voices → MP3 → R2 by hash; idempotent)
                         ─► content:audio:review:export/import (native reviewer listens to EVERY clip → audio_verified;
                                bad clips get a pinned alternative in audio-overrides.yaml and are re-rendered)
                         ─► content:publish (immutable pack JSON + audio manifest + checksum → R2 + content_releases row)
```

**No custom CMS at MVP.** Only `native_verified` items with audio-verified clips can appear in a "verified" pack, in SEO pages, or carry the verified badge. A user `bad_audio` report → `pnpm admin reports:rerender-audio` → re-render + re-review (T40).

### 7.2 Known prototype content fixes (T29) [LRN]

Remove "My name is Phil"; split "ครับ/ค่ะ" into form variants (no slash ever reaches TTS); "มีการจอง" → idiomatic "จองไว้แล้ว"; teach ขอ… / ช่วย…หน่อย instead of formal กรุณา for everyday "please"; re-romanize everything in `th-tmr` (ใกล้ *glâi* vs ไกล *glai*; ไม่ / ไหม / ไหม้ distinct); fix inconsistent ตรง, ท้อง, ที่.

### 7.3 MVP content budget

| Content | Amount | Above/below cut line |
|---|---|---|
| Thai items, native-verified, with audio (normal+slow, 2 voices) | **≥300** (launch requirement) → **~400 target** | 300 above; 300→400 below |
| Packs | Survival, Everyday, Food & drinks, Transport, Hotel, Health & emergency, Shopping & market, Social basics (re-reviewed) + **Partner & Family / Meeting the family, Condo & landlord, Immigration & 90-day report, Pharmacy & clinic, Grab & directions** | New packs above the line |
| Audio clips to review | ~300 items × 2 voices × 2 styles ≈ **1,200 clips** (≈1,600 at 400 items) | Above (≈2–3 reviewer hours per 100 items) |
| Scenes | 4 (taxi/Grab, street food, pharmacy, dinner with partner's parents) + 2 (market, condo landlord) | 4 above; 2 below |
| Thai tone-calculator golden list | 50 words (native-reviewed; provisional list allowed until reviewers start) | Above |
| Tone Duel curated minimal pairs | ≥40 pairs/sets (Codex drafts marked `needs_review`) | Above |
| English starter for Thai speakers | ~80 items | Below (flag) |

Reviewer throughput is on the critical path (05 §3.1): 2 freelance Thai reviewers, IP assignment signed before the first file; budget in 05 §9.

### 7.4 Language readiness checklist (promotion to Tier A)

A language becomes Tier A only when **all** pass:
1. Registry entry complete (script, dir, tone system, romanization scheme with lint rules, politeness/gender rules, voices, fonts checked in a screenshot test).
2. **TTS:** a registry row supports the locale (capability matrix), a cross-vendor fallback exists, and both pass a blind native-speaker test for normal and slow styles.
3. **STT:** CER/WER on a 50-clip golden set at or below threshold, with the verified language-hint mechanism.
4. **Pronunciation:** an assessment route exists, or the feature is labelled "beta" (intelligibility only).
5. **Translation:** ≥200-item golden set meets chrF + LLM-judge thresholds in both directions with English.
6. **Content:** ≥300 A1 items across situations, native-verified with provenance (10% second-reviewed), audio pre-generated **and audio-verified**, `content:lint` clean.
7. **UI** (if also a UI locale): i18n keys complete, store metadata and legal documents localised.
8. **Economics:** ledger projection keeps typical Plus AI cost within budget at the language's TTS/STT prices.
9. **Gate:** G3 passed (for any language after Thai and English).

---

## 8. Audio pipeline and caching

1. **Content address:** `sha256(provider|model|voice|locale|style|speedTag|normalize(text))` → `tts/v1/<hash>.mp3` in R2, served from `cdn.<domain>` with `Cache-Control: public, max-age=31536000, immutable` (`@repo/storage` `audioKey`). The key uses the model that **actually produced** the audio.
2. **Format:** MP3, mono, 48 kbps (~6 KB per second of speech). **Gemini TTS returns only PCM (L16, 24 kHz mono when streaming), WAV, mu-law or A-law — no MP3/Opus and no speed parameter** (slow speech is a style prompt), so Gemini routes always go through our server-side `AudioEncoder` (a LAME-based encoder; LGPL allowed **server-only** via `license-exceptions.json`; GPL/AGPL never). OpenAI (`gpt-4o-mini-tts`) and Azure can return MP3 directly — request it.
3. **Curated content is pre-rendered** by `content:audio` (Batch API where supported, ~50% off): normal + slow × 2 voices, then **native per-clip review** (§7.1). ~400 items ≈ 70 minutes of audio ≈ a few dollars one-time [STK]. Output rights per provider are recorded in **ADR 0007** (can we store, redistribute and sell pre-rendered TTS audio?) — until counsel accepts it, the plan calls this a "pre-rendered TTS audio library", not owned recordings.
4. **Dynamic text is streamed, then tee'd:** on a cache miss `/v1/tts {stream:true}` streams NDJSON PCM (prototype wire format) while collecting PCM server-side. **Only if the stream completes** is it encoded and uploaded **exactly once**; the final line is `{done:true, url}`. An interrupted stream is **never** cached.
5. **Translation memo:** Redis, key `sha256(normText|from|to|register|form|modelVersion)`, 30-day TTL; clients keep a small LRU memo.
6. **Client cache (`AudioCache` port):** native `expo-file-system` dir `audio/<hash>.mp3`; web Cache Storage bucket `sayloop-audio-v1` (the **service worker only reads** it — T39). LRU cap 200 MB by default, quota errors handled (`StorageFullError`), packs pinned while marked offline. **Never base64 in localStorage** [FE][LRN][QA].
7. **Player + controller:** one `AudioController` state machine (`idle → loading → streaming → playing → error`) owns every playback in the app, replacing the prototype's five overlapping handles [FE]. Earcon requests go through it so target audio always wins.
8. **v1.1:** pitch reference contour extracted at pre-render time (`pitch_ref_key`) so Tone Mirror costs $0 and works offline.

---

## 9. Quotas, rate limits and spend circuit breakers

### 9.1 Hard input caps (validated before any provider call)

| Input | Cap |
|---|---|
| Translate text | 2,000 characters |
| TTS text | 500 characters per call |
| Voice translate | 60 s WAV, ≤2 MB |
| Say it / scene turn audio | 15 s WAV |
| Image | ≤1.5 MB after client downscale to 1600 px JPEG q0.8; jpeg/png/webp by magic bytes |
| Feedback screenshot | ≤1 MB JPEG |
| Any body | < Vercel's 4.5 MB limit (requests **and** responses — exports go through a presigned URL) |
| Voices | registry voice ids only |

### 9.2 Plan catalog (`packages/core/src/plans.ts`; only provider-billed work — cache misses — counts)

| Capability | Guest | Free | Plus / Founder |
|---|---|---|---|
| Text translations | 10/day | 25/day | 2,000/month (burst 200/day) |
| Voice + photo translations | 2/day | 5/day | 300/month |
| Fresh TTS (cache misses) | **0 — cached audio only** (link an account to hear new phrases) | **20 s/day** | 45 min/month |
| Say it checks | 3/day | 10/day | 400/month |
| Enrichment (saves) | counts toward 50 saved phrases | 50 saved phrases total | fair use 300/month |
| Scenes | none | **3 taster scenes, lifetime**, ≤3 min each | **30 min/month** (top-ups v1.1) |
| Review, Tone Duel, cached pack audio | unlimited | unlimited | unlimited |
| Packs | Survival | Survival + 1 of choice | all |

**Plan variants** (server flag `plan_variant`, config only): `hard_paywall` (free: Survival pack only, 20 saved phrases, no taster scenes; review, Tone Duel and the translator unchanged) and the **cost-fallback ladder** `fallback_1` (free fresh TTS 0) → `fallback_2` (+ free text 10/day, voice/photo 3/day). See §17.4 and G1.

Guest = anonymous, not linked; anonymous session creation needs the 18+ attestation, is limited per IP and requires Turnstile on web (App Attest / Play Integrity on native in v1.1 — until then guest quotas stay tiny because the native platform header can be faked).

### 9.3 Spend layers (independent backstops)

1. **Provider-side hard limits:** Google Cloud quotas (RPM/RPD) lowered in a **separate production project** (budgets only alert; quotas cap); OpenAI project budget; Azure limits if used.
2. **Spend guard** (Redis daily aggregate of ledger list-price cost, UTC day):

   | State | Trigger | Effect |
   |---|---|---|
   | normal | < 80% of `SPEND_DAILY_BUDGET_USD` | — |
   | **degraded** | ≥ 80% | Registry resolves `degraded` tier: cheaper routes; **free/guest get cached audio only**; Plus unaffected |
   | **free-stopped** | ≥ 100% | Guest/free AI returns `SERVICE_PAUSED`; Plus continues |
   | **all-stopped** | ≥ `SPEND_HARD_DAILY_USD` or `AI_ENABLED=false` | All AI returns `SERVICE_PAUSED`; owner alert email (once per day); runbook `spend-spike.md` |

3. **Per-provider circuit breaker** (N failures → open → half-open after cooldown).
4. **Per-user quotas and rate limits** (per user and per IP).
5. **Anti-proxy design:** language enums, structured output only, output validation — the translator can never become a general chat API (today it is one [BE]).
6. **Daily cost report** (Vercel Cron → Resend to the owner): cost per MAU at list and 2027 prices, **free P50/P90/mean vs payer**, blended share and the implied paying share needed (§17.4), top 10 users by cost (hashed), cache hit rate, fallback rate, spend-guard state changes, current `plan_variant`.

---

## 10. Auth, sync and offline

- **Better Auth** (Drizzle adapter; plugins: anonymous, email OTP via Resend, Apple, Google, Expo). **No user row exists before the 18+ attestation:** the app creates the anonymous session only after onboarding step 1 (`POST /session/anonymous {ageAttested:true}`), which also creates the learner profile (`age_attested_at`) and the default "My phrases" deck.
- **Linking (default path, per the anonymous plugin's source — verify on the pinned version):** signing in with Apple/Google/email creates a **new** user; the plugin calls `onLinkAccount({anonymousUser, newUser})` and then deletes the anonymous user. Our `onLinkAccount` runs `mergeUserData` in **one transaction** (§4.3.1, §4.6), including when linking into an account that already has data (e.g. a second device). The response carries `{previousUserId, userId}`; the client calls RevenueCat `logIn(userId)`. RevenueCat only aliases automatically from an RC-anonymous id — with our custom app user ids, guest purchases rely on the project's transfer/restore behaviour, which T09 tests on devices (web purchases always require a linked account, §11).
- **Apple rules:** Sign in with Apple once Google is offered (4.8); **in-app account deletion** (5.1.1(v)).
- **Deletion** (`DELETE /v1/me`, and the web request flow for Play): warns first in the app when a **store** subscription is active (it can't be cancelled server-side; manage links shown); cancels an active **web** subscription through the D11 engine; **revokes Sign in with Apple tokens** via Apple's REST revoke endpoint; deletes the RevenueCat subscriber; then in one transaction deletes every `USER_OWNED_TABLES` row and **anonymises** `RETAINED_ANONYMISED_TABLES` rows; deletes R2 user objects and export archives; revokes sessions. A schema-introspecting test asserts zero user-owned rows and **no identifying data** left in retained tables.
- **Export** (`GET /v1/me/export`): builds a gzipped JSON archive of every category, stores it privately and returns a 15-minute presigned URL (Vercel's 4.5 MB limit applies to responses too); archives are purged after 24 h.
- **Transferability:** Sign in with Apple user IDs are tied to the developer team, so we **always store a verified email as a second identifier** (prompted after Apple sign-in if the relay email is used).
- **Sync — log-structured, conflict-free:**
  - Reviews: clients append `review_logs` (client ULIDs, card ids from `cardIdFor`) and `POST /v1/sync/push` in batches; the server resolves aliases, inserts `ON CONFLICT DO NOTHING`, then **folds** each touched card's logs through FSRS (sorted by `reviewed_at`, then id). Property tests prove shuffled/duplicated batches and **two devices catching the same phrase offline** converge (L10, T24.A1).
  - Everything else in `SYNC_TABLES` (user items, card flags, **decks, deck items, deck imports**, translations, profile, languages, activity, tone stats, attempts): last-writer-wins on `updated_at` with tombstones; `GET /v1/sync/pull?cursor=` also returns item aliases and the sharer's items for imported decks.
  - **Guests sync too** — web storage can be evicted.
- **Offline:** LocalStore port (Dexie web / SQLite native, one shared contract suite, every MVP collection declared once in T16.B); packs downloaded as immutable JSON + MP3s; review and Tone Duel run with zero network; history/cards readable offline; queued writes flush on reconnect; on web the **service worker** makes an offline cold start work (T39).

---

## 11. Payments and entitlements

- **RevenueCat is the source of truth** across App Store, Play and the web engine. RevenueCat `app_user_id` = our `user_id`; `logIn` again after account linking.
- **Webhook** `POST /v1/webhooks/revenuecat`: verify the Authorization secret → store the event idempotently → update `entitlements` → on doubt confirm via the RevenueCat REST API. **Event mapping** (RevenueCat "Event types and fields"; verify against fixtures): `INITIAL_PURCHASE`, `RENEWAL`, `PRODUCT_CHANGE`, `UNCANCELLATION`, `NON_RENEWING_PURCHASE`, `TRANSFER` → grant/update; `CANCELLATION` → keep access to expiry, **but `cancel_reason = CUSTOMER_SUPPORT` is a refund → revoke**; `REFUND_REVERSED` → restore; `EXPIRATION` → revoke; `BILLING_ISSUE` → keep access through grace, set `billing_issue`; `SUBSCRIPTION_PAUSED`, `SUBSCRIPTION_EXTENDED`, `TEMPORARY_ENTITLEMENT_GRANT` → as named; **`TEST` → 200 no-op; unknown types (e.g. `SUBSCRIBER_ALIAS`, `INVOICE_ISSUANCE`) → stored, 200, no change.** There is no `REFUND` event.
- **Server-side lifecycle analytics** from the same events: `trial_started`, `trial_converted`, `subscription_renewed`, `subscription_cancelled`, `refund_issued`, `billing_issue` (keyed by user id; no PII).
- **MVP products:** `plus_monthly` ($12.99), `plus_annual` ($69.99, 7-day trial), `founders_lifetime` ($149, web-only, `product_caps` ≤200, flag, only if the web engine supports one-time products — Paddle's RevenueCat docs confirm subscriptions only; T09 checks). Price-test arms are **separate store products** (e.g. `plus_annual_5999`) grouped in RevenueCat Offerings.
- **Honest billing:** our own trial reminder 48 h before the charge (email + local notification); an **annual pre-renewal email 7–14 days before renewal** (US auto-renewal laws; brand); an in-app **billing-issue banner** with a manage link; manage-subscription links; no cancellation dark patterns; store **grace periods and Play account hold enabled** (O-27).
- **Web checkout:** requires a **linked account** (email code, Apple or Google) before purchase, so a paid web user never loses access by clearing storage; for EU/UK buyers, express consent and acknowledgement of losing the **14-day withdrawal right** once the digital service starts (wording by counsel; verify how the D11 engine's checkout handles it).
- **Web engine (D11)** — tied to the company's country (D04): (a) **Paddle Billing via RevenueCat** — Paddle is merchant of record (handles VAT/GST), 5% + $0.50 per transaction, available to a Thai entity (verify), subscriptions in the Web SDK/purchase links; (b) a **Singapore (or other eligible) entity** with Stripe Billing + **Managed Payments** (+3.5%; Thailand is not an eligible Managed Payments country); (c) **RevenueCat Billing on Stripe** (Stripe as gateway, not a merchant of record) + Stripe Tax with the company's own registrations. A Thai Stripe account pays about 3.65% + ฿10 on domestic cards and 4.75% + ฿10 on international cards, plus 2% currency conversion (verify). RevenueCat's old `/docs/web/web-billing/overview` URL is gone; its own engine is now "RevenueCat Billing".
- **Store fees:** Apple Small Business Program 15%; Google Play subscriptions **15% in total** in the US/UK/EEA from 2026-06-30 (10% service fee on the first $1M and on all auto-renewing subscriptions + 5% when Play Billing is used; the rest of the world moves over by 2027-09-30 — verify). **EU (Apple, from 2026-10-01):** IAP 26% (15% reduced), alternative in-app payment 20%/10%, link-out 15%/10%, 5% Core Technology Commission for distribution outside the App Store — opt-in with a 12-month commitment; we stay on standard terms at MVP.
- **Per-storefront iOS link-out flag** (default **off**): US link-outs pay 0% now; the Supreme Court granted cert on 2026-06-30 (No. 25-1311) with a decision expected in the OT2026 term, and Apple's proposed 5–15% link-out fee has not been ruled on (verify).
- **Household (v1.1):** effective entitlement = best of the user's own and their household's; resolved server-side.

---

## 12. Analytics and observability

- **PostHog, configured explicitly** (T36.B2): autocapture **off**; session replay/recording **off** and not remotely enable-able; automatic pageview capture **off** (typed `screen_viewed{route}` with route templates); property sanitising strips query strings and tokens from URL-like values; person profiles for **identified** users only; surveys/heatmaps off. `identify(userId)` (pseudonymous) after session creation; on account linking the previous id is linked to the new one (verify the SDK call). Consent-aware: EU/EEA/UK opt-in from the onboarding privacy card; elsewhere on with disclosure and an off switch. Events are typed in `packages/core/src/analytics.ts` (a lint forbids free text or PII in properties). The waitlist's pseudonymous `wl_id` travels through the invite link so waitlist answers can be joined to beta behaviour.

  | Group | Events |
  |---|---|
  | Acquisition | `app_opened{utm_*}`, `account_linked{method}`, `beta_invite_redeemed` |
  | Activation | `onboarding_step{step}`, `first_win_completed`, `first_translation`, `first_catch` |
  | Loop | `translation_completed{mode, cache_hit}`, `card_saved{origin}`, `session_completed{minutes, reviews, accuracy}`, **`exercise_answered{type, correct, latency_bucket, hinted, override}`**, `say_it_result{verdict, override}`, `tone_duel_round{accuracy}`, `scene_completed{goals_met, minutes}`, `recap_cards_added{n}`, `said_saved_phrase` (north-star input) |
  | Habit | `rhythm_day_met`, `freeze_used`, `reminder_opened` |
  | Monetisation (client) | `paywall_viewed{placement, variant}`, `purchase_started{product}`, `quota_hit{capability}` |
  | Monetisation (server, from RevenueCat) | `trial_started`, `trial_converted`, `subscription_renewed`, `subscription_cancelled`, `refund_issued`, `billing_issue` |
  | Teaching & sharing | `deck_created`, `deck_shared`, `deck_imported`, `deck_progress_viewed` |
  | Quality & support | `report_submitted{kind, target_type}`, `feedback_sent{category}`, `audio_error{stage}`, `stt_override`, `offline_session` |

- **Dashboards (= buyer data room):** D1/D7/D30 cohorts by channel and goal; trial start and trial→paid; annual mix; weekly learners who said a saved phrase; save-to-learn rate; AI cost per MAU (free P50/P90/mean) and per payer at list prices; P90 cost per payer; cache hit rate; first-audio latency p50/p95; override rate; **learning outcomes** (01 §9.2: true retention at due, FSRS calibration, items mastered per active week, tone-perception change, Say-it Understood-rate change — computed server-side by `pnpm report:learning`); support and refund statistics.
- **Experiments** (01 §7.2) always carry guardrails: refunds, D30, AI cost per MAU **and the learning-outcome metrics**.
- **Sentry** on app (EAS source maps) and API; every event carries `requestId` and app version; PII scrubbed; alert rules routed to the owner (T37.B).
- **Structured JSON logs** with per-stage timings (upload, STT, translate, first TTS byte).
- **SLOs:** API availability 99.5%/month (external uptime checks on `/v1/health/ready`, the CDN and the site); translate p95 <2.5 s; first audio p50 <1.2 s fresh / <300 ms cached; crash-free sessions ≥99.5%; **zero raw provider errors shown**; **zero lost progress**; axe: no serious/critical issues on core flows.

---

## 13. Security

- Secrets never reach the client: only `EXPO_PUBLIC_*` values (public by definition) are bundled. Sessions in `expo-secure-store` (native) and httpOnly cookies (web).
- **Web headers:** CSP, `Permissions-Policy: microphone=(self), camera=(self), geolocation=()`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`, frame denial.
- CORS allowlist; no `*`. Rate limiter fails closed. Magic-byte media checks. Language enums. Structured output. **Consent gates** on AI routes.
- **Authorization-matrix test** and **schema-introspecting deletion test** in CI.
- **Supply chain:** gitleaks in CI (private-repo push protection needs paid GitHub Secret Protection); `pnpm audit` high-severity gate; Renovate for dependency updates; **license allowlist** evaluated on **SPDX expressions** (`OR`/`AND`/`WITH`), including **OFL-1.1** (fonts) and CC-BY-4.0 (with attribution); **no GPL/AGPL in shipped bundles; server-only LGPL via justified exceptions**; a **native-binary scan** fails on bundled copyleft libraries (e.g. `react-native-audio-api`'s prebuilt FFmpeg — `libavcodec`, `libavformat`, `libavutil`, `libswresample` — which we disable with `disableFFmpeg: true`, asserted by an app-config test), because npm metadata alone would report only the package's MIT licence; **`NOTICE.md`** and the in-app acknowledgements screen are generated by `pnpm licenses:notices`; **SBOM** at each release.
- **Codex safety:** worktrees contain no real keys (`AI_PROVIDER_MODE=fake`); Codex never reads/writes `.env*` with values; network off in the sandbox; the remote Expo MCP server is orchestrator-only.
- **Key hygiene:** keys in headers only; production keys in a separate Google Cloud project; rotation runbook.

---

## 14. Privacy and voice data

| Data | Rule |
|---|---|
| **AI processing consent** | Versioned `ai_processing` consent naming **Google (Gemini)** and **OpenAI** (and Azure only if adopted) recorded **before the first translation, photo, enrichment or scene** (onboarding privacy card or the first-use sheet); revocable in Me → Privacy; gated server-side (§5.3). Mentioned in App Review notes. |
| **Learner raw audio** (voice translate, Say it, scene turns) | **Never stored server-side.** Streamed to the provider and discarded; only transcripts and verdicts/scores kept (`attempts`). The learner's own attempt stays in device memory for replay. |
| **Voice-processing consent** | Versioned consent (processors named) recorded before the first microphone use; revocable. |
| **Partner recordings (voice gifts, v1.1)** | Explicit consent **from the person recorded**; private R2 object (versioned/backed up when shipped); deletable any time; never sent to any AI provider; **never voice-cloned**; excluded from IP sold. |
| **Providers** | **Paid API tiers only**; DPAs on file; processor list with **location and cross-border transfer basis** in the privacy policy: Google (Gemini), OpenAI (fallback, judge), Microsoft Azure (only if adopted), Cloudflare, Neon, Vercel, Upstash, Resend, Sentry, PostHog, RevenueCat, the D11 web billing engine (Paddle or Stripe). |
| **Retention** | Translation history 90 days default (user can change/clear); scene transcripts 30 days; **attempt transcripts 90 days**; **mistake details 180 days**; **report text 1 year after resolution**; **feedback + screenshots 1 year**; **export archives 24 h**; **anonymous (guest) accounts inactive for 12 months deleted**; retained anonymised records per §4.6; nightly `retention-purge` cron. **Backups:** deleted data can persist in Neon point-in-time-recovery history for the PITR window of the plan in use (verify; e.g. 7 days) — disclosed in the privacy policy. |
| **Age** | 18+ self-attestation **before any data is stored**; store age signals (Apple Declared Age Range, Google Play Age Signals) honoured where available; under-18 blocked; store ratings set to 18+ (D06). |
| **Rights** | Export and in-app deletion (plus the web deletion request) working **before any charge**. |
| **Analytics** | No PII or free text in events; opt-in where required (EU/UK); autocapture/replay off; Sentry PII scrubbing. |
| **Location** | No GPS; situation tags are manual. |

---

## 15. Testing strategy

**Goal: Codex can prove "done" without a phone; the owner's phone is needed only at gates.** ~85–90% of acceptance is verifiable on Windows. If the Codex sandbox can't bind loopback or launch Chromium (T01), Codex runs `verify:task --no-e2e` and the orchestrator runs the Playwright specs before merge.

| Layer | Tool | Runs on | Covers |
|---|---|---|---|
| Pure logic | Vitest + fast-check | Windows + CI | core (FSRS fold, identity, deck logic, exercises, composer, rhythm, matcher, tone calculator, plans), audio (Player, controller, WAV codec), ai (middleware, registry, parsing), content (lint, pipeline with fakes), storage |
| Provider contracts | Vitest + MSW fixtures | Windows + CI | Request shapes, header keys, error mapping, stream parsing, no credential leaks. **Fixtures are recorded by the orchestrator, never by Codex; missing → `blocked`** |
| API integration | Vitest + Hono `app.request()` + **PGlite** + in-memory Redis/R2 fakes | Windows + CI | Pipeline order (incl. consent), quotas, spend guard, sync convergence and identity merge, account merge, webhooks, deletion/anonymisation, authorization matrix |
| App units/components | jest-expo + React Native Testing Library | Windows + CI | Feature stores, screens with fake ports, i18n keys, FeelEvent mappings, RTL snapshots |
| Local store contract | One shared suite vs `fake-indexeddb` (Dexie) and Node's `node:sqlite` (or `better-sqlite3`) | Windows + CI | Same behaviour on both adapters |
| Web end-to-end | Playwright (Chromium + WebKit, mobile viewports) + axe | Windows + CI | Full flows against `expo export -p web` (+ service worker) + the e2e API server (`AI_PROVIDER_MODE=fake`, PGlite, per-feature seeds); Chromium fake mic drives voice and Say it; **offline cold reload** |
| Native end-to-end | Maestro in EAS Workflows (Starter plan) | EAS cloud | Smoke flows at milestone gates only |
| Device checklists | Owner on iPhone + mid-range Android | Gates | Streaming audio, mic, IAP sandbox, sign-in deep links, notifications, haptics, offline, feel, VoiceOver/TalkBack |
| AI quality | `pnpm eval` suites (translate, enrich, vision, scenes, STT) | Nightly (real dev keys) | chrF + LLM judge; romanization/tone rules; OCR CER; goal detection/drift; STT CER + Say-it thresholds |
| Live smoke | `pnpm smoke:live`, `pnpm ai:verify-models` (incl. 180-day sunset check) | Nightly | Availability, deprecations |
| Load & abuse | k6 vs preview with fake providers | Before launch | 1,000 req/min from one IP blocked; session farming blocked; simulated list-price spend <$1; 50 concurrent clients |

### 15.1 The existing 44 tests become named acceptance specs

| Group | Source (prototype) | Destination | Specs |
|---|---|---|---|
| Player (5) | `test/streaming-audio.test.cjs` | `packages/audio/test/player.test.ts` (T13) | **A1** plays PCM before the response ends and keeps a complete clip · **A2** Stop cancels; late chunks never play · **A3** interrupted response not cached · **A4** speed change reschedules remaining samples · **A5** Stop settles while `resume()` pending · *new* **A6** 200 ms pre-buffer · *new* **A7** nothing scheduled after `dispose()` |
| AudioController/UI (17) | `test/streaming-ui.test.cjs` (7), `test/translation-speed.test.cjs` (10) | `packages/audio/test/controller.test.ts` (T14) + Playwright subset (T25) | **U1**–**U13** (U9 a/b/c) as mapped in §15.3 · *new* **U14** replaying never hides Stop while audio plays · *new* earcon priority **E1** earcon during playback is deferred until the clip ends · **E2** a deferred earcon is dropped if new speech starts · **E3** earcons never overlap `loading|streaming|playing` |
| Server stream (4) | `test/tts-streaming.test.cjs` | `apps/api/test/tts.test.ts` (T22; S2–S3 also at adapter level in T21) | **S1** first chunk before generation finishes · **S2** rejected provider request → one error, no retry, no leaked credentials · **S3** incomplete stream can't emit success · **S4** client disconnect aborts · *new* **S5** cache hit → `{url}`, **zero** provider calls · **S6** completed stream encoded and uploaded **exactly once** · **S7** interrupted stream uploads nothing · **S8** `QUOTA_EXCEEDED` before any provider call; oversized text → `INPUT_TOO_LARGE` · **S9** voice not in the registry → `UNSUPPORTED_MEDIA`; language not in registry → `UNSUPPORTED_LANGUAGE` |
| Learning (18) | `test/learning.test.cjs` | `packages/core/test/{deck,srs}/*.test.ts` (T12) | **L1**–**L6** as mapped in §15.3 (5 tests retired with reasons) · *new* **L7** lapse lowers stability; mastery can go down · **L8** daily new-card cap · **L9** in-session relearning · **L10** fold of shuffled/duplicated logs is identical · **L11** due dates are calendar days in the user's timezone · **L12** reverse-direction save attaches target-language audio and romanization only |

The fake `AudioContext` (`test/helpers/audio-context.cjs`) is ported as-is. In the prototype itself, T02 changes exactly one assertion (tts-streaming #2: 503 `PROVIDER_BUSY` instead of 500 with provider text) and T03 may update the three TTS voice-field assertions to the verified shape — both by the orchestrator in the acceptance commits.

### 15.2 Other named regressions

Reverse-direction save attaches target-language audio only (L12, T28.B) · cache hit makes zero provider calls (S5) · interrupted stream uploads nothing (S7) · replay never hides Stop (U14) · the translator is not a chat API (injection in a language field → `UNSUPPORTED_LANGUAGE`) · `DELETE /me` leaves zero user-owned rows and no identifying data in retained tables · a "No" at 18+ leaves zero server rows · two devices catching the same phrase offline converge to one item and one card per skill · Thai never routes to a TTS model without Thai support · every capability has a cross-vendor fallback · no earcon has a pitch glide · no `speechText` contains "/" · a 12 MP photo uploads ≤1.5 MB · Say it never persists audio · an offline cold reload of the web app completes a session · FFmpeg is disabled in the app config.

### 15.3 Appendix — per-test mapping of the prototype's 44 tests

| # | Prototype test (file → name) | Spec | Note |
|---|---|---|---|
| 1 | learning → creates a Thai learning card from an English to Thai translation | L1 | Generalised to any pair |
| 2 | learning → does not create a learning card when Thai is not involved | retired | Intent inverted: L1 now saves any pair (Tier B) |
| 3 | learning → upserts duplicate cards by Thai phrase and meaning | L2 | Dedupe by item id / `dedupe_key` |
| 4 | learning → can save a translation card as a favorite | L2 | |
| 5 | learning → upserting a duplicate can upgrade it to favorite | L2 | |
| 6 | learning → returns due cards sorted by oldest due time | L3 | Plus authored order |
| 7 | learning → schedules remembered and forgotten reviews | L7 | + the "5-1-1 → never ≥60 days" regression |
| 8 | learning → creates due cards from the Survival Thai starter pack | L4 | Authored order via L3 |
| 9 | learning → adds the next pack as fifteen more due cards | retired | Fixed 15-card pack shape; intent covered by L4 + L8 (new-card cap) |
| 10 | learning → restores expanded card packs in fifteen-card batches | retired | Same reason; covered by L4 |
| 11 | learning → does not duplicate starter pack cards | L4 | |
| 12 | learning → reports pack progress and missing counts | L4 | `packSummary` ("Add missing N") |
| 13 | learning → resets learning cards back to empty | retired | Replaced by deck delete + Undo (T31.B3) and account deletion (T18.B) |
| 14 | learning → updates a card with generated audio | U3 | Audio is cached by content hash, never stored on cards |
| 15 | learning → formats a phonetic label for learning cards | retired | Replaced by `th-tmr` romanization tests (T11.A) |
| 16 | learning → gets available categories with All first | L5 | |
| 17 | learning → keeps pack categories available before cards are added | L5 | |
| 18 | learning → filters cards and due cards by category | L6 | |
| 19–23 | streaming-audio → plays received PCM…; Stop cancels…; an interrupted response is not cached…; speed changes reschedule…; Stop also settles… | A1, A2, A3, A4, A5 | In that order |
| 24 | streaming-ui → page plays streamed speech before completion and replays without a request (auto false) | U1 | |
| 25 | streaming-ui → … (auto true) | U1 | |
| 26 | streaming-ui → clearing a streamed result aborts upstream and stops queued audio | U2 | |
| 27 | streaming-ui → learning cards stream missing audio and save it for replay | U3 | |
| 28 | streaming-ui → starting translation playback cancels a playing learning-card stream | U4 | |
| 29 | streaming-ui → changing voice stops the old stream before starting the selected voice | U5 | |
| 30 | streaming-ui → stream errors preserve text and enable retry without caching partial audio | U6 | |
| 31 | translation-speed → shows and saves translated text before speech finishes (auto-play false) | U7 | |
| 32 | translation-speed → … (auto-play true) | U7 | |
| 33 | translation-speed → Play requests speech once, then reuses audio | U8 | |
| 34 | translation-speed → pending speech cannot play after clearBtn | U9a | |
| 35 | translation-speed → pending speech cannot play after stopAudioBtn | U9b | |
| 36 | translation-speed → pending speech cannot play after translateBtn | U9c | |
| 37 | translation-speed → voice changes discard late audio and use the selected voice | U10 | |
| 38 | translation-speed → turning auto-play off cancels pending automatic speech | U11 | |
| 39 | translation-speed → speech failures preserve the translation and allow Play to retry | U12 | |
| 40 | translation-speed → changing voice with auto-play off does not request speech until Play | U13 | |
| 41–44 | tts-streaming → streams the first speech chunk…; a rejected provider request…; an incomplete provider stream…; client disconnection aborts… | S1, S2, S3, S4 | In that order |

---

## 16. CI/CD, environments and secrets

### 16.1 Workflows

- **`ci.yml`** (every PR and push to `main`, `ubuntu-latest`, pnpm cache): `pnpm install --frozen-lockfile` → `pnpm verify` (gen → lint → typecheck → test → test:scripts) → `pnpm build` → `pnpm content:lint` → `pnpm i18n:lint` → Playwright web e2e (Chromium + WebKit) → gitleaks → `pnpm licenses:check` (SPDX + native-binary scan) → `pnpm env:check` (every referenced env name is in `.env.example`) → `pnpm db:check`. Branch protection on `main` requires all of these; merges through PRs only.
- **Previews:** Vercel Git integration per PR (API + web app, fake providers by default); Neon branch per preview.
- **`nightly.yml`:** `pnpm eval`, `pnpm smoke:live`, `pnpm ai:verify-models`, `pnpm audit` — real **dev** keys from GitHub secrets; failures open issues.
- **`uptime.yml`** (every 10 min; backed by an external monitor, O-36): `/v1/health/ready`, a CDN object, the site.
- **`release.yml`** (tags): changesets version bump → promote API to production → `eas build --profile production` → `eas submit` (owner approves) → Sentry release + source maps → SBOM artifact. EAS Update channels ship JS-only fixes within the same native runtime version.
- **Renovate** (`renovate.json`): weekly grouped minor/patch PRs; Expo SDK packages grouped and never auto-merged.

### 16.2 Environments

| Env | API | Database | AI | Payments | App |
|---|---|---|---|---|---|
| local | `localhost:8787` (`src/dev-server.ts`) | PGlite (tests); Neon dev branch (manual) | **fake by default**; real dev key only in the owner's `.env.local` | RevenueCat sandbox | `pnpm dev:app` (web + dev build) |
| e2e | `server-e2e.ts` (fake AI, PGlite, memory Redis/R2, `E2E_MODE=1` seeds) | PGlite | fake | fake | web export + service worker |
| preview (per PR) | Vercel preview | Neon branch | fake; real dev key only for allowlisted owner accounts | sandbox | Expo web preview; EAS `preview` channel |
| production | `api.<domain>` (`sin1`) | Neon main (Singapore), PITR | Production keys in a **separate Google Cloud project**, lowered quotas | live | Stores + `app.<domain>` |

### 16.3 Secrets and configuration inventory (the single source for `.env.example`; names only, values never in git)

**API (`apps/api`, Vercel env per environment; also the owner's machine for content/admin CLIs)**

| Variable | Notes |
|---|---|
| `GOOGLE_AI_API_KEY` | Prod/preview from **separate GCP projects**; paid tier; quotas lowered |
| `OPENAI_API_KEY` | Fallback + judge; project budget set |
| `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | Only if ADR 0004 adopts Azure |
| `GROQ_API_KEY` | Only if ADR 0003 keeps Groq as the STT fallback |
| `AI_ENABLED`, `AI_PROVIDER_MODE` (`fake`/`real`), `AI_REGISTRY_OVERRIDES_JSON` | `AI_PROVIDER_MODE` defaults to `fake` everywhere except production |
| `SPEND_DAILY_BUDGET_USD`, `SPEND_HARD_DAILY_USD`, `BLENDED_NET_PER_PAYER_USD` | Spend guard and daily report |
| `DATABASE_URL` | Neon integration per branch (`neon-serverless` driver) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Missing in production → fail closed |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `AUTH_COOKIE_DOMAIN`, `APP_SCHEME` | Cookie scope; Expo trusted scheme |
| `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` | Sign in with Apple + token revocation |
| `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` | |
| `TURNSTILE_SECRET` | |
| `REVENUECAT_WEBHOOK_AUTH`, `REVENUECAT_SECRET_KEY` | |
| `WEB_BILLING_ENGINE` (`paddle`/`stripe_mp`/`rc_billing`), `PADDLE_API_KEY` or `STRIPE_SECRET_KEY` | Per D11; admin actions (cancel, portal) |
| `LINKOUT_STOREFRONTS` | Default empty |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `CDN_BASE_URL` | Also on the owner's machine for content scripts |
| `RESEND_API_KEY`, `EMAIL_FROM`, `OWNER_ALERT_EMAIL`, `SUPPORT_EMAIL` | |
| `SENTRY_DSN` | API |
| `POSTHOG_KEY`, `POSTHOG_HOST` | Server-side lifecycle capture |
| `CRON_SECRET`, `SHARE_TOKEN_SECRET`, `SUBJECT_HASH_SECRET`, `BETA_TOKEN_SECRET`, `APP_ORIGINS` | |
| `E2E_MODE` | e2e server only |
| `ADMIN_ACTOR` | Owner machine only (admin CLI audit) |

**App (`apps/app`, EAS env / `.env` for Expo — all public by definition)**

| Variable | Notes |
|---|---|
| `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_WEB_URL` | |
| `EXPO_PUBLIC_RC_IOS_KEY`, `EXPO_PUBLIC_RC_ANDROID_KEY`, `EXPO_PUBLIC_RC_WEB_KEY` | Public SDK keys |
| `EXPO_PUBLIC_TURNSTILE_SITE_KEY` | |
| `EXPO_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN` (EAS secret, build only) | |
| `EXPO_PUBLIC_POSTHOG_KEY`, `EXPO_PUBLIC_POSTHOG_HOST` | |
| `EXPO_PUBLIC_E2E` | Test builds only |
| `EXPO_OFFLINE`, `EXPO_NO_TELEMETRY` | Set in Playwright `webServer.env` only |

**Site (`apps/site`, Vercel env)**

| Variable | Notes |
|---|---|
| `SITE_URL`, `SITE_PROVIDER_MODE` | `fake` in tests and local dev |
| `PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET` | |
| `RESEND_API_KEY`, `RESEND_AUDIENCE_ID`, `EMAIL_FROM`, `WAITLIST_TOKEN_SECRET` | Waitlist |
| `POSTHOG_KEY`, `POSTHOG_HOST` | |
| `API_BASE_URL`, `CDN_BASE_URL`, `APP_URL`, `CONTENT_MANIFEST_URL` | |
| `APPLE_TEAM_ID`, `IOS_BUNDLE_ID`, `ANDROID_PACKAGE`, `ANDROID_SHA256`, `APP_STORE_URL`, `PLAY_STORE_URL` | Deep links and download buttons |
| `FOUNDERS_AVAILABLE`, `BILLING_CONFIG_FIXTURE` (tests), `SITE_INCIDENT_NOTICE` | |

**CI / scripts:** GitHub secrets `NIGHTLY_GOOGLE_AI_API_KEY`, `NIGHTLY_OPENAI_API_KEY` (dev keys), `SENTRY_AUTH_TOKEN`, `EXPO_TOKEN`; prototype-only names live in the old repo's `.env.example` (T05).

`.env.example` is committed with every name above (grouped by app) and no values; env is validated with zod at boot; `pnpm env:check` fails CI when code references a name missing here.

---

## 17. Cost model per user (2027 list prices; estimates; verify)

### 17.1 Unit costs

| Meter | Cost |
|---|---|
| Translation (3.5 Flash-Lite, ~350 in / 150 out tokens) | **$0.00048** per call (was $0.00031 on 3.1 Flash-Lite) |
| Fresh TTS (3.8 Flash TTS) | $0.027 per minute |
| STT (3.5 Transcribe; fallback `gpt-transcribe` $0.0045) | $0.005 per minute |
| Photo (3.5 Flash-Lite vision, ~1,500 in / 300 out) | **~$0.0012** |
| Enrichment / explanation (3.8 Flash, cached prefix) | ~$0.0037 |
| Scene minute (turn-based STT → LLM → TTS) | ~$0.017 |
| Say it (3 s STT) | ~$0.00025 |
| Pack audio | ~$0 marginal (pre-rendered, CDN) |

### 17.2 Payer AI cost per month

| Meter | Designed average (qty → cost) | Heavy payer at caps (qty → cost) |
|---|---|---|
| Translations | 400 → $0.19 | 2,000 → $0.96 |
| Fresh TTS after cache | 8 min → $0.22 | 45 min → $1.22 |
| STT (voice translate) | 10 min → $0.05 | 30 min → $0.15 |
| Photos | 20 → $0.02 | 100 → $0.12 |
| Say it | 150 → $0.04 | 400 → $0.10 |
| Enrichment | 60 → $0.22 | 300 → $1.11 |
| Scenes | 20 min → $0.34 | 30 min → $0.51 |
| **Total** | **≈ $1.08** | **≈ $4.17** |

### 17.3 Net revenue per payer per month

| Plan | iOS / Play (15%) | Web (a) Paddle via RevenueCat (5% + $0.50) | Web (c) Thai Stripe, international card (4.75% + ฿10 + 2% FX) |
|---|---|---|---|
| Annual $69.99 | $4.96 | ≈ $5.50 | ≈ $5.41 |
| Annual $59.99 | $4.25 | ≈ $4.71 | ≈ $4.64 |
| Monthly $12.99 | $11.04 | ≈ $11.84 | ≈ $11.81 |
| Monthly $9.99 | $8.49 | ≈ $8.99 | ≈ $9.02 |

Web option (b) (Singapore entity + Stripe Billing 0.7% + Managed Payments 3.5% + card fees) lands in the same range; verify the entity's country pricing. Not included: RevenueCat 1% above $2.5K MTR, Stripe Tax/Billing add-ons for option (c), EU alternative terms (not used at MVP).

**Blended** (65% annual, 60% of purchases through stores): **≈ $7.33** at $69.99/$12.99 vs **≈ $5.92** at $59.99/$9.99. Designed-average payer AI share: **14.7%** vs 18.2%. Heavy annual iOS payer at caps: **84%** of net at $69.99 vs **98%** at $59.99 → P90 watch weekly, caps, top-ups (v1.1), and trim Plus enrichment fair use if P90 > 40% of net.

### 17.4 Free users and blended margin (the real risk)

Free-user cost at the §9.2 caps (guest cached-only TTS; free fresh TTS 20 s/day):

| Meter | P50 free MAU | P90 free MAU | Free user at caps (steady month) |
|---|---|---|---|
| Translations billed (after memo) | 5 → $0.002 | 70 → $0.034 | 750 → $0.36 |
| Fresh TTS | 1 min → $0.027 | 5 min → $0.135 | 10 min → $0.27 |
| Voice + photo | 2 → $0.002 | 20 → $0.02 | 150 → $0.16 |
| Say it | 5 → $0.001 | 60 → $0.015 | 300 → $0.08 |
| Enrichment (saves) | 3 → $0.011 | 15 → $0.056 | 50 lifetime → $0.19 once |
| Scenes (tasters) | 0 | 3 min → $0.051 | 9 min lifetime → $0.15 once |
| **Total** | **≈ $0.04** | **≈ $0.31** | **≈ $0.87/month (+ $0.34 once)** |

**Mean free MAU: ≈ $0.06–0.10** (skewed by the P90+ tail; the ledger decides). **Reconciliation with the research:** the stack research's $0.18 (2026) / $0.26 (2027) "free user" assumes 150 translations, 2.5 min of fresh TTS, 2 min of STT, 5 photos, 10 checks, 10 tutor messages and 5 conversation minutes — an **engaged** free user, roughly our P75–P90, not the median MAU. The earlier $0.02–0.03 target was a P50 figure with 2 min/day of free TTS, which allowed ≈$1.62/month of TTS alone at the caps; that cap is now 20 s/day.

**What G1 (blended AI ≤ 25% of net) requires.** Blended share = `(p·payerCost + (1−p)·freeMean) / (p·net)` with payer cost $1.08 and net $7.33:

| Mean free cost per MAU | Share at 2% paying | 3% | 5% | 8% | **Paying share needed for ≤25%** |
|---|---|---|---|---|---|
| $0.02 | 28.1% | 23.6% | 19.9% | 17.9% | **≥ 2.6%** |
| $0.03 | 34.8% | 28.0% | 22.5% | 19.4% | **≥ 3.8%** |
| $0.05 | 48.2% | 36.8% | 27.7% | 22.6% | **≥ 6.2%** |
| $0.08 | 68.2% | 50.0% | 35.5% | 27.3% | **≥ 9.6%** |

So at the freemium benchmark (~2% paying) the soft paywall **fails G1 by design** unless free cost is ≤ ~$0.015 per MAU. **Pre-agreed fallback ladder** (config only, `plan_variant`; decided now so G1 is never failed by design):
1. **`fallback_1`** — free fresh TTS → cached only (P50 ≈ $0.017, P90 ≈ $0.18).
2. **`fallback_2`** — + free text 25→10/day and voice/photo 5→3/day (free at caps ≈ $0.32/month; mean ≈ $0.03–0.04 → needs ≈ 4–5% paying).
3. **`hard_paywall` arm** (01 §7.2 #2): Scenes, extra packs and saves beyond 20 need a trial; review, Tone Duel and the translator stay free (hard paywalls convert ~10.7% by day 35 vs 2.1% freemium [MKT]).

**G1 cost rule:** G1's cost criterion passes if the beta ledger is ≤25% at the observed paying share, **or** if re-projecting the beta's observed usage under the next ladder step brings it ≤25% — in which case that step is switched on before the store launch. G2 re-checks with store traffic.

### 17.5 Fixed platform costs at launch (≈ $90–200/month; verify)

Vercel Pro $20 per seat (API + site, from the waitlist on) · Neon $5–20 · **EAS Starter $19 + usage** (Maestro jobs aren't on the free plan; ~$0.05 per Maestro job + CI minutes) · Sentry $0–26 · Upstash $0–10 · GitHub private repo: Actions minutes beyond the free allowance for Playwright on Chromium + WebKit per PR plus nightly (~$10–40) and **GitHub Secret Protection** for push protection (per active committer; verify) · domain + company email hosting ~$10 · R2, PostHog, RevenueCat, Resend ≈ $0 at launch · plus Apple $99/year and Google $25 once [STK]. One-time and people costs (company formation, accountant, reviewers, legal, Codex/Claude usage) are in 05 §9.
