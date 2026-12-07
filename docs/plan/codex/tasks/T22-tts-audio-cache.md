---
id: "T22"
title: "@repo/storage (ObjectStore, AudioEncoder, audioKey) and /v1/tts with a content-addressed audio cache — stream tee → encode → upload once (specs S1–S9)"
milestone: "M3"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "api + storage"
size: "M"
depends_on: ["T19.B", "T21.B"]
scope_paths: ["packages/storage/src/**", "packages/storage/test/**", "packages/storage/tsconfig.json", "packages/storage/package.json (scripts only)", "apps/api/src/routes/tts.route.ts", "apps/api/src/services/audio/**", "apps/api/src/deps/{object-store,audio-encoder}.ts", "apps/api/test/tts.test.ts", "apps/api/test/factories/tts.ts", "license-exceptions.json"]
acceptance_tests: ["apps/api/test/tts.test.ts", "packages/storage/test/audio-key.test.ts", "packages/storage/test/r2.test.ts", "packages/storage/test/encoder.test.ts"]
preinstalled_deps: ["aws4fetch", "<MP3 encoder chosen and pinned by the orchestrator — see Context>"]  # into @repo/storage (scaffolded); @repo/api gets "@repo/storage": "workspace:*"
owner_inputs: "none to build (R2 bucket + CDN domain for the live smoke in T24.B1)"
---

# T22 · Storage package, TTS endpoint and audio cache

## Goal
Speech that starts fast and is paid for **once**: `/v1/tts` returns a CDN URL on a cache hit with **zero provider calls**, otherwise streams NDJSON PCM (prototype wire format) while collecting it, and **only if the stream completes** encodes MP3 and uploads **exactly once**, ending with `{done:true, url}`. The storage ports live in a package (`@repo/storage`) so the content CLI (T29.C) reuses the same object store, encoder and keys. The prototype's server stream tests become **S1–S4**, plus **S5–S9**.

## Prepare (orchestrator)
Scaffold `packages/storage/{package.json (@repo/storage; scripts test/typecheck/lint), tsconfig.json}` and add `"@repo/storage": "workspace:*"` to `apps/api/package.json` → `-Deps "aws4fetch@<pin> <encoder>@<pin>" -DepsFilter "@repo/storage"` → commit the prototype handler as `docs/reference/prototype/tts-handler.ts.txt` on `main` beforehand → acceptance tests → seal → run.

## Context (read first)
- Plan `04-architecture.md` §8 (content address, MP3 48 kbps mono, tee rules, client cache; Gemini TTS returns PCM/WAV only, so Gemini routes always need our encoder; OpenAI/Azure fallbacks can return MP3 directly), §5.1 (`POST /tts {text≤500, lang, voice, style, stream?}`), §5.2 (NDJSON lines), §15.1 (S1–S9), D39 (encoder licensing: server-only LGPL allowed via `license-exceptions.json` with justification; GPL/AGPL never).
- **Encoder (pasted by the orchestrator):**
```
<ORCHESTRATOR: package name + pinned version + SPDX licence + the exact import lines and a 10-line usage example
 (Int16/Float32 PCM in, sample rate, 48 kbps mono MP3 out). Default candidate: a pure-JS or WASM LAME port
 (LAME is LGPL → add a serverOnly exception with justification). Verify the licence in node_modules.>
```
  If this block is still a placeholder, report `blocked`.
- Reference: `docs/reference/prototype/tts-handler.ts.txt` (NDJSON headers on the first chunk, `drain` backpressure, abort on client disconnect, 55 s timeout, terminal line).
- Pipeline via `aiRoute` (T19): capability `tts_fresh_seconds`; **consume quota only for provider-billed seconds** (after completion, by duration); cache hits are free. Guests have a fresh-TTS limit of 0 (cached audio only).
- `apps/api` ports `objectStore`/`audioEncoder` were predeclared by T17.A; you move their interfaces to `@repo/storage` (re-exported from `apps/api/src/ports/`) and implement only the two factory files `deps/object-store.ts` and `deps/audio-encoder.ts`. Env names (`R2_*`, `CDN_BASE_URL`) are already in `env.ts`.

## Depends on
T19.B (pipeline, quota, ledger), T21.B (TTS adapters; fakes from T20 in tests).

