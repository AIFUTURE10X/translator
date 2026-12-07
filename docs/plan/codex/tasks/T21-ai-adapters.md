---
id: "T21"
title: "Provider adapters — Gemini (translate, enrich, vision, TTS unary+stream, transcribe, scene tutor) and the OpenAI cross-vendor fallbacks (translate, vision, STT, TTS or Azure) + judge; smoke:live and ai:verify-models"
milestone: "M3"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "ai"
size: "M+split"
depends_on: ["T20.B"]  # and ADRs 0003/0004 accepted at G0
scope_paths: ["packages/ai/src/adapters/**", "packages/ai/src/index.ts", "packages/ai/scripts/{smoke-live,verify-models}.ts", "packages/ai/package.json (scripts only)", "packages/ai/test/adapters/**", "packages/ai/test/fixtures/** (read-only for Codex)"]
acceptance_tests: ["packages/ai/test/adapters/gemini.test.ts", "packages/ai/test/adapters/gemini-stream.test.ts", "packages/ai/test/adapters/openai.test.ts", "packages/ai/test/adapters/fallback-chain.test.ts", "packages/ai/test/adapters/scripts.test.ts"]
preinstalled_deps: ["msw", "tsx"]
owner_inputs: "the owner's dev keys, used by the ORCHESTRATOR (never Codex) to record MSW fixtures; ADR 0004 (which TTS fallback vendor)"
---

# T21 · Provider adapters

## Goal
Implement thin, safe `fetch` adapters for the ports in `@repo/ai` — **Gemini** as primary for every MVP capability and **OpenAI** as the single fallback vendor and content judge — validated against **orchestrator-recorded fixtures**, plus the operational scripts that detect model sunsets.

