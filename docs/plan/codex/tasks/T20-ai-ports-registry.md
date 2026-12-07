---
id: "T20"
title: "AI ports, middleware, model registry with fallback chains, effective-dated prices, deterministic fakes, capability matrix"
milestone: "M3"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "ai"
size: "M+split"
depends_on: ["T11.B"]
scope_paths: ["packages/ai/src/**", "packages/ai/test/**", "packages/ai/tsconfig.json", "packages/ai/package.json (scripts only)"]
acceptance_tests: ["packages/ai/test/registry.test.ts", "packages/ai/test/capability-matrix.test.ts", "packages/ai/test/prices.test.ts", "packages/ai/test/middleware.test.ts", "packages/ai/test/fakes.test.ts"]
preinstalled_deps: ["zod"]  # package scaffolded by the orchestrator (packages/ai/package.json @repo/ai + tsconfig) before -Deps
owner_inputs: "ADR 0003/0004 values (verified IDs, prices, TTS language support, sunset dates) pasted by the orchestrator; if absent, seed from the plan marked verified:false"
---

# T20 · AI ports, registry and fakes

## Goal
Put every AI capability behind **our own ports** with a **registry** that routes by (capability, language, tier) to an ordered fallback chain, **effective-dated list prices** (2027 rows included), middleware for timeout/retry/fallback/breaker/cache/ledger/tracing, and **deterministic fakes** so that everything else can be built and tested with no network and no keys.

