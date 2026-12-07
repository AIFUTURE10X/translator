---
id: "T03"
title: "Prototype models and structured output — no raw text, thinking off, verified TTS shape, better STT"
milestone: "P0"
repo: "prototype — C:\\\\Projects\\\\translator (worktree from p0/base with T02 merged)"
lane: "proto-api"
size: "M"
depends_on: ["T02"]
scope_paths: ["lib/translate.ts", "lib/tts-stream.ts", "lib/providers/**", "api/translate/*.ts", "scripts/smoke-live.cjs", "package.json (scripts only)", "test/translate-parsing.test.cjs", "test/providers.test.cjs"]
acceptance_tests: ["test/translate-parsing.test.cjs", "test/providers.test.cjs", "test/translation-speed.test.cjs", "test/tts-streaming.test.cjs"]
preinstalled_deps: []
owner_inputs: "O-04 live check result (which translation provider production serves and whether it works). The orchestrator pastes verified request shapes below before the run."
---

# T03 · Prototype models and structured output

## Goal
Make every model reply **structured and validated**, never returned raw; turn thinking off (or minimal) for translation and vision; **verify** the TTS request shape the WIP guessed; improve speech-to-text — without a blind provider migration.

## Prepare (orchestrator — exact commands)
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T03 -Repo C:\Projects\translator -Base p0/base -PackageManager npm
# acceptance commit: new tests + the sanctioned edits to translation-speed / tts-streaming described in Context
.\codex-task.ps1 -Stage seal -TaskId T03 -Repo C:\Projects\translator
.\codex-task.ps1 -Stage run  -TaskId T03 -Repo C:\Projects\translator -PackageManager npm `
   -Spec <plan>\codex\tasks\T03-p0-models-structured-output.md -Schema <plan>\codex\task-result.schema.json -VerifyCmd "npm test"
```

## Context (read first)
- Repo conventions as in T02 (tsc → `dist/`, `node --test`, mock only `global.fetch`, no new dependencies). T02 added `lib/errors.ts` (`AppError` codes), `lib/validate.ts`, `lib/media.ts` (`detectMedia`) and the guard. Rules: the repo's `AGENTS.md` (prototype version).
- **Current code (`15d98b0`, deployed to production from `master`):** translation is OpenAI `gpt-6-luna` only; unary **and** streamed TTS use `gemini-3.8-flash-tts` with a guessed `prebuiltVoiceConfig.voice` field; vision `gemini-2.5-flash` with default thinking; STT Groq `whisper-large-v3` hard-coded to WebM.
- **Decision D28 (re-decided after the O-04 live check):** translation provider becomes a flag, `TRANSLATE_PROVIDER = openai | gemini`. The **default** is the provider recorded in the Verified shapes block below (the one production passed the live check with — expected `openai`). The other provider stays behind the flag and is switched only by env after `npm run smoke` passes. The Gemini path uses **`gemini-3.5-flash-lite`** (thinking `minimal` is its default; no "prior users only" access restriction), not 2.5.
- Audit findings fixed here [BE][FE]: fragile parsing with no JSON mode/schema and no `finishReason`/block handling; default thinking on 2.5 Flash; no timeouts/retries on non-streaming calls; STT hard-coded to WebM with no language hint on the pricier model; "What is this?" translated with the wrong source language.
- **Sanctioned existing-test edits (made by the orchestrator in the acceptance commit, not by you):** (a) if the verified TTS shape names the voice field differently from the WIP (`voice`), the three assertions `test/translation-speed.test.cjs:136`, `:181` and `test/tts-streaming.test.cjs:50` are updated to the verified field; (b) if `DEFAULT_TRANSLATE_PROVIDER` is `gemini`, `process.env.TRANSLATE_PROVIDER = "openai"` is added at the top of `test/translation-speed.test.cjs` (its mocks use the OpenAI format). You never edit these files.
- Model IDs and request shapes are **verify-at-build-time**. You have no network: use only the shapes pasted below.

