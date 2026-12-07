---
id: "T15"
title: "UI tokens (AA), tone palette + glyphs, Feel kit (haptics, single-pitch earcons, motion), primitives, bidi/RTL; i18n with per-feature namespaces"
milestone: "M2"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "ui (A, B) · i18n (C)"
size: "M+split"
depends_on: ["T10", "T11.A"]
scope_paths: ["packages/ui/src/**", "packages/ui/test/**", "packages/ui/earcons/**", "packages/ui/scripts/**", "packages/ui/jest.config.js", "packages/ui/vitest.config.ts", "packages/ui/package.json (scripts only)", "packages/i18n/src/**", "packages/i18n/locales/**", "packages/i18n/scripts/**", "packages/i18n/test/**", "packages/i18n/package.json (scripts only)"]
acceptance_tests: ["packages/ui/test/contrast.test.ts", "packages/ui/test/feel.test.ts", "packages/ui/test/earcons.test.ts", "packages/ui/test/tone-text.test.tsx", "packages/ui/test/primitives.test.tsx", "packages/ui/test/rtl.test.tsx", "packages/i18n/test/i18n.test.ts"]
preinstalled_deps: ["(A) none beyond the scaffold", "(B) expo (same SDK as D43), react, react-native, react-native-web, react-dom, react-native-svg, react-native-reanimated, jest-expo, @testing-library/react-native, @expo-google-fonts/noto-sans-thai-looped (verify package name)", "(C) i18next, react-i18next"]
owner_inputs: "none"
---

# T15 · UI tokens, Feel kit, i18n

## Goal
Make "super interactive" concrete and testable before any screen exists: accessible design tokens, the **tone colour + contour glyph** system, the **FeelEvent** map (haptic, earcon, motion, reduced-motion for every event), **percussive single-pitch earcons proven flat by test**, primitives, a **bidi-isolation helper with an RTL check**, and the i18n package with **one namespace file per feature** so parallel UI tasks never edit the same locale file.

## Prepare (orchestrator)
- **T15.A:** scaffold `packages/ui/{package.json (@repo/ui; scripts test = "vitest run && jest --passWithNoTests", test:vitest, test:jest), tsconfig.json, vitest.config.ts (include *.test.ts), jest.config.js (preset jest-expo, testMatch *.test.tsx)}`; no deps yet (Vitest from the root).
- **T15.B:** `-Deps "<B list, pinned>" -DepsFilter "@repo/ui"`.
- **T15.C:** scaffold `packages/i18n/{package.json (@repo/i18n; scripts test, gen, i18n:lint), tsconfig.json}`; `-Deps "i18next@<pin> react-i18next@<pin>" -DepsFilter "@repo/i18n"`.
- Runner convention (used by `verify:task`): in `packages/ui`, `*.test.ts` run under Vitest (`test:vitest -- <files>`), `*.test.tsx` under jest-expo (`test:jest -- <files>`).

## Context (read first)
- Plan `03-experience-design.md` §1 (Feel Contract), §6.3 (FeelEvent catalogue — implement exactly those events), §6.4 (motion tokens), §6.5 (haptics), §6.6 (sound design), §8 (accessibility, incl. bidi and RTL readiness), §9 (i18n), §10 (tone table).
- `@repo/core` (T11.A) exports tone systems (`thai5` etc.) and the language registry — import metadata from there; don't duplicate. T11.A is a **hard** dependency.
- The prototype's accent `#FF6B00` with white text is 2.86:1 — fails AA [FE].

## Depends on
T10, T11.A. T15.B depends on T15.A. T15.C depends only on T10 and T11.A (runs in the i18n lane in parallel with A/B).

