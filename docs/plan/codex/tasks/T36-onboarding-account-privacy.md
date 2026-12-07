---
id: "T36"
title: "Onboarding (18+ first, language-aware, AI-processing consent, first win ≤90 s); account, privacy, Help & feedback; analytics (explicit PostHog config), Sentry, legal documents and acknowledgements"
milestone: "M8"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "app (B2 also api reporter file)"
size: "M+split"
depends_on: ["T18.B", "T26", "T33", "T35.B"]  # A; B1 after A (+ T24.A2 feedback route); B2 after B1
scope_paths: ["apps/app/app/onboarding/**", "apps/app/app/blocked.tsx", "apps/app/app/(tabs)/me.tsx", "apps/app/app/settings/**", "apps/app/app/help.tsx", "apps/app/src/features/{onboarding,account,privacy,settings,help}/**", "apps/app/src/platform/{analytics,reporter,notifications,ageSignals}*.ts", "apps/app/src/providers/AnalyticsProvider.tsx", "apps/app/test/{onboarding,account,privacy,help,analytics}/**", "apps/app/e2e/{onboarding,account,help}.spec.ts", "apps/api/src/deps/reporter.ts", "apps/api/src/lib/sentry.ts", "apps/api/test/sentry.test.ts", "docs/legal/**", "scripts/legal-render.mjs", "scripts/test/legal-render.test.mjs", "packages/i18n/locales/en/{onboarding,account,privacy,help,legal}.json", "packages/i18n/locales/th/{onboarding,account,privacy,help,legal}.json"]
acceptance_tests: ["apps/app/test/onboarding/flow.test.tsx", "apps/app/e2e/onboarding.spec.ts", "apps/app/test/privacy/delete.test.tsx", "apps/app/test/help/feedback.test.tsx", "apps/app/e2e/account.spec.ts", "apps/app/test/analytics/analytics.test.ts", "apps/api/test/sentry.test.ts", "scripts/test/legal-render.test.mjs"]
preinstalled_deps: ["(B2) posthog-react-native", "posthog-js", "@sentry/react-native", "@sentry/node", "react-native-markdown-display", "(A) expo-notifications (already from T35.B)"]
owner_inputs: "legal facts in docs/legal/facts.yaml (company, address, contact, controller, processors, jurisdiction, EU/UK representative if required, retention); lawyer review (O-19); support mailbox (O-29)"
---

# T36 · Onboarding, account, privacy, help, analytics, legal

## Goal
A first session that wins the learner in **≤90 seconds** — with the **18+ question first, before anything is stored or sent**, language-aware steps (the ครับ/ค่ะ step only when the target language has that axis), an **explicit AI-processing permission** naming Google and OpenAI, and a first win that works for Thai and for Tier-B languages. Accounts and privacy that meet store rules (**in-app deletion** with subscription warnings, export, versioned consents), a **Help & feedback** screen with diagnostics, consent-aware **typed analytics** with autocapture and replay off, **Sentry** with scrubbing, and legal documents plus an **acknowledgements** screen generated from one facts file — everything required **before the first charge**.