## Verified shapes (pasted by the orchestrator from live docs / a dev-key call on the run date)
```
<ORCHESTRATOR: paste, each with doc URL + date:
 DEFAULT_TRANSLATE_PROVIDER = openai | gemini   (from docs/phase0.md live check)
 (1) gemini-3.5-flash-lite generateContent body with JSON output (responseMimeType/responseSchema or the
     current response_format field) and the thinking field that yields minimal thinking;
 (2) gemini-2.5-flash vision body with thinking disabled: thinkingConfig.thinkingBudget = 0 IF a dev-key call
     accepts it, otherwise thinkingLevel "low" (record which);
 (3) gemini-3.8-flash-tts unary + streamGenerateContent bodies incl. the exact voice field name and output format;
 (4) Groq audio/transcriptions multipart fields for whisper-large-v3-turbo incl. `language`;
 (5) OpenAI Responses json_schema body as used in the WIP.>
```
**If this block is still a placeholder when you start, stop and report `blocked`.**

## Depends on
T02 merged (error codes, media detection, guard).

## Scope (build exactly this)
1. **Provider modules** under `lib/providers/`: `gemini.ts` (unary `generate` with `x-goog-api-key` header, 15 s timeout via `AbortSignal.timeout` combined with the caller's signal), `openai.ts` (the WIP Responses call moved here), `groq.ts` (transcription). Env is read **per call**, not at module load.
2. **Retry policy:** **one** jittered retry on 429/503 for **translate and vision only**. **Unary TTS is never retried** (the existing test "speech failures preserve the translation and allow Play to retry" expects exactly one TTS request per Play), and streams never retry. The retry delay is injectable: `setRetryDelayForTests(ms)` (tests set 0) or `RETRY_BASE_MS` read per call.
3. **`translateText(text, source, target)`** dispatches on `TRANSLATE_PROVIDER` (default = `DEFAULT_TRANSLATE_PROVIDER` from the block above). Gemini path: model `TRANSLATE_MODEL || 'gemini-3.5-flash-lite'`, the verified JSON-output + minimal-thinking fields, schema requiring `translatedText` (+ `detectedLang` when source is `auto`, + `phonetic` when target is non-Latin). The system instruction names languages **from the registry** (`SUPPORTED_LANGUAGES` names looked up from validated codes); user text only as the content part, described as data to translate, not instructions.
4. **Parsing rules (both providers):** collect all text parts; strip code fences before `JSON.parse`; validate types manually (no deps). **Never return raw model text.** Map: `promptFeedback.blockReason` or `finishReason` in {SAFETY, RECITATION, BLOCKLIST, PROHIBITED_CONTENT, SPII} → `AppError('CONTENT_BLOCKED')`; `MAX_TOKENS`, empty text, unparseable JSON, missing/non-string `translatedText` → `AppError('PROVIDER_BUSY')`. OpenAI refusal → `CONTENT_BLOCKED`; incomplete → `PROVIDER_BUSY`.
5. **Output sanity:** if the target is `th` and the translation has no Thai character (`[\u0E00-\u0E7F]`), retry once, then `PROVIDER_BUSY`. Validate `detectedLang` against the registry (unknown → omit it).
6. **Vision:** `extractTextFromImage` and `describeImage` use `TRANSLATE_VISION_MODEL || 'gemini-2.5-flash'` with the verified thinking-off field (block item 2), JSON output schema `{ text: string }`, the **detected** MIME from `detectMedia` (never the client's header), the same finishReason mapping, and the translate/vision retry rule. For `mode=describe`, the description is produced in English and then translated with **source `en`** (bug fix).
7. **TTS:** unary and streaming use `TRANSLATE_TTS_MODEL || 'gemini-3.8-flash-tts'`; `TRANSLATE_TTS_STREAM_MODEL` remains an **optional override** for the stream path that defaults to `TRANSLATE_TTS_MODEL`; both use the **verified request shape** (voice field and output format from block item 3); keep the existing sample-rate parsing and PCM/WAV handling; voice names from the T02 allowlist.
8. **STT (Groq):** model `TRANSCRIBE_MODEL || 'whisper-large-v3-turbo'`; send `language` when the source is not `auto` (map `fil` → `tl` for Whisper); filename extension and part `Content-Type` from `detectMedia` (webm/ogg/wav/mp4→`.m4a`); errors → `PROVIDER_BUSY` without upstream text.
9. **Handlers:** voice and image endpoints stop bundling TTS by default — the `tts` query flag is ignored unless `tts=true` **and** the text is ≤500 chars (the client stops sending it in T04). Response shape `{ok:true, data:{originalText, translatedText, phonetic?, detectedLang?}}` unchanged otherwise.
10. **`scripts/smoke-live.cjs`** + `"smoke": "node scripts/smoke-live.cjs"`: calls a deployed or local base URL (`SMOKE_BASE_URL`, `SMOKE_ACCESS_CODE`) → unlock, translate EN→TH and TH→EN with the deployment's configured provider, TTS stream first chunk, a small PNG through the image endpoint, prints timings; exits non-zero with a clear message when `SMOKE_BASE_URL` is unset. **Not** part of `npm test`; the owner runs it.

## Out of scope
Client changes (T04); any new dependency; model registry abstractions (the rebuild does that); switching the deployed default provider (owner, by env, after smoke).

## Files and directories
New: `lib/providers/{gemini,openai,groq}.ts`, `scripts/smoke-live.cjs`; tests `test/translate-parsing.test.cjs`, `test/providers.test.cjs` exist from the acceptance commit. Modify: `lib/translate.ts`, `lib/tts-stream.ts`, `api/translate/{text,voice,image,tts}.ts` as needed, `package.json` (script only).

## Acceptance criteria
- [ ] All existing tests pass (with only the orchestrator's sanctioned edits).
- [ ] The default provider equals `DEFAULT_TRANSLATE_PROVIDER`; `TRANSLATE_PROVIDER` switches it.
- [ ] Gemini translate request body matches the verified JSON-output and minimal-thinking fields; header `x-goog-api-key`; URL has no `key=`; model `gemini-3.5-flash-lite` by default.
- [ ] Parsing golden cases (Gemini and OpenAI paths): valid JSON → result; fenced JSON → parsed; empty text → `PROVIDER_BUSY`; `blockReason: SAFETY` → `CONTENT_BLOCKED`; `finishReason: MAX_TOKENS` → `PROVIDER_BUSY`; `translatedText: {}` → `PROVIDER_BUSY`; plain prose (not JSON) → `PROVIDER_BUSY` and the prose never appears in the response.
- [ ] Target `th` with a Latin-only translation → exactly 2 provider calls, then `PROVIDER_BUSY`.
- [ ] Translate: provider 503 then 200 → success after exactly 2 calls (retry delay 0 in tests); provider 400 → no retry. **Unary TTS 503 → exactly one call, no retry.**
- [ ] Vision request uses the verified thinking-off field and the detected MIME (a PNG sent with `Content-Type: application/pdf` goes to the provider as `image/png`); describe mode's translation call uses source `en`.
- [ ] Unary and streaming TTS requests use the same model ID and the verified voice field; `TRANSLATE_TTS_STREAM_MODEL` overrides only the stream path.
- [ ] Groq request: model `whisper-large-v3-turbo`, `language=th` when `sourceLang=th`, no `language` when `auto`, filename `audio.m4a` for mp4 input.
- [ ] Voice endpoint with default query performs **no** TTS call.
- [ ] `test/providers.test.cjs` spawns `node scripts/smoke-live.cjs` with `SMOKE_BASE_URL` unset (via `child_process`) and asserts a non-zero exit and the message.

## Verification commands
```powershell
npm test
git diff --name-only refs/codex/T03/base
```

## Owner inputs needed
Before the run: the O-04 live check result in `docs/phase0.md`. After merge and deploy (O-07): run `npm run smoke` against production with the access code; switch `TRANSLATE_PROVIDER` only by env and only after smoke passes. Rotate keys only **within the same Google Cloud project** that already has model access (a new project may lose 2.5 access; see R01).

## Pitfalls
- Copy request fields exactly from "Verified shapes" (Gemini's schema dialect and thinking fields differ by model generation).
- Don't retry streaming calls or unary TTS.
- `AbortSignal.timeout` + a caller's signal must be combined with `AbortSignal.any`.
- Whisper's `language` for Filipino is `tl`, not `fil`.
- Keep `console.error` diagnostics server-side only; responses carry codes.

## Report
Final message: JSON per the result schema (`task_id: "T03"`).
