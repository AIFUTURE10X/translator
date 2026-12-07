---
id: "T13"
title: "Streaming audio Player ported to TypeScript (specs A1–A7) + NDJSON, PCM, WAV, resampler"
milestone: "M2"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "audio"
size: "M"
depends_on: ["T10"]
scope_paths: ["packages/audio/src/**", "packages/audio/test/**", "packages/audio/tsconfig.json", "packages/audio/package.json (scripts only)"]
acceptance_tests: ["packages/audio/test/player.test.ts", "packages/audio/test/ndjson.test.ts", "packages/audio/test/codec.test.ts"]
preinstalled_deps: []  # vitest comes from the root/@repo/config; the package itself is scaffolded by the orchestrator
owner_inputs: "none"
---

# T13 · Streaming audio Player (A1–A7)

## Goal
Port the prototype's production-grade streaming player (`public/streaming-audio.js`) to a typed, platform-neutral package **without changing its logic**, add a 200 ms jitter pre-buffer, and make the prototype's five player tests the named acceptance specs **A1–A5**, plus **A6–A7**.

## Prepare (orchestrator)
The package doesn't exist yet, so nothing is installed with `--filter`. The scaffold `C:\Projects\sayloop-scaffolds\T13` contains `packages/audio/package.json` (`@repo/audio`, private, `type: module`, `exports` → `src/index.ts`, scripts `test`/`typecheck`/`lint` using the `@repo/config` presets, `devDependencies: { "@repo/config": "workspace:*" }`) and `packages/audio/tsconfig.json`. The prototype references are committed to `main` beforehand as `docs/reference/prototype/{streaming-audio.js.txt, audio-context.cjs.txt, streaming-audio.test.cjs.txt}` (non-test extensions, outside test globs).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T13 -Repo C:\Projects\sayloop -Base main -Scaffold C:\Projects\sayloop-scaffolds\T13
# acceptance tests → commit → -Stage seal → -Stage run (background)
```

## Context (read first)
- Reference files (read-only, in `docs/reference/prototype/`): `streaming-audio.js.txt` (UMD Player), `audio-context.cjs.txt` (fake AudioContext), `streaming-audio.test.cjs.txt` (the 5 tests). Port their logic; never import them.
- Wire format (unchanged): NDJSON lines `{"audioBase64": "<PCM16 LE mono base64>", "sampleRate": 24000}`; terminal `{"done": true, "url"?: "…"}` or `{"error": "<CODE>"}`; lines may split across chunks; per-line size cap 4 MB; total cap 24 MB.
- Plan `04-architecture.md` §1.4 (web uses `window.AudioContext`; native uses `react-native-audio-api`'s Web-Audio-compatible context — injected, not imported here), §8, §15.1 (A1–A7).
- Behaviour to preserve: playback starts before the stream ends; `stop()` is idempotent and aborts the stream; partial audio is never returned as a complete clip; live rate changes reschedule remaining samples; stop settles even while `resume()` is pending. Rate is clamped to **0.8–1.2** (slow speech is a separate rendition, not a rate).

## Depends on
T10.

## Scope (build exactly this)
1. `src/ndjson.ts` — `createNdjsonReader(onLine)` consuming `Uint8Array` chunks, splitting on `0x0A`, UTF-8 decoding per line, enforcing caps; `readNdjson(stream: ReadableStream<Uint8Array> | AsyncIterable<Uint8Array>)` async iterator of parsed objects.
2. `src/pcm.ts` — base64 → `Int16Array` → `Float32Array`; `concatFloat32`.
3. `src/wav.ts` — `encodeWav(float32, sampleRate)` (16-bit PCM mono RIFF) and `decodeWav(bytes)`; `src/resample.ts` — linear resampler (any rate → 16 kHz).
4. `src/player.ts` — `class Player` with injected `{ createContext: () => AudioContextLike, now?: () => number }`:
   - `play({ source, signal }): Promise<{ status: 'complete' | 'stopped' | 'error'; clip?: { samples: Float32Array; sampleRate: number } }>` where `source` yields parsed NDJSON objects;
   - unlocking: `prime()` must be callable synchronously from a gesture and calls `context.resume()` without awaiting;
   - **jitter pre-buffer:** do not start the first source until ≥200 ms of audio is queued or the stream has ended;
   - scheduling at `max(currentTime + 0.03, nextAt)`; `setRate(r)` (clamped 0.8–1.2) reschedules remaining samples without replaying already played audio;
   - `stop()` idempotent (aborts via the signal, stops scheduled sources, resolves `play` with `stopped`); `dispose()` releases and forbids further scheduling;
   - returns `clip` only when the terminal `done` line arrived (never for partial/aborted/error streams);
   - events: `onStart`, `onEnd`, `onError(code)`.
5. `src/types.ts` — `AudioContextLike`, `AudioBufferLike`, `AudioBufferSourceLike` (the minimal subset used).
6. `test/fake-audio-context.ts` — TypeScript port of the reference fake context (same behaviour).
7. Tests with titles prefixed by spec ID:
   - **A1** plays received PCM before the response ends and keeps a complete clip for replay;
   - **A2** Stop cancels the stream; late chunks never play;
   - **A3** an interrupted response is not cached as a complete clip;
   - **A4** speed changes reschedule remaining samples without replaying the beginning;
   - **A5** Stop settles playback while the context is waiting for `resume()`;
   - **A6** the pre-buffer holds the start until ≥200 ms is queued or the stream ends (short clips still play);
   - **A7** nothing is scheduled after `dispose()`;
   - NDJSON: split-at-every-offset, multi-line chunk, oversize line, `{error}` terminal → `onError`;
   - codec: WAV header fields; decode(encode(x)) ≈ x; resample length ratio and 440 Hz zero-crossings ±2%.

## Out of scope
The AudioController state machine (T14), platform adapters (T25), caching (T22/T25).

## Files and directories
`packages/audio/{src/{index,types,ndjson,pcm,wav,resample,player}.ts, test/*}` (package.json and tsconfig.json come from the scaffold; you may only add scripts).

## Acceptance criteria
- [ ] A1–A7 and codec/NDJSON tests pass with the fake context.
- [ ] No DOM or React Native imports anywhere in `src/` (grep test); the context is always injected.
- [ ] `pnpm verify:task T13` passes.

## Verification commands
```powershell
pnpm --filter @repo/audio test
pnpm verify:task T13
```

## Owner inputs needed
None.

## Pitfalls
- Keep the reference algorithm's ordering of awaits; A5 depends on not awaiting `resume()` before stop can settle.
- `TextDecoder` is available in Node and browsers; on Hermes, decode per complete line (bytes up to `\n`) — never rely on streaming decode.
- Guard against `sampleRate` changes mid-stream (reject with `onError('PROVIDER_BUSY')`).

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T13"`).