## Prepare (orchestrator)
Run B2 also needs `@sentry/node` in `@repo/api`: after the first deps commit, run `pnpm --filter @repo/api add @sentry/node@<pin>` in the worktree and commit it before sealing. Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T36.A -Repo C:\Projects\sayloop -Base main
.\codex-task.ps1 -Stage prepare -TaskId T36.B1 -Repo C:\Projects\sayloop -Base main
.\codex-task.ps1 -Stage prepare -TaskId T36.B2 -Repo C:\Projects\sayloop -Base main -Deps "posthog-react-native@<pin> posthog-js@<pin> @sentry/react-native@<pin> react-native-markdown-display@<pin>" -DepsFilter "@repo/app"
```

## Context (read first)
- Plan `03-experience-design.md` §5 (onboarding steps and branches), §4.8 (account link, delete, blocked, help), §8 (a11y); `04-architecture.md` §10 (auth, second email, deletion), §12 (analytics config and taxonomy), §13, §14 (privacy, retention, backups); `06` D06 (18+ and store age signals), D31, D32, D42 (support), §3 legal checklist.
- `@repo/core`: analytics schemas + `assertNoPii`, language registry (`needsFormStep`, `needsSpeakerGender`, voices), `AI_PROCESSORS`; APIs: `/v1/session/anonymous` (requires `ageAttested`), `/v1/me`, `PATCH /v1/me/profile`, `/v1/me/export` (presigned URL), `DELETE /v1/me`, `/v1/consents`, `/v1/me/email*`, `/v1/feedback`, Better Auth client; T25 `ensureSession`/`resetSession`; T26 `ConsentSheet`; T33 `SayItPanel` + voice consent; T28.B Catch; T35.B placements (`after_first_win`) and usage components; e2e server `/__e2e/rowcount` (T25).

## Depends on
A: T18.B, T26, T33, T35.B. B1: A, T24.A2 (feedback route). B2: B1.

## Run A — onboarding
1. `onboarding/` (Expo Router stack), ≤10 screens, per 03 §5:
   1. **"Are you 18 or older?"** — first, before any API call. **No** → `/blocked` (respectful copy); LocalStore and secure store are cleared; **no request of any kind is sent** (no session, no analytics). **Yes** → `ensureSession({ ageAttested: true })` (T25).
   2. **Languages:** "What language is around you?" (target; Thai suggested first; searchable list with Tier labels — Tier B shows "learn what you catch · auto") + native language (device locale, editable) → UI language (en/th).
   3. **Who are you learning for?** (partner & family · living here · a trip · work · I teach).
   4. **Form step (conditional):** if `needsFormStep(target)` (Thai): **ครับ khráp / ค่ะ khâ** cards with pack audio, or skip; else if `needsSpeakerGender(target)`: "How should sentences refer to you?" (female / male / skip) → `speaker_gender`; otherwise not shown.
   5. **Privacy choices:** the **AI-processing** card ("Translations, photos and practice are processed by Google (Gemini) and, as a backup, OpenAI. We don't sell your data.") → **Allow** records `ai_processing` (via `/v1/consents`); **Not now** continues with packs and review only and asks again at the first AI feature (T26's sheet). For EU/EEA/UK (locale/storefront) the same card has an **analytics opt-in** toggle (default off); elsewhere a disclosure line with an off switch.
   6. **First win:** Thai (Tier A): hear สวัสดีครับ/ค่ะ in the chosen form (pack audio, tone chips) → `SayItPanel` (voice consent before recording) → verdict → the card flies into My phrases. Tier B: "Hello" translated into the target (`/v1/translate`) → Say it → card. English target for a Thai speaker: English starter audio if the flag is on, else the Tier-B path.
   7. **First Catch** with goal-based suggestions → translate → Catch.
   8. **Rhythm + Comfort:** "5 minutes, 5 days a week?"; Comfort card (large text, reduced motion, haptics, sounds, "can't listen right now"); notification permission **requested here with its reason** on native (never at launch); on web an **email reminder opt-in** (`reminder_email` consent + profile flag; needs a linked email later).
   9. **Save progress (optional):** Apple / Google / email code; skip stays a guest (still synced).
   10. **Soft paywall** (`after_first_win`, dismissible) → Learn home.
1b. **Store age signals** (`platform/ageSignals.{native,web}.ts` port with a fake): where available, read Apple's **Declared Age Range** API (iOS) and Google's **Play Age Signals** API (Android) before step 1; a store-reported under-18 goes straight to `/blocked` exactly like "No"; unavailable or declined → self-attestation only. The native implementation uses a maintained Expo-compatible module if one exists (orchestrator verifies and pre-installs); otherwise the port stays a fake that returns `unavailable` and the gap is recorded for v1.1 (D06).
2. Each step after step 1 saves to the profile (`PATCH /v1/me/profile`) and emits `onboarding_step{step}` (only after the analytics rule allows it); resuming mid-flow returns to the last step; skip paths work.
3. Local reminder scheduling from `planReminder` (T30) once permission is granted.
**Acceptance (A)** — `flow.test.tsx` + `onboarding.spec.ts` (fake mic/API): ≤10 screens and ≤90 s scripted; **"No" at 18+ → `/blocked`, zero API requests (network spy) and `/__e2e/rowcount` shows no user rows**; a fake age signal of "under 18" → `/blocked` without showing the question; the form step appears for Thai and not for Japanese; the speaker-gender step appears for Spanish; declining AI processing still reaches Learn home and the first translate later shows the consent sheet; the chosen form (khrap) is used by the first-win phrase; a Tier-B (es) first win uses a translated greeting; the first win produces a card; notification permission requested **only** at step 8 (spy); the paywall appears after the first win and dismissing lands on Learn home; resume mid-flow works.

## Run B1 — account, privacy, help
4. **Me tab / settings:** account (link Apple/Google/email; add + verify a **second email** when Apple's private relay is used), plan & usage (T35.B components), Comfort settings (incl. "can't listen right now" = `audioAllowed`, Tone Duel timer on/extended/off), language & form & speaker gender, romanization (th-tmr / RTGS / script only), notifications (time, quiet hours, off; web: email reminders), **Help & feedback** entry, **Acknowledgements** (B2), app version.
5. **Privacy:** consents list (`ai_processing`, `voice_processing`, `analytics`, `marketing`, `reminder_email`) with version and the named processors; toggles call `/v1/consents`; **Export my data** (opens/downloads the presigned URL); **Delete account**: explain → if `/v1/me` reports an **active App Store / Play subscription**, warn that deleting does not cancel it and show the store's manage-subscription link first; a **web** subscription is cancelled automatically (say so) → confirm → `DELETE /v1/me` → wipe LocalStore (`clearAll`) + audio cache + secure store → `resetSession()` → back to onboarding step 1; legal links render the Markdown documents in-app.
6. **Help & feedback** (`app/help.tsx`, `features/help/`): short FAQ (i18n), "Email support" (to `BRAND.supportEmail`), a feedback form (category, message, optional screenshot picked from the gallery, **diagnostics prefilled and shown**: app version, platform, locale, the last request ids from the API client) → `POST /v1/feedback`; **beta feedback prompts** (flag `beta_feedback_prompts`): after the 3rd completed Daily session and on day 7, a one-question prompt (three faces) that opens the form prefilled — never during a session or audio.
**Acceptance (B1)** — `delete.test.tsx` + `account.spec.ts` (after confirmation `/__e2e/rowcount` shows zero user-owned rows, local stores are empty, the app returns to onboarding; an active store subscription shows the warning + manage link before the confirm button; export returns a URL whose JSON has every category key; revoking voice consent makes the next recording show the sheet again), `feedback.test.tsx` (diagnostics prefilled; screenshot optional; the request carries request ids and no email; prompts respect the never-during-session guard).

## Run B2 — analytics, Sentry, legal, acknowledgements
7. **Analytics** `platform/analytics*.ts` + `AnalyticsProvider` (replaces T33's no-op port): PostHog (native/web SDKs) configured **explicitly** — autocapture **off**, session replay/recording **off** and not remotely enable-able, automatic pageview capture **off** (typed `screen_viewed{route}` with the route *template* instead), property sanitising that strips query strings and tokens from any URL-like value, person profiles **identified only**, surveys/heatmaps off (verify option names in the installed SDKs); only typed events from `@repo/core/analytics` through `assertNoPii`; `identify(userId)` after session creation (pseudonymous id), and on account linking link the previous id to the new one (alias/identify per the SDK — verify); **consent-aware**: EU/EEA/UK → nothing sent before opt-in; elsewhere on with disclosure + off switch.
8. **Sentry:** app (`@sentry/react-native`, EAS source maps config) and API (`apps/api/src/lib/sentry.ts` wired in `apps/api/src/deps/reporter.ts`, the reporter's own factory file); `beforeSend` scrubs emails, tokens, cookies, auth headers, request bodies; tags `requestId` and app version.
9. **Legal documents:** `docs/legal/facts.yaml` (template with `REVIEW` placeholders: company, address, contact, **data controller** (incl. for waitlist emails collected before the company existed), jurisdiction, **EU/UK representative (GDPR Art. 27 — verify whether required)**, processors list with purpose + **location and cross-border transfer basis** (PDPA/GDPR), retention schedule (04 §14 incl. backups/PITR window), age policy, AI disclosure incl. **AI characters in Scenes**, subscription terms (prices, trial, renewal, cancellation, **refunds per platform** (D42), **EU/UK withdrawal right**), **business-transfer clause** (data may transfer to a buyer of the business under the same policy)) → `scripts/legal-render.mjs` generates `privacy.md`, `terms.md`, `ai-disclosure.md`, `subscription-terms.md` in `en`, plus `th` versions marked **REVIEW (native legal translation)**; checks every processor in `AI_PROCESSORS` and 04 §14 appears.
10. **Acknowledgements** (`settings/acknowledgements`): renders `apps/app/assets/licenses.json` (generated by `pnpm licenses:notices`, T10) — package, licence, attribution text (incl. OFL-1.1 fonts, CC-BY-4.0).
**Acceptance (B2)** — `analytics.test.ts` (every emitted event validates; an `email` property is rejected; EU locale → no PostHog network call before opt-in; the SDK is initialised with autocapture, replay and pageview capture off; a URL-like property is sanitised; linking calls the id-linking API once), `sentry.test.ts` (`beforeSend` removes emails, bearer tokens and cookies on app and API fixtures), `legal-render.test.mjs` (output lists every processor with location, contains the subscription terms incl. refunds and withdrawal, the transfer clause and the AI-character disclosure; missing facts fail with a clear message; `th` outputs carry REVIEW).
- axe clean on onboarding, Me, privacy and help; `pnpm verify:task T36.<run>` passes.

## Out of scope
Paywall internals (T35), store metadata and age-rating answers (T37.B), the site's legal pages and web deletion page (T38).

## Verification commands
```powershell
pnpm --filter @repo/app test -- onboarding account privacy help analytics
pnpm --filter @repo/api test -- sentry
pnpm test:scripts
pnpm e2e:web -- onboarding.spec.ts account.spec.ts
pnpm verify:task T36.A   # / T36.B1 / T36.B2
```

## Owner inputs needed
Fill `docs/legal/facts.yaml`; lawyer review (~$500–1,500, O-19) incl. the Thai versions; PostHog and Sentry projects (company-owned); support mailbox (O-29). **If absent:** documents keep `REVIEW` markers and the beta does not open (DC3).

## Pitfalls
- Apple 5.1.1(v): deletion must complete in the app (no "email us").
- Don't request notification permission at launch.
- The blocked screen sends nothing at all.

## Split plan
- **T36.A** items 1–3. Acceptance: `flow.test.tsx`, `onboarding.spec.ts`.
- **T36.B1** items 4–6. Acceptance: `delete.test.tsx`, `feedback.test.tsx`, `account.spec.ts`.
- **T36.B2** items 7–10. Acceptance: `analytics.test.ts`, `sentry.test.ts`, `legal-render.test.mjs`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T36.A"`, `"T36.B1"` or `"T36.B2"`).
