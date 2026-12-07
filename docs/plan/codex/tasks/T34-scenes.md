---
id: "T34"
title: "Scenes — turn-based AI role-play from the learner's deck (language-pinned, drift detection, goal cards, hint/rescue, metering, recap → cards)"
milestone: "M7"
repo: "new — C:\\\\Projects\\\\sayloop (worktree from main)"
lane: "api+app"
size: "M+split"
depends_on: ["T21.B", "T22", "T19.B", "T33", "T29.A"]  # run A; run B also T31.A, T27, T28.B
scope_paths: ["apps/api/src/routes/scenes.route.ts", "apps/api/src/services/scenes/**", "apps/api/test/scenes*.test.ts", "apps/api/test/factories/scene.ts", "apps/api/test/e2e-seeds/scenes.ts", "packages/content/sources/scenes/**", "packages/content/src/lint/scenes.ts", "packages/content/src/commands/lint.ts (register the scenes rule only)", "packages/content/test/scenes-lint.test.ts", "apps/app/app/(tabs)/speak.tsx", "apps/app/app/scene/**", "apps/app/src/features/scenes/**", "apps/app/test/scenes/**", "apps/app/e2e/scene.spec.ts", "packages/i18n/locales/en/scenes.json", "packages/i18n/locales/th/scenes.json"]
acceptance_tests: ["apps/api/test/scenes.test.ts", "apps/api/test/scenes-metering.test.ts", "packages/content/test/scenes-lint.test.ts", "apps/app/test/scenes/scene-screen.test.tsx", "apps/app/e2e/scene.spec.ts"]
preinstalled_deps: []
owner_inputs: "native review of the 6 scene scripts (O-26); unreviewed scenes stay hidden behind a flag"
---

# T34 · Scenes

## Goal
The flagship paid practice: short **voice role-plays** set in the learner's real life — **taxi/Grab, street food, pharmacy, dinner with your partner's parents** (+ market and condo landlord below the cut line) — where **goal cards tick off live**, the character **prompts self-correction**, **Hint** suggests the phrase from the learner's own deck, **Rescue** turns a native-language sentence into Thai, and the **recap** turns mistakes and useful lines into cards. Turn-based (STT → LLM → TTS), **pinned to Thai**, **metered** so margins hold.