## Prepare (orchestrator)
Fixtures are recorded by the orchestrator and committed in the acceptance commit (read-only); the reference parser is committed to `main` first. Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T21.A -Repo C:\Projects\sayloop -Base main -Deps "msw@<pin> tsx@<pin>" -DepsFilter "@repo/ai"
.\codex-task.ps1 -Stage prepare -TaskId T21.B -Repo C:\Projects\sayloop -Base main
```

## Context (read first)
- Plan `04-architecture.md` §6.2 (adapter safety rules: structured output + zod; `finishReason`/`blockReason` → blocked; user/OCR text only in a delimited data block; output sanity: target script present + length ratio; keys **only in headers**), §6.3 (registry), §6.5 (smoke/verify scripts), §8 (TTS stream format).
- The prototype's SSE parser (`lib/tts-stream.ts`, robust to events split across chunks, 4 MB event cap, MIME/sample-rate validation) is committed read-only to `main` as `docs/reference/prototype/tts-stream.ts.txt` — **port its logic**; it is not package code.
- **Fixtures** live in `packages/ai/test/fixtures/{gemini,openai,azure}/…` (JSON bodies, `.sse` stream captures, headers) and are **always** recorded by the orchestrator from current docs/dev-key calls on the run date, with a `README.md` listing model IDs + dates. **Do not create or edit fixtures. If one you need is missing, report `blocked`** (there is no "documented example" fallback).
- ADR 0004 decides the fallback TTS vendor (Azure Neural — incl. the HD `MAI-Voice-2` Thai voices if they won — **or** `gpt-4o-mini-tts`). It serves **every language it supports**, not only Thai. Build only the chosen one: `<ORCHESTRATOR: TTS fallback = openai | azure>`. **If this is still a placeholder when you start, stop and report `blocked`.**
- ADR 0003 decides the STT fallback: `gpt-transcribe` (default) or Groq `whisper-large-v3-turbo` (if `gpt-transcribe` failed the Thai CER threshold): `<ORCHESTRATOR: STT fallback = openai-gpt-transcribe | groq-whisper-turbo>` — placeholder → `blocked`.
- **Output formats:** Gemini TTS returns PCM (L16, 24 kHz when streaming) or WAV — never MP3, so our encoder (T22) produces MP3; OpenAI and Azure can return MP3 directly (request it). Branch on the returned MIME, never assume.
- Gemini transcription: use the request field ADR 0003 recorded for the language hint; if none exists, send vocabulary biasing with the reference text and check the detected language instead.

## Depends on
T20.B (ports, errors, registry, middleware, fakes) and ADRs 0003/0004 (accepted at G0). T21.B depends on T21.A.

## Scope (build exactly this)
**Run A — Gemini** (`src/adapters/gemini/`)
1. `client.ts`: base URL from env, `x-goog-api-key` header, JSON requests, status → `ProviderError` (429/500/503 retryable `busy`; 400 `invalid_output`/`unavailable`; 401/403 `unavailable` non-retryable), **no provider message propagated**.
2. `translate.ts`: structured output (`responseMimeType: application/json` + `responseSchema` generated from the core zod schema), thinking level/budget from registry `params` (minimal), system instruction naming languages from the registry; user text in a delimited data block; output sanity (Thai characters when target `th`; length ratio 0.2–5×) — one internal retry on sanity failure, then `invalid_output`.
3. `enrich.ts` (ItemDraft: syllables with tones + `th-tmr` romanization, tokens, variants per form, usage/culture notes, glosses; **romanization/audio fields only for the target-language side**), `vision.ts` (one call: OCR + translate, or describe in the learner's native language then translate), `scene.ts` (SceneTurn structured reply with `goalsMet[]`, `correctionPrompt`, `hint`; language pinned in the instruction).
4. `tts.ts`: `synth` (unary; returns PCM or compressed per the fixture/verified shape) and `stream` (SSE → PCM chunks via the ported parser; validates MIME and sample rate; aborts upstream on signal).
5. `transcribe.ts`: Gemini transcription model with the ADR 0003 language-hint mechanism; input is 16 kHz mono WAV only.

**Run B — cross-vendor fallbacks + chain + scripts** (`src/adapters/openai/`, `src/adapters/azure/` or `src/adapters/groq/` per ADRs, scripts)
6. OpenAI: `translate.ts` (Responses API with `json_schema`, `store: false`), **`vision.ts`** (OCR+translate / describe in one structured call with an image input — the vision fallback), `judge.ts` (structured `{ adequacy, fluency, registerOk, naturalness, flags[] }`), `enrich.ts` + `scene.ts` (structured fallbacks for the Gemini tutor), `transcribe.ts` (**`gpt-transcribe`** multipart) **or** `src/adapters/groq/transcribe.ts` (`whisper-large-v3-turbo`, `language` param with `fil`→`tl`) per ADR 0003; and **exactly one** fallback TTS adapter per ADR 0004: OpenAI `tts.ts` (`gpt-4o-mini-tts`, MP3) or `src/adapters/azure/tts.ts` (Azure Neural TTS REST, SSML with the chosen th-TH voices and the other languages' voices, MP3 output).
7. `registerRealAdapters(createAi)` wiring every registry provider to its adapter.
8. `scripts/smoke-live.ts` (`pnpm smoke:live`, run with `tsx`): in real mode, calls every **enabled** registry row with a tiny input, prints a table (capability, provider, model, ok, latency), exits 1 on any failure; refuses to run unless `AI_PROVIDER_MODE=real` and keys exist. `scripts/verify-models.ts` (`pnpm ai:verify-models`): lists models from each provider API, reports registry IDs that don't exist, **and fails when any enabled row's `sunsetAt` is within 180 days** (`sunsetWithin(180)`), printing the replacement to evaluate (runbook `model-deprecation.md`). **Codex never runs these for real**; tests use MSW.

## Out of scope
Routes, caching and storage (T22/T23), eval suites (T24.B2), Azure pronunciation (v1.1).

## Files and directories
As in `scope_paths`.

## Acceptance criteria
- [ ] Each Gemini adapter's request (method, URL path, headers, body shape) matches the recorded fixture; **no URL contains `key=`**; the API key appears only in the `x-goog-api-key` header.
- [ ] Parsing golden tests per adapter: valid → typed result; fenced JSON → parsed; empty → `invalid_output`; `blockReason`/`SAFETY` → `blocked`; `MAX_TOKENS` → `invalid_output`; wrong types → `invalid_output`; Latin-only output for target `th` → one retry then `invalid_output`.
- [ ] **S2 (adapter level):** a rejected streaming request yields one `ProviderError`, **no retry**, and nothing in the error or logs contains the key. **S3:** an SSE stream that ends without a completion marker cannot produce a successful completion.
- [ ] SSE parser: events split at arbitrary byte offsets decode identically; an event >4 MB errors; non-PCM MIME or unexpected sample rate errors.
- [ ] Fallback chain: Gemini translate returns 503 twice → OpenAI serves; ledger events show depth 0 (failed) and 1 (served); the same holds for vision (OpenAI vision serves) and for non-Thai TTS (the fallback TTS vendor serves `es`).
- [ ] Enrich of a TH→EN translation for an English-speaking learner of Thai returns Thai romanization/syllables only (L12 at adapter level).
- [ ] Scripts: `smoke-live` and `verify-models` behave correctly against MSW (pass, fail, missing model, **a row sunsetting in 120 days fails**) and refuse to run in fake mode.
- [ ] `pnpm verify:task T21` passes.

## Verification commands
```powershell
pnpm --filter @repo/ai test -- adapters
pnpm verify:task T21
```

## Owner inputs needed
Dev keys on the owner's machine so the orchestrator can record fixtures (Gemini, OpenAI, and Azure if chosen). Nothing for Codex.

## Pitfalls
- Gemini's `responseSchema` is an OpenAPI subset — generate conservatively (no `oneOf`, no formats it rejects); match the fixture.
- Some TTS responses are raw PCM (`audio/L16;rate=24000`), some WAV/MP3 — branch on MIME, never assume.
- Keep adapters thin: no retries or fallbacks inside them (middleware does it).

## Split plan
- **T21.A** Run A (Gemini). Acceptance: `gemini.test.ts`, `gemini-stream.test.ts`. If run A fails twice, split it further into **A1** (client, translate, enrich, vision) and **A2** (TTS stream, transcribe, scene).
- **T21.B** Run B (cross-vendor fallbacks, wiring, scripts). Acceptance: `openai.test.ts`, `fallback-chain.test.ts`, `scripts.test.ts`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T21"` or `"T21.A"`/`"T21.B"`).
