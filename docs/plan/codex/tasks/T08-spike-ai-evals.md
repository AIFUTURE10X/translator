---
id: "T08"
title: "Spike — AI bake-off harness (translation, TTS blind test, STT, Azure wrong-tone check, pitch prototype, model verification)"
milestone: "M1"
repo: "new — C:\\\\Projects\\\\sayloop, folder spikes/evals (standalone Node TS CLI, NOT part of the workspace)"
lane: "spike-evals"
size: "M+split"
depends_on: ["T01"]
scope_paths: ["spikes/evals/**", "docs/adr/0003-model-defaults.md", "docs/adr/0004-tts-voices.md", "docs/adr/0005-tone-scoring.md", "docs/adr/0007-tts-output-rights.md"]
acceptance_tests: ["spikes/evals/test/metrics.test.ts", "spikes/evals/test/pitch.test.ts", "spikes/evals/test/commands-a.test.ts", "spikes/evals/test/commands-b.test.ts", "spikes/evals/test/adapters.test.ts"]
preinstalled_deps: ["typescript", "tsx", "vitest", "zod", "csv-parse", "csv-stringify"]
owner_inputs: "none to build. Real runs (after merge): dev keys for Gemini/OpenAI (+ Azure Speech, ElevenLabs trial for the blind test), 3 native Thai raters, recorded clips (O-21)."
---

# T08 · Spike: AI bake-off harness

## Goal
Build the tooling that turns model choices into numbers: a translation golden-set runner with chrF + LLM judge, an STT character-error-rate bench, a **blind** TTS listening test, an **Azure pronunciation "wrong-tone" check**, a YIN pitch-contour prototype, and a model-ID verifier. Codex builds and tests it on fakes; the owner and Claude run it with real keys to write ADRs 0003–0005 and 0007.

