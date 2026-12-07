---
id: "T26"
title: "Translate screen — language bar, composer, inline stage text, result card with tone-coloured romanization, audio row, copy/share"
milestone: "M4"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "app"
size: "M"
depends_on: ["T25", "T23"]
scope_paths: ["apps/app/app/(tabs)/translate.tsx", "apps/app/src/features/translate/{LanguageBar,Composer,ResultCard,ReportSheet,useTranslate,language-picker}*.{ts,tsx}", "apps/app/src/features/consent/{ConsentSheet,ensureConsent,consent-store}*.{ts,tsx}", "apps/app/test/translate/**", "apps/app/test/consent/**", "apps/app/e2e/translate.spec.ts", "packages/i18n/locales/en/translate.json", "packages/i18n/locales/th/translate.json", "packages/i18n/locales/en/consent.json", "packages/i18n/locales/th/consent.json"]
acceptance_tests: ["apps/app/test/translate/language-bar.test.tsx", "apps/app/test/translate/result-card.test.tsx", "apps/app/test/consent/consent-sheet.test.tsx", "apps/app/e2e/translate.spec.ts"]
preinstalled_deps: ["expo-clipboard", "expo-sharing"]
owner_inputs: "none"
---

# T26 · Translate screen

## Goal
The best Thai translator a learner has used: **text first**, audio streaming behind it, every syllable **coloured by tone with a contour glyph**, the learner's ครับ/ค่ะ form, and an interface that never blocks — the daily reason to open the app.

## Prepare (orchestrator)
Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T26 -Repo C:\Projects\sayloop -Base main -Deps "expo-clipboard@<pin> expo-sharing@<pin>" -DepsFilter "@repo/app"
```

## Context (read first)
- Plan `03-experience-design.md` §4.1 (Translate screen, step by step), §1 (Feel Contract), §6.2 (latency budgets), §8 (a11y), §9 (lang/dir on every text), §10 (th-tmr, tone table); `04-architecture.md` §5.1 (`/v1/translate`), §4.1 (registry: tiers, dir, fonts, voices).
- Prototype problems to fix [FE]: pair resets every load; swap does nothing on auto and doesn't swap text; detected language never shown; full-screen blocking spinner; errors as raw text; 5 source actions wrap into 3 rows at 375 px; Arabic renders LTR.
- Components from `@repo/ui` (`ToneText`, `Chip`, `Button`, `Toast`…), `useAudioController`, `useFeel`, API client (T25).

## Depends on
T25, T23.

## Scope (build exactly this)
1. `features/translate/LanguageBar.tsx`: source (with Auto) and target pickers as searchable sheets (by English and native names), **recents** (max 5) on top, the pair **persisted** in settings; **Swap** uses the detected language when source is Auto and **swaps the texts** (source ← translation); detected-language chip under the source box.
2. `Composer.tsx`: multiline input with character counter (2,000 max, warning at 1,800), `lang`/`dir` from the source language, submit button, **Ctrl/Cmd+Enter** on web, mic and camera buttons (callbacks for T27), Clear (aborts audio via the controller).
3. **Inline progress:** stage text ("Translating…") under the composer with a skeleton result card; the input stays editable; a Stop/cancel link aborts the request. **No full-screen overlay.**
4. `ResultCard.tsx`: translation text via `BidiText` (`lang`/`dir`, learning font for Thai); `ToneText` romanization row (tap syllable → `playSpeech` of that syllable via the controller; long-press → slow); romanization/script toggles from profile; form chip ("ครับ · polite, male") or, for gendered Tier-B languages, the speaker-gender chip, and register note; **"auto"** tag for Tier-B languages; audio row: Play/Stop (bound to controller state: Stop visible whenever audio plays), **Slow** (requests `style: 'slow'`), voice picker (**the language's `voices` from the `@repo/core` registry**, provider-neutral ids), auto-play toggle (persisted); actions: **Learn this** (prop callback; T28.B wires), favourite (callback), **Copy** (clipboard with fallback), **Share** (native share / Web Share), and **Report** (overflow menu → `ReportSheet`: kinds wrong translation / offensive or harmful AI output (`ai_output_offensive`) / other + optional text → `POST /v1/reports` with target `{type:'translation', id: translationId}`; toast "Thanks — we'll check it").
5. **Errors:** inline error card with the friendly message from the code and **Retry**; `QUOTA_EXCEEDED` shows the upsell card (placement `quota_translate`, opens `/paywall`); `FORBIDDEN` for a missing consent opens the consent sheet (item 5b) and retries after a grant.
5b. **AI-processing consent** `features/consent/`: `ensureConsent('ai_processing')` shows `ConsentSheet` naming the processors (Google Gemini; OpenAI as fallback — `AI_PROCESSORS` from `@repo/core`) and what is kept (text and translations in your history; photos are not stored) → `POST /v1/consents { kind: 'ai_processing', version, granted: true }`; the result is cached in the consent store. Generic enough for other kinds (T33 adds the voice text).
6. **Auto-play:** on a user-initiated translate, `controller.prime()` runs synchronously in the submit handler; audio auto-plays if enabled.
7. **Feel:** `result_arrived` on result; `tap` on buttons; `error` on errors.
8. i18n keys for all strings in your own namespace files (`translate`, `consent`; en + th placeholders).

## Out of scope
Voice/photo capture (T27), Save & Learn and history (T28), offline search (T28).

## Files and directories
As in `scope_paths`.

## Acceptance criteria
- [ ] Unit: recents keep the last 5 unique languages; pair persists across a remount; swap with Auto + detected `en` → source `th`/target `en` (or vice versa) **and** texts swapped; swap disabled when nothing detected yet.
- [ ] Unit: ResultCard renders a glyph + accessibility label with the tone name for each Thai syllable; Tier-B result shows the "auto" tag; Stop visible iff controller status is loading/streaming/playing; the voice picker lists exactly the registry voices of the target language; Report sends `{type:'translation', id}` with the chosen kind.
- [ ] Consent sheet: shown before the first translate when `ai_processing` isn't granted, names both processors, records the consent, and is not shown again.
- [ ] Playwright (fake API): type → result appears (text before audio) → Play → Stop → Play again makes **zero** new `/v1/tts` requests; Slow requests `style: 'slow'`; Arabic target output has `dir="rtl"` and `lang="ar"`; swap after auto-detect works; copy puts text on the clipboard; axe: no serious/critical issues; at a 375×812 viewport there is no horizontal overflow and the source action buttons occupy ≤1 row and result actions ≤2 rows (bounding-box assertions).
- [ ] An HTML 502 from the API shows the friendly error with Retry, and Retry succeeds.
- [ ] `pnpm verify:task T26` passes.

## Verification commands
```powershell
pnpm --filter @repo/app test -- translate
pnpm e2e:web -- translate.spec.ts
pnpm verify:task T26
```

## Owner inputs needed
None (DC1 checks the feel on devices).

## Pitfalls
- Every user/model text node needs `lang` and `dir` (RN web maps `accessibilityLanguage`; set `dir` on web explicitly).
- Don't block the input while translating; cancel the previous request when a new one starts.
- Keep strings in i18n (the lint fails otherwise).

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T26"`).
