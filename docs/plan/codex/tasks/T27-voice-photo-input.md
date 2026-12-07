---
id: "T27"
title: "Voice input (our own 16 kHz WAV recorder, hold-to-talk) and photo input (camera or gallery, downscale, OCR/describe)"
milestone: "M4"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "app"
size: "M"
depends_on: ["T26"]  # and ADR 0002 (recorder choice, pasted below)
scope_paths: ["apps/app/src/platform/{recorder,imagePicker,imageResize}*.{ts,tsx}", "apps/app/public/recorder-worklet.js", "apps/app/src/features/translate/{VoiceButton,PhotoSheet,PhotoPreview,useVoiceTranslate,usePhotoTranslate}*.{ts,tsx}", "apps/app/src/features/translate/recorder-machine.ts", "apps/app/test/voice/**", "apps/app/test/photo/**", "apps/app/e2e/{voice,photo}.spec.ts", "apps/app/e2e/fixtures/** (read-only: orchestrator-provided)", "apps/app/playwright.config.ts (fake-media launch args only)", "packages/i18n/locales/en/capture.json", "packages/i18n/locales/th/capture.json"]
acceptance_tests: ["apps/app/test/voice/recorder-machine.test.ts", "apps/app/test/voice/wav-output.test.ts", "apps/app/test/photo/downscale.test.ts", "apps/app/e2e/voice.spec.ts", "apps/app/e2e/photo.spec.ts"]
preinstalled_deps: ["expo-image-picker", "expo-image-manipulator"]
owner_inputs: "none"
---

# T27 · Voice and photo input

## Goal
Replace the prototype's fragile inputs [FE]: voice uses **our own recorder producing 16 kHz mono WAV** on every platform (no MediaRecorder container problems), with hold-to-talk, a live level meter, a 60 s cap, distinct error messages and **tracks always released**; photos come from **camera or gallery**, are **downscaled on the device to 1600 px JPEG q0.8**, previewed, and translated via OCR or described ("What is this?").

## Prepare (orchestrator)
The WAV fixture and the pasted recorder API are committed before sealing. Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T27 -Repo C:\Projects\sayloop -Base main -Deps "expo-image-picker@<pin> expo-image-manipulator@<pin>" -DepsFilter "@repo/app"
```

## Context (read first)
- Plan `03-experience-design.md` §4.1 steps 2–3, §6.3 (`mic_press`/`mic_release` feel events); `04-architecture.md` §1.4 (recorder per platform), §5.1 (`/v1/translate/voice` WAV 16 kHz ≤60 s ≤2 MB; `/v1/translate/image` ≤1.5 MB, mode ocr|describe), §9.1 caps; ADR 0002 (native recorder library and any fallback).
- `@repo/audio`: `resample` (→16 kHz), `encodeWav`. API client from T25.
- Audio from voice/photo results plays through the AudioController; the mic release is a user gesture → call `controller.prime()` there.
- **Native recorder (pasted by the orchestrator from ADR 0002):**
```
<ORCHESTRATOR: the recorder API chosen at G0 (react-native-audio-api recorder or expo-audio PCM stream):
 exact import lines, start/stop calls, frame callback shape, sample format, iOS audio-session category calls.>
```
  If this block is still a placeholder, implement `recorder.native.ts` as a typed stub that throws `unsupported` and report `partial` for that item only.
- **Fixtures (orchestrator, read-only):** `e2e/fixtures/hello-th-16k.wav` (short synthetic/recorded clip for the fake mic). The large photo is **generated at test time** in the spec via a Playwright canvas (a ≥4000×3000 low-detail JPEG), so no image dependency is needed.
- Strings go in your own i18n namespace `capture`.

## Depends on
T26 (screen and composer callbacks), ADR 0002.

## Scope (build exactly this)
1. **Recorder port** `src/platform/recorder.ts` with `recorder.web.ts` (AudioWorklet `public/recorder-worklet.js` posting Float32 frames; `getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } })`) and `recorder.native.ts` (per ADR 0002); both emit frames + RMS level; `stop()` returns Float32 + sampleRate; **all tracks/streams stopped on stop, cancel and every error path**.
2. **State machine** `recorder-machine.ts`: `idle → requesting → recording → encoding → done | error(kind)` with kinds `permission_denied | no_device | insecure_context | unsupported | too_short | too_long`; **60 s auto-stop**; <0.5 s → `too_short`; timer; cancel.
3. `VoiceButton.tsx`: **hold-to-talk** (press-in start, release stop, slide away cancel) and **tap-to-toggle**; live level ring and timer; feel events; accessible label/state; distinct friendly messages per error kind (i18n).
4. `useVoiceTranslate`: resample to 16 kHz → `encodeWav` → `POST /v1/translate/voice?from=&to=` (raw body, `Content-Type: audio/wav`) → the transcript fills the editable source box, the result card shows the translation; audio via the controller (auto-play respected).
5. **Photo:** `PhotoSheet` (Camera · Gallery · "What is this?"), permissions handled with friendly messages; `imageResize.native.ts` (expo-image-manipulator: long edge 1600, JPEG 0.8) and `imageResize.web.ts` (canvas/`createImageBitmap`, same output; pure helper `fitWithin(w, h, 1600)`); `PhotoPreview` (image + mode switch OCR/Describe + Retake + Translate; crop is optional and not required for acceptance); `usePhotoTranslate` → `POST /v1/translate/image?mode=` → OCR text into the source box + translation; describe mode shows the description in the learner's native language and the translation.
6. Playwright config: Chromium launched with `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream --use-file-for-fake-audio-capture=<e2e/fixtures/hello-th-16k.wav>`; WebKit runs photo tests only.

## Out of scope
Say it (T33) (it reuses this recorder), scenes (T34), history/save (T28).

## Files and directories
As in `scope_paths`. The WAV fixture is provided by the orchestrator (read-only); the large JPEG is generated inside `photo.spec.ts`.

## Acceptance criteria
- [ ] Machine: 60 s cap auto-stops (fake timers); <0.5 s → `too_short`; each platform error maps to its kind; cancel returns to idle; **stop is called on the stream in every terminal state** (spy).
- [ ] WAV output: header 16 kHz, mono, 16-bit; duration within ±50 ms of input.
- [ ] `fitWithin(4032, 3024, 1600)` → 1600×1200; portrait 3024×4032 → 1200×1600; small images unchanged.
- [ ] Playwright voice (Chromium fake mic): hold → release → the request is `audio/wav` with a valid RIFF header at 16 kHz (inspected via `page.route`), transcript appears in the source box, translation renders; after completion the media track `readyState` is `ended` (exposed via a test hook).
- [ ] Playwright photo: selecting the large fixture uploads an image whose decoded dimensions have a long edge ≤1600 and body size ≤1.5 MB; OCR text lands in the source box; describe mode makes one request with `mode=describe`.
- [ ] Denied permission (Playwright permission override) shows the permission message, not a generic error.
- [ ] `pnpm verify:task T27` passes.

## Verification commands
```powershell
pnpm --filter @repo/app test -- voice photo
pnpm e2e:web -- voice.spec.ts photo.spec.ts
pnpm verify:task T27
```

## Owner inputs needed
None. DC1 verifies real microphones on iOS and Android.

## Pitfalls
- AudioWorklet modules must be served from the app origin (`public/`), respecting the CSP `worker-src`/`script-src 'self'`.
- iOS requires the audio session category for recording (native adapter per ADR 0002) — restore playback category after recording.
- Never send the client's `Content-Type` for images blindly — the server checks magic bytes anyway; send `image/jpeg` after downscaling.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T27"`).