## Prepare (orchestrator)
Run A scaffolds `packages/ai/{package.json (@repo/ai; scripts test/typecheck/lint), tsconfig.json}` (`-Scaffold C:\Projects\sayloop-scaffolds\T20.A`). Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T20.A -Repo C:\Projects\sayloop -Base main -Deps "zod@<pin>" -DepsFilter "@repo/ai" -Scaffold C:\Projects\sayloop-scaffolds\T20.A
.\codex-task.ps1 -Stage prepare -TaskId T20.B -Repo C:\Projects\sayloop -Base main
```

## Context (read first)
- Plan `04-architecture.md` §6 (ports, middleware order, adapter safety rules, registry defaults, price table, lifecycle guardrails), §9.3 (tier `degraded`), §17 (cost model).
- `@repo/core` zod contracts: `TranslateInput/TranslationResult`, `ItemDraft`, `VisionInput/Result`, `TtsInput`, NDJSON line types, `SayItResult`, `SceneTurn`, `LanguageCode`.
- **Registry values (orchestrator pastes from ADRs 0003/0004 below).** Hard rule: **Thai must never route to a TTS model that doesn't support Thai** (`gemini-3.8-flash-lite-tts` has no Thai per research — verify).

```
<ORCHESTRATOR: paste the verified registry rows (capability, lang, tier, priority, provider, model, params)
and price rows (provider, model, unit, price, effectiveFrom, source URL, verified date), plus the TTS
language-support list per model. If not yet verified, leave this block and seed from 04 §6.3/§6.4 with verified:false.>
```

## Depends on
T11.B. T20.B depends on T20.A.

## Scope (build exactly this)
1. **Ports** `src/ports.ts`: `Translator`, `Enricher`, `VisionReader`, `SpeechSynth` (`synth` unary + `stream` AsyncIterable of PCM chunks), `Transcriber`, `SceneTutor`, `ContentJudge`, `PronunciationScorer` (declared, unused at MVP), `RealtimeTokens` (declared). Inputs/outputs validated with the core zod schemas. `ProviderContext = { requestId, userId?, tier, lang, signal, now }`.
2. **Errors** `src/errors.ts`: `ProviderError { kind: 'busy'|'blocked'|'invalid_output'|'timeout'|'unavailable'; retryable; status? }` — **no provider message ever stored in a field that could reach a client**; mapping helper to core codes (`PROVIDER_BUSY`, `CONTENT_BLOCKED`).
3. **Registry** `src/registry.ts`: row type `{ capability, lang: LanguageCode|'*', tier: 'guest'|'free'|'plus'|'degraded'|'*', priority, provider, model, params, verified, enabled, sunsetAt? }`; code defaults from the block above (or 04 §6.3: translate + vision primary `gemini-3.5-flash-lite`, **cross-vendor fallback per capability** — OpenAI for translate, vision, enrich/scene and STT (`gpt-transcribe`, or Groq `whisper-large-v3-turbo` if ADR 0003 says `gpt-transcribe` fails Thai CER); the ADR 0004 fallback TTS vendor for **every** language it supports); overrides from an injected `OverrideSource` (DB rows) and env `AI_REGISTRY_OVERRIDES_JSON`; `resolveChain({ capability, lang, tier })` → ordered enabled rows (most specific lang/tier first, then priority); `sunsetWithin(days, now)` lists enabled rows whose `sunsetAt` is within `days` (used by `ai:verify-models`, T21.B). **Voice map:** `voiceFor(provider, model, lang, registryVoiceId)` maps the provider-neutral voice ids from `@repo/core` (`female-1`, `male-1`) to provider voices.
4. **Provider support** `src/support.ts`: per model, supported languages for `tts` and `stt` (from ADR 0004/0003); `resolveChain` filters out rows whose model doesn't support the language.
5. **Prices** `src/prices.ts`: rows `{ provider, model, unit: 'input_token'|'output_token'|'audio_second_out'|'audio_second_in'|'char'|'request', usdPerUnit, effectiveFrom, verified }`; `priceAt(provider, model, unit, date)`; `costMicrosList(usage, date)` and `costMicrosAt(usage, '2027-01-01')` (projection). Seed includes the 2027 rows.
6. **Middleware** `src/middleware/*.ts` (compose in this order): `withTimeout` (15 s unary; streams 8 s to first chunk, 55 s total), `withRetry` (**one** jittered retry on retryable errors, **unary only**), `withFallback` (walk the chain; attach `fallbackDepth`), `withBreaker` (per provider; `BreakerStore` port: memory impl; opens after 5 failures in 60 s, half-open after 30 s), `withCache` (hooks via `CacheStore` port for translation memo — key `sha256(normText|from|to|register|form|modelVersion)`), `withLedger` (emits a `LedgerEvent` with units + `costMicrosList` + `priceRowId` + `cacheHit` + `fallbackDepth` + `latencyMs` to an injected `LedgerSink`), `withTracing` (per-stage timings).
7. **Facade** `createAi({ mode: 'fake'|'real', adapters, stores, sink, now })` exposing `translate`, `enrich`, `vision`, `tts.synth`, `tts.stream`, `transcribe`, `sceneTurn`, `judge`; in `real` mode missing adapters throw at construction.
8. **Fakes** `src/fakes/*.ts`: deterministic implementations of every port — `FakeTranslator` (returns a target-script string for `th` e.g. prefix `ทดสอบ`, echoes for Latin targets, fixed romanization), `FakeEnricher` (tokens/syllables/tones from a small fixture dictionary), `FakeVision`, `FakeTranscriber` (scripted transcript), `FakeTutor` (scripted replies + goalsMet), `FakeJudge`, `FakeSpeechSynth` (controllable stream: N chunks of a sine, `pauseAt`, `failAt`, respects abort; unary returns PCM) — plus `FakeControls` to script failures (e.g. "503 twice then succeed").

## Out of scope
Real provider adapters (T21), API routes (T22/T23), Redis implementations of stores (wired in the API).

## Files and directories
`packages/ai/{src/{index,ports,errors,registry,support,prices}.ts, src/middleware/*.ts, src/fakes/*.ts, test/*}` (package.json/tsconfig from the orchestrator's scaffold).

## Acceptance criteria
- [ ] Registry: `resolveChain({capability:'translate', lang:'th', tier:'free'})` returns primary then fallback; a DB override disables the primary → fallback first; `degraded` tier resolves the cheaper row where defined; `sunsetWithin(180, now)` returns a fixture row whose `sunsetAt` is 120 days away and not one 400 days away.
- [ ] **Capability matrix:** for every language and tier, the `tts` chain for `th` contains no model lacking Thai support; removing Thai from a model's support list removes it from the chain (test mutates a copy); **every enabled capability × launched language has at least one fallback row from a different provider than its primary** (or an explicit, documented exception in `support.ts`); every registry voice id of every launched language maps to a provider voice for each TTS row serving it.
- [ ] Prices: cost of a fixed usage differs between a 2026 date and 2027-01-01 per the rows; unknown model → throws (never silently $0).
- [ ] Middleware: unary 503 → retried once then fallback; stream failure → **not** retried, falls back only before the first chunk; timeout → `timeout`; breaker opens after 5 failures and half-opens after the cooldown (fake clock); ledger event emitted for success, failure and fallback with correct `fallbackDepth`; cache hit emits `cacheHit: true` and makes zero adapter calls.
- [ ] Error mapping never copies provider text (a fake throwing `Error('API key not valid project 42')` yields a `ProviderError` whose serialised form lacks that text).
- [ ] Fakes are deterministic (same input → same output) and `FakeSpeechSynth` honours abort.
- [ ] `pnpm verify:task T20` passes.

## Verification commands
```powershell
pnpm --filter @repo/ai test
pnpm verify:task T20
```

## Owner inputs needed
None directly; the orchestrator supplies verified registry/price values from ADRs.

## Pitfalls
- Never hard-code a model ID outside `registry.ts`/`support.ts`/`prices.ts`.
- Keep the facade free of HTTP concerns (no Hono imports).
- `sha256` via `node:crypto` in Node and `crypto.subtle` elsewhere — the package runs server-side only; use `node:crypto`.

## Split plan
- **T20.A** items 1–5 (ports, errors, registry, support, prices). Acceptance: `registry.test.ts`, `capability-matrix.test.ts`, `prices.test.ts`.
- **T20.B** items 6–8 (middleware, facade, fakes). Acceptance: `middleware.test.ts`, `fakes.test.ts`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T20.A"` / `"T20.B"`).