## Run A — tokens, contrast, motion, Feel, earcons (`@repo/ui`, Vitest)
1. `tokens.ts`: semantic colours for light and dark (`bg`, `surface`, `surfaceRaised`, `text`, `textMuted`, `accent`, `onAccent`, `success`, `warning`, `danger`, `focus`, `border`), spacing, radii (12 px card radius), type scale (with a large-text multiplier), and **tone colours** `tone.th.{mid,low,falling,high,rising}` for both themes.
2. `contrast.ts`: WCAG relative-luminance contrast + the list of text/background pairs actually used.
3. `motion.ts`: durations `instant 80, quick 160, base 240, slow 360` ms; springs `snappy {damping 20, stiffness 300}`, `gentle {damping 15, stiffness 120}`; `reducedMotion` replacements.
4. `feel.ts`: `type FeelEvent = 'tap'|'select'|'mic_press'|'mic_release'|'result_arrived'|'catch'|'correct'|'close'|'tone_issue'|'wrong'|'goal_met'|'session_complete'|'undo_available'|'offline'|'error'`; `FEEL: Record<FeelEvent, { haptic: HapticKind|null; earcon: EarconId|null; motion: MotionPreset; reducedMotion: MotionPreset }>` exactly per 03 §6.3; `createFeel({ haptics, requestEarcon, settings })` → `emit(event)` honouring settings (haptics off, sounds off, reduced motion) and a **haptic budget of ≤1 per 150 ms**.
5. `earcons/`: `scripts/gen-earcons.mjs` synthesising 5 WAVs (≤250 ms, 44.1 kHz mono): `tock`, `pop`, `swish` (filtered noise, unpitched), `thud`, `chime3` (three strikes at the **same** pitch); committed WAVs + manifest.
**Acceptance (A):** `contrast.test.ts` (every listed pair ≥4.5:1 in both themes incl. `onAccent` on `accent`); `feel.test.ts` (every event has all four mappings; reduced motion never animates translation/scale >150 ms; haptics off → no haptic call; two emits within 150 ms → one haptic); `earcons.test.ts` (YIN/autocorrelation over each pitched earcon's voiced frames stays within ±50 cents of its median; `swish` has no pitch glide >50 cents; none >250 ms).

## Run B — glyphs, ToneText, primitives, bidi (`@repo/ui`, jest-expo)
6. `ToneGlyph.tsx` (react-native-svg): thai5 contours (mid flat middle, low flat low, falling rise-then-fall, high rise to top, rising dip-then-rise); `mandarin4n` and `viet6` glyph sets too.
7. `ToneText.tsx`: syllables `{text, rom, tone}` as chips with colour **and** glyph; `accessibilityLabel` like "sà, low tone" (tone name via an injected `t` function); tap → `onSyllablePress`, long-press → `onSyllableLongPress`; `showRomanization`/`showScript` props.
8. `fonts.ts`: per-script font stacks from the registry; Noto Sans Thai Looped (OFL-1.1) for learning text.
9. `bidi.ts` + `<BidiText>`: wraps mixed-direction runs (Thai script, romanization, an Arabic gloss) with Unicode isolates (`\u2068…\u2069` FSI/PDI) on native and `dir`/`unicode-bidi: isolate` on web; sets `lang` and `dir` from the registry.
10. Primitives (work on web via react-native-web): `Button`, `IconButton` (requires `accessibilityLabel`), `Card`, `Chip`, `Sheet`, `Toast`, `ProgressRing`; press feedback scale 0.97 within `instant`; layout uses logical `start`/`end` properties only.
**Acceptance (B):** `tone-text.test.tsx` (a glyph for every toned syllable; label contains the tone name; nothing by colour alone); `primitives.test.tsx` (render under jest-expo; `IconButton` without a label fails type-check via `@ts-expect-error`); `rtl.test.tsx` (with `I18nManager.forceRTL(true)` mocked, a `Card` with `start` padding and a `ToneText` row snapshot mirror correctly; `BidiText` output contains FSI/PDI around an Arabic gloss inside Thai text).

## Run C — i18n (`@repo/i18n`)
11. Resources **per namespace**: `locales/<lang>/<namespace>.json` for `en`, `th` (namespaces now: `common` (tab names, buttons), `errors` (every error code from `@repo/core`, friendly per 03 §11), `sayit` (verdicts), `offline`, `a11y` (tone names)); later tasks add their **own** namespace files only.
12. `scripts/gen-locales.mjs` (`gen` script) writes the gitignored `src/generated/resources.ts` importing every namespace file (static imports, works in Metro and Node); `createI18n(locale)`.
13. Pseudo-locales: `pseudo` (`[!! Ŧŕåñšļåţé !!]`, +30% length) and **`pseudo-rtl`** (strings wrapped in RLM/RLE markers and `dir: 'rtl'`), both generated at runtime from `en`.
14. `scripts/lint.mjs` (`i18n:lint`): every `en` key exists and is non-empty in `th` across all namespaces; no unknown placeholders; plural forms consistent; a namespace file present in one language only fails.
**Acceptance (C):** `i18n.test.ts` (lint passes on the repo; a fixture with a missing `th` key fails; every error code has `en` and `th`; generated resources include a namespace added as a new file without touching any other file; `pseudo-rtl` returns `dir: 'rtl'`).

## Out of scope
Screens, navigation, platform haptics (an injected port; T16 provides it), the ESLint no-literal-string rule (T16.A).

## Verification commands
```powershell
pnpm --filter @repo/ui test
pnpm --filter @repo/i18n test
pnpm i18n:lint
pnpm verify:task T15.A   # / T15.B / T15.C
```

## Owner inputs needed
None. (A native reviewer later rewrites the `th` strings before launch — business track B3.)

## Pitfalls
- Earcon synthesis: keep a fixed fundamental; no pitch bends from envelopes.
- Don't import `expo-haptics` here — haptics are an injected port.
- Thai UI strings are placeholders until native review, listed in `locales/th/_review.json`.

## Split plan
- **T15.A** items 1–5 (lane ui). Acceptance: `contrast.test.ts`, `feel.test.ts`, `earcons.test.ts`.
- **T15.B** items 6–10 (lane ui). Acceptance: `tone-text.test.tsx`, `primitives.test.tsx`, `rtl.test.tsx`.
- **T15.C** items 11–14 (lane i18n). Acceptance: `i18n.test.ts`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T15.A"`, `"T15.B"` or `"T15.C"`).