## Prepare (orchestrator)
Scene drafts are authored by Codex in run A; native review happens later (O-26). Then acceptance tests → commit → `-Stage seal` → `-Stage run` in the background (run-order §1).
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T34.A -Repo C:\Projects\sayloop -Base main
.\codex-task.ps1 -Stage prepare -TaskId T34.B -Repo C:\Projects\sayloop -Base main
```

## Context (read first)
- Plan `03-experience-design.md` §4.6 (flow), §6.3 (`goal_met`), §4.7 (paywall placements); `04-architecture.md` §5.1 (scene routes), §6.1–§6.3 (`SceneTutor` port, registry), §9.2 (free: 3 lifetime tasters ≤3 min; Plus 30 min/month), §4.3 (`scene_sessions` text-only, `mistakes`), §14 (transcripts 30 days); `01` §7 (margin guardrails); `06` D18, D19.
- `@repo/core`: `SceneDef`, `SceneTurn`, plans; `@repo/ai`: `SceneTutor` (fake scripted in tests), transcriber; T22 tts service (reply audio via cache/stream); T19 `aiRoute`, quotas (`scene_seconds`); T18.A `requireConsent` (`ai_processing` for every scene route; audio turns additionally `voice_processing`, checked in the turn handler when the body is audio); T33 voice consent sheet; T27 recorder; T28.B Catch flow; `deps.flags.get('scenes_unreviewed')` for unreviewed scenes.
- **Transparency:** the intro card states plainly that the character is an AI ("You're practising with an AI character") — EU AI Act Art. 50 transparency (verify its application date; we show it everywhere regardless).
- **Reporting AI output:** every character reply has a Report action (`ai_output_offensive` / `wrong_translation` / `other`, target `{type:'scene_turn', sessionId, turnIndex}`; the server snapshots the reply text, T24.A2).
- Research [LS]: prompts (getting the learner to self-correct) beat recasts; native-audio models drift into English — enforce the target language and detect drift.

## Depends on
Run A: T21.B, T22, T19.B, T33 (hard: consent sheet + consent middleware usage), T29.A (content lint). Run B: run A, T31.A, T27, T28.B.

## Scope (build exactly this)
**Run A — scene content + server**
1. **Scene drafts** `packages/content/sources/scenes/th/*.yaml` for 6 scenes (4 launch + market + condo landlord): persona (name, role, speaking style, politeness toward the learner), 2–4 goals with success criteria and target item ids from packs, 3 pre-teach items, CEFR level, `maxTurns: 12`, `verification: 'ai_checked'` until reviewed; **scene lint** (`src/lint/scenes.ts`): goals 2–4, target/pre-teach items exist, persona complete, no personal names of real people, politeness consistent with learner form handling.
2. **Routes** (`aiRoute`, capability `scene_seconds`; voice consent required for audio turns):
   - `POST /v1/scenes/:id/start` → checks the plan: free users limited to **3 lifetime taster sessions** and **≤180 s each**; Plus/Founder by monthly seconds; creates `scene_sessions`; returns `{ sessionId, intro, goals, preteach }`; unpublished/unverified scenes are hidden unless the `scenes_unreviewed` flag is on.
   - `POST /v1/scenes/:sessionId/turn` → body `audio/wav` (≤15 s) or JSON `{ text }` → transcribe (hint `th`) → `SceneTutor.turn` with scene context + the learner's deck phrases + form → structured `{ reply, romanization, gloss (learner's native language), correctionPrompt?, goalsMet[], hint? }`; **drift detector**: the reply must be mostly Thai script (≥80% of letters Thai, ignoring punctuation and a small allowlist of names) — otherwise regenerate **once** with a stronger instruction, then `PROVIDER_BUSY`; returns the turn + reply audio via the TTS service (`{ url }` on cache hit or a flag for the client to stream `/v1/tts`).
   - **Metering:** scene seconds per turn = user audio seconds (or 3 s for text turns) + estimated reply speech seconds (characters ÷ speaking rate from config); consumed after each turn; when the remaining allowance is exhausted, the turn response includes `ended: true, reason: 'minutes_exhausted'` and further turns are refused gracefully.
   - `POST /v1/scenes/:sessionId/end` → recap: up to **3 fixes** (from correction prompts/mismatches), suggested phrases to add (goal items + useful character lines as item drafts), goals met; writes `mistakes` rows; `scene_sessions.turns` stores **text only**.
   - Ledger rows for every provider call (via middleware); register routes + factories.

**Run B — UI**
3. **Speak tab**: scene list with minutes left (Plus) or tasters left (free), lock + paywall placement `taster_exhausted`.
4. **Scene screens** (`scene/[id]`, `scene/[id]/recap`): intro (character illustration placeholder, **"AI character" disclosure**, goals, pre-teach phrases with audio); each character reply has a **Report** action; turns — hold-to-talk (T27 recorder, consent) or type; transcript with romanization toggle and gloss; **Hint** (shows the matching phrase from the learner's deck), **Rescue** (native-language input → `/v1/translate` → "Say: …" with audio), **Slow down** (replays the reply in `slow` style); goal cards tick with `goal_met` FeelEvent (earcon after the reply audio ends); minutes-left indicator; graceful end when minutes run out.
5. **Recap**: 3 fixes, "your best line" (replayed from the on-device clip only), **"Add these phrases"** → Catch flow creating items/cards with `source: 'scene'`.

## Out of scope
Realtime voice (v2), more scenes (v1.1), top-ups (v1.1), illustrations (placeholder assets; art later).

## Files and directories
As in `scope_paths`.

## Acceptance criteria
- [ ] Scene lint passes for the 6 drafts; a draft with 1 goal or a missing item id fails.
- [ ] Server (fake tutor): goals tick exactly as scripted; an English-only fake reply triggers **one** regeneration and succeeds when the second reply is Thai; two English replies → `PROVIDER_BUSY`; transcripts stored as text only (no audio columns/bytes).
- [ ] Metering: free user — 4th scene start → `QUOTA_EXCEEDED` with `upgrade`; a taster ends at 180 s with `ended: true`; Plus monthly allowance enforced across sessions; each turn writes ledger rows; **cost per scene-minute ≤ $0.02** computed from the ledger using the 2027 price rows over a representative scripted scene (fake usage units defined in the test from the plan's unit costs).
- [ ] `/end` returns ≤3 fixes and suggested phrases; `mistakes` rows written.
- [ ] UI (jest-expo): goal card tick emits `goal_met`; Hint shows a deck phrase; Rescue calls translate; text-only path works without a microphone; the intro shows the AI-character disclosure; Report on a reply posts a `scene_turn` target.
- [ ] Server: without `ai_processing` every scene route → `FORBIDDEN`; an audio turn without `voice_processing` → `FORBIDDEN`, a text turn is allowed.
- [ ] Playwright (fake API): complete a scene with 3 typed turns → goals ticked → recap → "Add these phrases" → the cards appear in My phrases with source `scene`.
- [ ] `pnpm verify:task T34` passes.

## Verification commands
```powershell
pnpm --filter @repo/api test -- scenes
pnpm --filter @repo/content test -- scenes
pnpm --filter @repo/app test -- scenes
pnpm e2e:web -- scene.spec.ts
pnpm verify:task T34
```

## Owner inputs needed
Native review of the scene scripts (export via the T29 review round trip); DC2 plays one full scene per launch scene on devices and measures turn latency on staging (target p50 <2.5 s).

## Pitfalls
- Keep the scene context prefix static and first in the prompt (implicit caching lowers cost).
- Never let the character switch to English except in the separate gloss field.
- Don't store the learner's audio; "best line" replay is on-device only.

## Split plan
- **T34.A** Run A. Acceptance: `scenes.test.ts`, `scenes-metering.test.ts`, `scenes-lint.test.ts`.
- **T34.B** Run B. Acceptance: `scene-screen.test.tsx`, `scene.spec.ts`.

## Report
Final message: JSON per `docs/codex/task-result.schema.json` (`task_id: "T34.A"` or `"T34.B"`).
