---
id: "T07"
title: "Spike — native streamed audio playback and PCM microphone capture (gate G0)"
milestone: "M1"
repo: "new — C:\\\\Projects\\\\sayloop, folder spikes/audio-spike (standalone, NOT part of the workspace)"
lane: "spike-audio"
size: "M+split"
depends_on: ["T01"]
scope_paths: ["spikes/audio-spike/src/audio/**", "spikes/audio-spike/test/**", "spikes/audio-spike/server/**", "spikes/audio-spike/README.md", "spikes/audio-spike/app/**", "spikes/audio-spike/src/platform/**", "spikes/audio-spike/src/dom/**", "spikes/audio-spike/eas.json"]  # union; per-run scopes in "Split plan"
acceptance_tests: ["spikes/audio-spike/test/ndjson.test.ts", "spikes/audio-spike/test/pcm.test.ts", "spikes/audio-spike/test/scheduler.test.ts", "spikes/audio-spike/test/wav.test.ts", "spikes/audio-spike/test/pitch.test.ts", "spikes/audio-spike/test/fake-tts.test.ts"]
preinstalled_deps: ["vitest", "typescript"]  # run A; run B's Expo deps come from the orchestrator-created project
owner_inputs: "EAS account; iPhone + mid-range Android (O-17); Apple Developer account (org preferred; Android-first if pending); prototype access code for the \"stream from prototype\" screen"
---

# T07 · Spike: native streamed audio + PCM mic

## Goal
A throwaway Expo development-build app that proves (or disproves) on real devices the two audio capabilities the platform decision rests on: **(1) streaming NDJSON PCM from our API into `react-native-audio-api` via `expo/fetch`**, and **(2) capturing microphone PCM and encoding 16 kHz mono WAV** — and exercises the two pre-agreed fallbacks so gate G0 can choose without more code. It also proves the app plays audio with **react-native-audio-api's prebuilt FFmpeg disabled** (licensing, 04 §13).

## Context (read first)
- Plan: `04-architecture.md` §1.3 (G0 criteria, Fallback A unary file, Fallback B Expo DOM component), §1.4 (platform matrix), §13 (no LGPL/GPL native binaries shipped); `05-roadmap.md` §2 (DC0).
- Wire format (keep exactly): each line is JSON `{"audioBase64": "<base64 PCM16 LE mono>", "sampleRate": 24000}`; the stream ends with `{"done": true}` (or `{"done": true, "url": "..."}`) or `{"error": "<CODE>"}`. Lines can be split across network chunks.
- Reference algorithm (read-only copy by the orchestrator): `docs/reference/prototype/streaming-audio.js.txt` — parse NDJSON, decode PCM16 → Float32, schedule `AudioBufferSourceNode`s back to back at `max(currentTime + 0.03, nextAt)`, never cache partial audio, idempotent stop.
- Plain React Native `fetch` has no streaming body; `expo/fetch` does (verify in `node_modules`). Hermes may lack some Web APIs; don't depend on `TextDecoderStream`.
- There is no `verify-task` yet: the Verification commands are the definition of done.

## Depends on
T01. Run B depends on run A. The device run can stream from the gated prototype once P0 is deployed, but must also work with the local fake server.

## Run A — pure modules + fake server (Codex)
**Prepare:** `.\codex-task.ps1 -Stage prepare -TaskId T07.A -Repo C:\Projects\sayloop -WorkDir spikes\audio-spike -IgnoreWorkspace -Scaffold C:\Projects\sayloop-scaffolds\T07.A -Deps "vitest@<pin> typescript@<pin>"` (scaffold = `spikes/audio-spike/{package.json (name audio-spike, private, type module, scripts test/typecheck), tsconfig.json}` + `docs/reference/prototype/streaming-audio.js.txt`), then acceptance tests, `-Stage seal`, `-Stage run -VerifyCmd "pnpm -C spikes/audio-spike test && pnpm -C spikes/audio-spike exec tsc --noEmit"`.