## Context (read first)
- Plan: `04-architecture.md` §6.3 (candidate registry defaults — **all IDs verify**), §6.4 prices, §7.4 readiness checklist; `01-product-vision.md` §9.1 gate **GT**; `06-decisions-and-risks.md` D13–D15, D17.
- **Candidates (verify each on the run date):**
  - translation / vision: `gemini-3.5-flash-lite` (default candidate, thinking minimal), `gemini-3.1-flash-lite` (announced shutdown 2027-05-07 — bake-off only), `gpt-6-luna`; vision fallback candidate: an OpenAI vision-capable model (e.g. `gpt-5.4-mini`, verify image input).
  - TTS Thai: `gemini-3.8-flash-tts`; Azure `th-TH-PremwadeeNeural`, `th-TH-NiwatNeural` **and the HD voices `th-TH-Krit:MAI-Voice-2`, `th-TH-Nattapong:MAI-Voice-2`**; `gpt-4o-mini-tts`; **ElevenLabs v3** (blind-test candidate only — no product adapter unless it wins).
  - STT: `gemini-3.5-transcribe` (confirm on the run date **whether a language-hint request field exists** and that 16 kHz mono WAV is accepted; if there is no hint field, test vocabulary biasing with the reference text instead), `gpt-transcribe` (OpenAI's replacement for the `gpt-4o-*-transcribe` family being removed 2027-02-26; Thai support not stated — measure), Groq `whisper-large-v3-turbo` (fallback if `gpt-transcribe` fails the Thai CER threshold).
- The judge must be a **different vendor** from the candidate being judged.
- Key question for ADR 0005: does Azure Pronunciation Assessment (th-TH) score **deliberately wrong-tone** clips lower than correct ones? (Prosody and phoneme names are en-US only; for th-TH Azure returns word-level accuracy/fluency/completeness and unnamed phoneme scores.)
- ADR 0007 records **TTS output rights** per provider (can we own/sell pre-rendered audio? attribution? restrictions?) from each provider's terms — the owner/counsel fills it; the plan never claims "owned audio" until it's accepted.
- No network during Codex runs; providers are behind interfaces with fakes; real mode requires `--real` and env keys. There is no `verify-task` yet: the Verification commands are the definition of done.

## Depends on
T01. Run B depends on run A.

## Run A — metrics, pitch, CLI skeleton, fakes, translate + STT benches
**Prepare:** `-Stage prepare -TaskId T08.A -Repo C:\Projects\sayloop -WorkDir spikes\evals -IgnoreWorkspace -Scaffold C:\Projects\sayloop-scaffolds\T08.A -Deps "typescript@<pin> tsx@<pin> vitest@<pin> zod@<pin> csv-parse@<pin> csv-stringify@<pin>"` (scaffold: `spikes/evals/package.json` with scripts `evals`, `test`, `typecheck`; `tsconfig.json`; **`spikes/evals/.gitignore`** with `blind/`, `results/`, `clips/*.wav`, `.env`).
1. **CLI** `src/cli.ts` (`pnpm evals <command>`) with a global `--date YYYY-MM-DD` (default: injected clock; tests always pass `--date`) used in output names.
2. **Metrics** `src/metrics/chrf.ts` (character n-gram F-score, n=6, β=2), `src/metrics/cer.ts` (Levenshtein / reference length, Thai normalisation: NFC, strip zero-width, remove spaces and punctuation), `src/metrics/mos.ts` (mean + 95% CI).
3. **Pitch** `src/pitch/yin.ts` + command `pitch --wav <file> [--svg out.svg]` — YIN (frame 40 ms, hop 10 ms, 16 kHz) → `{hopMs, f0Hz[] (0 = unvoiced), confidence[]}`; optional SVG in semitones relative to the speaker median.
4. **Provider interfaces + deterministic fakes** `src/providers/`: `Translator`, `Judge`, `Tts`, `Stt`, `PronunciationScorer`, `ModelLister`.
5. `translate-bench --in golden/translation.csv --candidates a,b --judge <vendor:model> --out results/translate-<date>.csv` — per item: output, chrF, judge `{adequacy 1–5, fluency 1–5, register_ok, notes}`; summary per candidate (mean chrF, mean adequacy/fluency, % register_ok, cost from token usage × `src/prices.ts` at the **2027** rows, p50/p95 latency); refuses a same-vendor judge.
6. `stt-bench --manifest clips/manifest.csv --candidates … --out …` — CER per candidate, split by speaker type (learner/native); also reports the **Say-it matcher calibration** table (similarity distribution for correct vs deliberately wrong learner clips → suggested `understood`/`close` thresholds for T30).
7. **Data templates:** `golden/translation.csv` (`id,direction,source,reference,category,notes`) with **20 sample rows** marked `sample` (politeness particles, numbers, food, medical, family, slang; owner + native speaker complete to 200); `clips/manifest.csv` headers + `clips/README.md` (16 kHz mono WAV, quiet room, 50 learner + 50 native clips).

**Acceptance (run A)** — `metrics.test.ts`, `pitch.test.ts`, `commands-a.test.ts`:
- [ ] chrF: identical strings → 100; empty hypothesis → 0; a hand-computed example matches within 0.01.
- [ ] CER: `"สวัสดี"` vs `"สวัสดี"` → 0; one substitution in 6 chars → 1/6; zero-width spaces and spaces removed.
- [ ] YIN: synthetic 220 Hz sine → median f0 within ±2 Hz; a 150→300 Hz sweep → positive slope; silence → unvoiced frames.
- [ ] `translate-bench` and `stt-bench` run end to end on fakes with `--date 2026-10-15` and write byte-identical golden outputs twice; same-vendor judge → error.
- [ ] `pnpm exec tsc --noEmit` passes.

## Run B — blind TTS, tone check, real adapters, verify-models, ADR templates
**Prepare:** as run A with `-TaskId T08.B` (no new deps), after run A merged. The orchestrator pastes the verified request shapes:
```
<ORCHESTRATOR: paste with doc URL + date the request/response shapes for: Gemini generateContent (translate, TTS unary,
 transcribe incl. language hint or vocabulary biasing), Gemini models.list; OpenAI Responses (json_schema), TTS
 (gpt-4o-mini-tts), transcription (gpt-transcribe), models list; Azure Neural TTS (SSML, output format) and
 Pronunciation Assessment REST (the base64 JSON `Pronunciation-Assessment` header); ElevenLabs TTS v3.>
```
If the block is still a placeholder, implement the real adapters as **typed stubs** that throw `NotVerifiedError` (the orchestrator completes them outside Codex during the real runs) and report `partial` only for that item.

8. `tts-blind --in golden/tts-30.csv --candidates … --styles normal,slow --seed N --out blind/<date>/` — renders each phrase per candidate and style to anonymised files `A001.wav…`, writes `rating-sheet.csv` (file, naturalness 1–5, pronunciation 1–5, tone accuracy 1–5, slow-sounds-natural yes/no) and a separate `key.json` (raters never see it); `tts-score --sheet … --key …` → MOS per candidate/style with 95% CI. `golden/tts-30.csv` (30 phrases with categories).
9. `pa-tone-check --pairs clips/tone-pairs.csv --out …` — each row a correct-tone and a wrong-tone clip of the same text; calls the Azure PA th-TH adapter for both; per pair accuracy/fluency/completeness and whether wrong < correct by ≥10 points; summary: % of pairs where Azure "noticed". `clips/tone-pairs.csv` header + README (25 pairs e.g. ไม่/ไหม, ใกล้/ไกล, ขาว/ข้าว/ข่าว).
10. **Real adapters** `src/providers/real/*` (thin `fetch` clients, keys **only in headers**, refuse to run without `--real`).
11. `verify-models --provider gemini|openai --ids a,b,c` — lists the provider's models (real mode) and reports which candidate IDs exist; with `--sunsets sunsets.json` also flags any candidate whose announced shutdown date is within 180 days of `--date`.
12. **Golden-set templates for later evals** (ported by T24.B2): `golden/enrich.csv` (Thai text → expected th-tmr syllables, tone labels, particle/form), `golden/vision/README.md` (20 photos: menus, signs, labels; expected OCR text), `golden/scenes/*.yaml` (scripted learner turns with expected goals met and expected correction), 5 sample rows each.
13. **ADR templates** 0003 (model defaults: table per capability with chrF, judge scores, CER, cost/1k at 2027 prices, latency, decision + fallback, sunset dates), 0004 (TTS voices: MOS table incl. MAI-Voice-2 and ElevenLabs, default + fallback vendor per voice gender, slow style verdict, output formats per vendor — Gemini returns PCM/WAV only, so MP3 needs our encoder; OpenAI/Azure can return MP3), 0005 (tone scoring: Azure wrong-tone detection rate, pitch prototype observations, **decision on whether GT work is feasible for v1.1**), **0007 (TTS output rights per provider: may we store, redistribute and sell pre-rendered audio; attribution; restrictions; counsel sign-off)**.

**Acceptance (run B)** — `commands-b.test.ts`, `adapters.test.ts`:
- [ ] `tts-blind` with a fixed seed produces the same anonymised mapping twice; the rating sheet contains no candidate names; `key.json` is written separately; `tts-score` computes MOS/CI on a fixture sheet.
- [ ] `pa-tone-check` computes the "noticed" percentage correctly on fake scores.
- [ ] Real adapters never put keys in URLs (unit test over constructed requests); real mode refuses to run without `--real`; stubs throw `NotVerifiedError`.
- [ ] `verify-models` flags a fixture model with a shutdown date 120 days after `--date` and passes one 400 days after.
- [ ] `pnpm exec tsc --noEmit` passes.

## Out of scope
Running real evaluations (owner/Claude do it); production registry code (T20); anything outside `spikes/evals` and the four ADR files.

## Verification commands
```powershell
pnpm -C spikes/evals install --ignore-workspace --frozen-lockfile
pnpm -C spikes/evals test
pnpm -C spikes/evals exec tsc --noEmit
```

## Owner inputs needed
After merge: dev keys in `spikes/evals/.env` (never committed), 3 native raters for the blind test, the recorded clips, completion of the 200-item golden set, counsel's reading of TTS terms for ADR 0007. Claude runs the commands and drafts ADRs 0003–0005 and 0007 for the owner to accept at G0.

## Pitfalls
- Judge and candidate must be different vendors; enforce it in the CLI.
- Keep audio files out of git except tiny synthetic fixtures.
- Prices in `src/prices.ts` carry `verify` + `effectiveFrom`; compute cost at the 2027 rows.

## Split plan
- **T08.A** Run A (items 1–7). Acceptance: `metrics.test.ts`, `pitch.test.ts`, `commands-a.test.ts`.
- **T08.B** Run B (items 8–13). Acceptance: `commands-b.test.ts`, `adapters.test.ts`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T08.A"` or `"T08.B"`).