## Scope (build exactly this)
1. **`@repo/storage`:**
   - `audio-key.ts`: `audioKey({ provider, model, voice, locale, style, speedTag, text })` = hex `sha256` of the `|`-joined fields with `normalizeForSpeech(text)` (NFC, trim, collapse whitespace, strip zero-width); `audioPath(hash)` = `tts/v1/<hash>.mp3`.
   - `object-store.ts`: `ObjectStore { head(key), get(key), put(key, bytes, contentType, cacheControl), presignGet(key, ttlSec), deletePrefix(prefix) }`; `r2.ts` adapter (`aws4fetch`, S3-compatible endpoint from config, presigned GET via query signing); `memory.ts` fake.
   - `encoder.ts`: `AudioEncoder { encodeMp3(pcm: Int16Array|Float32Array, sampleRate): Promise<Uint8Array> }` with the pasted encoder and a fake (valid-looking MP3 frame header + length-proportional bytes).
2. `services/audio/tts-service.ts`: resolve the chain via the registry (tier from `c.var.routingTier`); compute the key from the model/voice that **will produce** the audio (never cache fallback output under the primary's key); `head` → hit ⇒ `{ url: CDN_BASE_URL + path }`; miss for a **guest** ⇒ `QUOTA_EXCEEDED` with `upgrade: { plan: 'free', placement: 'tts_guest' }` (link an account); miss in the `degraded` tier for guest/free ⇒ `SERVICE_PAUSED` (cached-only).
3. `routes/tts.route.ts` `POST /v1/tts` via `aiRoute({ capability: 'tts_fresh_seconds', schema: TtsInput })`:
   - `stream: false` miss → unary synth → encode (unless the provider returned MP3) → upload → `{ ok: true, data: { url } }`;
   - `stream: true` miss → NDJSON: `Content-Type: application/x-ndjson; charset=utf-8`, `Cache-Control: no-store, no-transform`, `X-Accel-Buffering: no`; lines `{"audioBase64","sampleRate"}`; collects PCM; on provider completion → encode → `put` with `Cache-Control: public, max-age=31536000, immutable` → final `{"done": true, "url": "…"}`; provider error after headers → terminal `{"error": "PROVIDER_BUSY"}`; client disconnect → abort provider, **upload nothing**;
   - `stream: true` **hit** → `200` JSON `{ ok: true, data: { url } }`;
   - quota consumed after completion by audio seconds; ledger event includes `cacheHit`.
   - `meta`: auth `session`, `factory: 'tts'`, consents `['ai_processing']`.
4. `license-exceptions.json`: add the encoder entry (`serverOnly: true`, justification) **only if** its licence is LGPL.

## Out of scope
Client playback/caching (T25), pack pre-rendering (T29.C), pitch references (v1.1).

## Acceptance criteria (test titles prefixed by spec ID)
- [ ] **S1** the first chunk reaches the client before the fake provider finishes.
- [ ] **S2** a rejected provider request returns one error, no retry, no key in any output.
- [ ] **S3** an incomplete provider stream cannot emit `{done: true}`.
- [ ] **S4** client disconnect aborts the provider request.
- [ ] **S5** a cache hit returns `{url}` with **zero** provider calls and no quota consumed.
- [ ] **S6** a completed stream is encoded and uploaded **exactly once**; the final line carries the `url`; a second identical request is a hit.
- [ ] **S7** an interrupted stream (provider error mid-stream or client disconnect) uploads nothing.
- [ ] **S8** with the quota exhausted → `QUOTA_EXCEEDED` **before** any provider call; 501-character text → `INPUT_TOO_LARGE`.
- [ ] **S9** a voice id not in the registry → 400 `UNSUPPORTED_MEDIA`; a language not in the registry → `UNSUPPORTED_LANGUAGE`.
- [ ] Guest + miss → `QUOTA_EXCEEDED` (`tts_guest`) with zero provider calls; guest + hit → URL; degraded tier + free + miss → `SERVICE_PAUSED`; Plus in degraded still streams.
- [ ] Storage: `audioKey` stable across whitespace/zero-width variants and differs for `style: slow`; R2 adapter signs requests (aws4fetch, injected fetch) and `presignGet` yields a URL with an expiry; encoder output starts with an MP3 frame sync and its duration estimate is within ±5% (real encoder) — fake in API tests.
- [ ] `pnpm licenses:check` passes; `pnpm verify:task T22` passes.

## Verification commands
```powershell
pnpm --filter @repo/storage test
pnpm --filter @repo/api test -- tts
pnpm licenses:check
pnpm verify:task T22
```

## Owner inputs needed
None to build.

## Pitfalls
- Headers must be set before the first write and never after; after headers, errors are NDJSON terminal lines.
- Hono streaming on Node/Vercel: use the streaming helper that exposes backpressure and abort; test with the fake provider's pause/abort controls.
- The encoder is **server-only**; never import `@repo/storage/encoder` from app code (lint rule in `@repo/config` if cheap).

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T22"`).