1. **`src/audio/`** (pure TS, unit-tested):
   - `ndjson.ts` — incremental line reader over `Uint8Array` chunks (lines split across chunks, multiple lines per chunk; 4 MB per-line cap).
   - `pcm.ts` — base64 PCM16 LE → `Float32Array`.
   - `scheduler.ts` — schedules chunks with a **200 ms jitter pre-buffer** (don't start until ≥200 ms is queued or the stream ended), counts underruns (next chunk scheduled later than the previous end + 20 ms), idempotent `stop()`, `dispose()` prevents further scheduling; injected `AudioContextLike` and clock.
   - `wav.ts` — Float32 mono → 16-bit PCM WAV (valid RIFF header); `resample.ts` — linear resampler (e.g. 48 kHz → 16 kHz).
   - `pitch.ts` — autocorrelation/YIN frame pitch estimate (for the informational ≥30 frames/s measurement).
2. **`server/fake-tts.mjs`** (Node, no deps) exporting **`createHandler()`** (a `(req, res)` handler) plus a CLI entry that listens on `0.0.0.0:8787`: `GET /stream?ms=3000&chunkMs=100&delayMs=50` streams NDJSON of a 440 Hz tone at 24 kHz with a small leading delay; `GET /tone.wav` returns the same tone as WAV. **Tests call `createHandler()` in-process with mock `req`/`res` objects — no port is opened.**
3. `README.md` (how to run the fake server on the LAN for the device run).

**Acceptance (run A)**
- [ ] `ndjson.test.ts`: a JSON line split at every byte offset across two chunks decodes identically; two lines in one chunk decode as two; a >4 MB line errors.
- [ ] `pcm.test.ts`: `0x0000 → 0`, `0x7FFF → ~1`, `0x8000 → -1`.
- [ ] `scheduler.test.ts` (fake context + clock): nothing starts before 200 ms is queued unless the stream ended; contiguous chunks → zero underruns; a delayed chunk increments underruns; after `stop()` late chunks never schedule; `dispose()` prevents scheduling; partial streams are not kept as a complete clip.
- [ ] `wav.test.ts`: RIFF, WAVE, fmt PCM=1, channels 1, 16000 Hz, 16-bit, data size correct; resampler 48→16 kHz length ratio 1/3 ±1 sample and a 440 Hz sine keeps its zero-crossing count ±2%.
- [ ] `pitch.test.ts`: synthetic 220 Hz sine estimated within ±3 Hz.
- [ ] `fake-tts.test.ts`: the in-process handler's `/stream` output decodes (via `ndjson.ts` + `pcm.ts`) to ≥2.9 s of audio and ends with `{"done":true}`.
- [ ] `tsc --noEmit` passes in the spike folder.

## Run B — Expo app, platform adapters, fallbacks (Codex, tsc-verified)
**Prepare (orchestrator):** create the Expo project with `create-expo-app` at the SDK chosen by D43 (pinned versions of `expo`, `expo-router`, `react-native-audio-api`, `expo-audio`, `expo-file-system`), move it into `spikes/audio-spike` keeping run A's files, set the plugin `["react-native-audio-api", { "disableFFmpeg": true, "disableStaticExternalLibs": true }]` in `app.json` (option names verified from the installed package's docs), commit as the scaffold, then paste the **chosen recorder API** below. `-Stage prepare -TaskId T07.B … -WorkDir spikes\audio-spike -IgnoreWorkspace -Scaffold …`, seal, run with `-VerifyCmd "pnpm -C spikes/audio-spike test && pnpm -C spikes/audio-spike exec tsc --noEmit"`.

```
<ORCHESTRATOR: recorder API chosen from node_modules for this SDK: either react-native-audio-api's recorder
 (class + method names + frame callback shape) or expo-audio's PCM stream (`useAudioStream`/AudioStream, sample
 format float32|int16, sampleRate option). Paste the exact import lines and a 10-line usage example.>
```

4. `app/*` screens (Expo Router), `eas.json` with a `development` profile (internal distribution) for iOS and Android.
5. **Platform adapters** `src/platform/`: `context.native.ts` (react-native-audio-api `AudioContext`) / `context.web.ts` (`window.AudioContext`, unlocked synchronously in the tap handler); `stream.native.ts` (`expo/fetch` streaming) / `stream.web.ts` (`fetch`); `recorder.native.ts` (the API pasted above) / `recorder.web.ts` (AudioWorklet capturing Float32 frames).
6. **Screens:** *Stream (fake)* — time-to-first-audio, underruns, duration, **Stop** with stop latency, **Replay** from the in-memory complete clip (no second request); *Stream (prototype)* — base URL + access code, `POST /api/unlock`, then `/api/translate/tts` with `{text, voice, stream:true}`; *Fallback A* — whole WAV from the fake server via `expo-audio`, time-to-first-audio; *Fallback B* — an Expo DOM component (`'use dom'`, `src/dom/*`) hosting the web scheduler, started by a tap; *Mic* — hold to record ≤10 s, pitch frames/s, 16 kHz mono WAV, "Save WAV" and "Send to prototype voice endpoint" (`POST /api/translate/voice?sourceLang=th&targetLang=en&tts=false`, `Content-Type: audio/wav`) showing the transcript; *Results* — copyable measurements + device model + OS version.

**Acceptance (run B)**
- [ ] `tsc --noEmit` passes; run A's tests still pass.
- [ ] `app.json` contains the `react-native-audio-api` plugin with FFmpeg disabled (orchestrator checks).

## Out of scope
Production code, design, the rebuild's packages, auth, billing, ADR writing (the orchestrator drafts `docs/adr/0001-platform-expo-universal.md` and `docs/adr/0002-native-audio.md` from the plan and the device results).

## Verification commands
```powershell
pnpm -C spikes/audio-spike install --ignore-workspace --frozen-lockfile
pnpm -C spikes/audio-spike test
pnpm -C spikes/audio-spike exec tsc --noEmit
```

## Owner inputs needed (device run = checklist DC0, after run B merges)
`eas build --profile development --platform android` (and `ios` once the Apple account is active), install on devices, run the fake server on the PC (same Wi-Fi), run every screen, paste the Results block into ADR 0002. **G0 pass:** first audio <1 s on LAN, no audible gaps (underruns 0 at 1.0x), Stop ≤100 ms, replay without a request, mic WAV transcribed — **with FFmpeg disabled**. If streaming fails on a platform → record Fallback A or B as the choice. ADR 0002 also records whether `expo-audio`'s PCM stream can serve as the single recorder adapter on iOS, Android and web.

## Pitfalls
- Unlock/resume the web AudioContext **synchronously inside the tap handler** before any `await` (iOS autoplay rules).
- Don't rely on `TextDecoder` streaming mode on Hermes — decode per line after splitting bytes on `\n` (0x0A).
- The fake server must bind `0.0.0.0`, not `localhost`, for phones to reach it (CLI mode only; tests never bind).
- Keep everything inside `spikes/`; nothing here is imported by the product later (T13 ports the algorithm properly).

## Split plan
- **T07.A** Run A. Scope: `src/audio/**`, `test/**`, `server/**`, `README.md`. Acceptance: the six unit tests above.
- **T07.B** Run B. Scope: `app/**`, `src/platform/**`, `src/dom/**`, `eas.json`. Acceptance: `tsc --noEmit` + run A's tests (read-only); device checks at DC0.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T07.A"` or `"T07.B"`), with the device checklist in `owner_actions_needed`.
