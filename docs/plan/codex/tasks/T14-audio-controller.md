---
id: "T14"
title: "AudioController state machine (specs U1–U14) with earcon priority"
milestone: "M2"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "audio"
size: "M"
depends_on: ["T13"]
scope_paths: ["packages/audio/src/controller/**", "packages/audio/src/index.ts", "packages/audio/test/controller/**"]
acceptance_tests: ["packages/audio/test/controller/controller.test.ts", "packages/audio/test/controller/earcons.test.ts"]
preinstalled_deps: []  # @vitest/coverage-v8 is already provided by the root/@repo/config (T10)
owner_inputs: "none"
---

# T14 · AudioController (U1–U14)

## Goal
One state machine that owns **every** playback in the app (translator results, cards, scenes, Tone Duel, earcons), replacing the prototype's five overlapping audio handles and four copy-pasted teardown blocks. The prototype's 17 UI audio tests become controller specs **U1–U13** (U9 has a/b/c), plus **U14** (the Stop-button bug) and earcon-priority specs **E1–E3**.

## Prepare (orchestrator)
References committed to `main` first (see Context). Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T14 -Repo C:\Projects\sayloop -Base main
```

## Context (read first)
- Reference (read-only, committed to `main` by the orchestrator as `docs/reference/prototype/{streaming-ui.test.cjs.txt, translation-speed.test.cjs.txt, index-audio-excerpt.html.txt}` — the excerpt holds `requestSpeechAudio`, `playTranslationAudio`, `playAudio` and the stop logic). The **request-identity pattern** (compare the request object before mutating state) must be kept. The per-test mapping to U-specs is in `04-architecture.md` §15.3.
- Plan `04-architecture.md` §8 item 7, §15.1 (U-spec table); `03-experience-design.md` §1 rules 2–5 (text first, interruptible, target audio wins, earcons single-pitch).
- `Player` from T13 is used for streams.

## Depends on
T13.

## Scope (build exactly this)
1. `src/controller/ports.ts`:
   - `SpeechSource { cacheKey(req): string; cachedUrl(req): Promise<string | null>; stream(req, signal): AsyncIterable<NdjsonObject> }` where `req = { text, lang, voice, style: 'normal'|'slow' }`;
   - `ClipPlayer { play(input: { url } | { clip }, opts: { rate }): ClipHandle }` with `ClipHandle { stop(): void; onEnded(cb): void; onError(cb): void }`;
   - `AudioCache { get(key): Promise<Clip | null>; put(key, clip): Promise<void> }`;
   - `EarconPlayer { play(id: EarconId): void }`.
2. `src/controller/controller.ts` — `createAudioController(ports, { createPlayer, now })` exposing:
   - `playSpeech(req, { reason: 'auto'|'user', owner: 'translation'|'card'|'scene'|'duel' })`, `stop()`, `clear()` (stop + forget current result), `setVoice(v)`, `setAutoPlay(b)`, `setRate(r)`, `requestEarcon(id)`, `prime()` (synchronous unlock for gesture handlers), `subscribe(listener)`, `getState()`.
   - State: `{ status: 'idle'|'loading'|'streaming'|'playing'|'error'; owner?; requestId?; stopVisible: boolean; errorCode?; canRetry: boolean }`. **`stopVisible` is true whenever audio is loading, streaming or playing** — derived, never set by async callbacks from a previous clip (U14).
   - Rules: a new `playSpeech` aborts and stops any previous request/clip first (within the same tick); every async continuation checks the request identity before mutating state; cache order = in-memory/`AudioCache` → `cachedUrl` → stream; a complete stream is stored in `AudioCache` under `cacheKey` (**never a partial one**); errors keep the text (the controller never clears results on error) and set `canRetry`.
   - **Earcons:** `requestEarcon` plays immediately only when status is `idle`; otherwise it is queued and played after the current speech ends **unless** another speech starts first (then dropped); an earcon never plays while status is `loading|streaming|playing`.
3. Tests (titles prefixed by spec ID), using fake ports and the T13 fake context:
   - **U1** streamed speech plays before completion and replays without a new request (auto-play on and off);
   - **U2** `clear()` aborts the upstream request and stops queued audio;
   - **U3** a card with no cached audio streams it, then stores it under its cache key for replay;
   - **U4** starting translation playback cancels a playing card stream (one controller);
   - **U5** `setVoice` stops the old stream before starting the selected voice (when auto-play is on);
   - **U6** stream errors keep text, allow retry, and never cache partial audio;
   - **U7** (controller level) speech requests never block text: `playSpeech` resolves immediately with `loading` and results can be shown/saved before speech finishes;
   - **U8** Play requests speech once, then reuses the clip;
   - **U9a/b/c** pending speech can never play after `clear()` / `stop()` / a new `playSpeech`;
   - **U10** voice changes discard late audio and use the selected voice;
   - **U11** turning auto-play off cancels pending automatic speech;
   - **U12** speech failure keeps the translation and a user Play retries;
   - **U13** changing voice with auto-play off requests nothing until Play;
   - **U14** replaying a clip never hides Stop while audio plays (the old clip's asynchronous `ended/pause` callback must not flip `stopVisible` for the new clip);
   - **E1** earcon during playback is deferred until the clip ends; **E2** a deferred earcon is dropped if new speech starts; **E3** earcons never overlap `loading|streaming|playing`.

## Out of scope
Platform adapters (T25), UI (T26+), the Feel map itself (T15).

## Files and directories
`packages/audio/src/controller/{ports.ts, controller.ts, state.ts}`, exports in `packages/audio/src/index.ts`, tests in `packages/audio/test/controller/`.

## Acceptance criteria
- [ ] U1–U14 and E1–E3 pass; each test title starts with its spec ID.
- [ ] 100% branch coverage on `state.ts` transitions (Vitest `coverage.thresholds` for that file, provider `v8` from `@repo/config`).
- [ ] `pnpm verify:task T14` passes.

## Verification commands
```powershell
pnpm --filter @repo/audio test -- controller
pnpm verify:task T14
```

## Owner inputs needed
None.

## Pitfalls
- The prototype bug behind U14: pausing the previous `Audio` element fires `pause` asynchronously after the new clip set Stop visible. Tie every callback to the handle that created it and ignore callbacks from stale handles.
- Don't use real timers; use the injected `now` and fake timers.
- Keep the controller free of React; a hook wrapper comes in T25.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T14"`).
