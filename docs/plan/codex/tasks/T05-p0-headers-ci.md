---
id: "T05"
title: "Prototype deployment config, security headers, CI and repo hygiene"
milestone: "P0"
repo: "prototype — C:\\\\Projects\\\\translator (worktree from p0/base)"
lane: "proto-config"
size: "S"
depends_on: ["T01"]
scope_paths: ["vercel.json", ".github/workflows/ci.yml", ".env.example", ".gitignore", ".nvmrc", "package.json (engines only)", "LICENSE", "test/config.test.cjs"]
acceptance_tests: ["test/config.test.cjs"]
preinstalled_deps: []
owner_inputs: "copyright holder name for LICENSE (placeholder allowed)"
---

# T05 · Prototype deployment config, headers, CI

## Goal
Pin the functions near users, add the missing security headers, run the tests on every push, and make the repo's configuration understandable to a new developer (or a buyer) — without touching application code.

## Prepare (orchestrator — exact commands)
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T05 -Repo C:\Projects\translator -Base p0/base -PackageManager npm
# acceptance commit: test/config.test.cjs
.\codex-task.ps1 -Stage seal -TaskId T05 -Repo C:\Projects\translator
.\codex-task.ps1 -Stage run  -TaskId T05 -Repo C:\Projects\translator -PackageManager npm `
   -Spec <plan>\codex\tasks\T05-p0-headers-ci.md -Schema <plan>\codex\task-result.schema.json -VerifyCmd "npm test"
```

## Context (read first)
- Current `vercel.json`: a no-op rewrite `/api/(.*) → /api/$1` and only `X-Frame-Options: DENY`. No region (defaults to US East; users are in Southeast Asia) [BE][QA].
- The page uses **one inline script and inline styles** (so CSP must allow `'unsafe-inline'` for scripts and styles in the prototype), fetches only same-origin `/api/*`, plays audio from `blob:`/`data:` URLs, uses the microphone and camera (file input).
- `.gitignore` has a pending `.env*` rule that would also ignore a future `.env.example`; there are duplicate `.vercel` entries [QA].
- `package.json` has no `engines`. The code needs `AbortSignal.any` (Node ≥20.3) **and** the test script `node --test test/*.test.cjs` relies on Node's built-in glob expansion under Windows cmd (Node ≥21) [QA]; CI and `.nvmrc` use 24, so `engines` is `>=22`.
- The Codex runner writes nothing into this repo (its reports live in `translator-wt\_out`), but `.codex/` and the owner's untracked `.claude/` folder must never be committed by a stray `git add -A`.
- Env var names used after T02/T03: `GOOGLE_AI_API_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY`, `TRANSLATE_PROVIDER`, `TRANSLATE_MODEL`, `OPENAI_TRANSLATE_MODEL`, `TRANSLATE_VISION_MODEL`, `TRANSLATE_TTS_MODEL`, `TRANSLATE_TTS_STREAM_MODEL`, `TRANSLATE_TTS_VOICE`, `TRANSCRIBE_MODEL`, `RETRY_BASE_MS`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `ACCESS_CODE_SHA256`, `ACCESS_COOKIE_SECRET`, `DAILY_AI_CALL_CAP`, `AI_ENABLED`, `SMOKE_BASE_URL`, `SMOKE_ACCESS_CODE`.

## Depends on
T01. Independent of T02–T04 (different files).

## Scope (build exactly this)
1. **`vercel.json`**: remove the no-op rewrite; add `"regions": ["sin1"]`; `functions` entry for `api/translate/tts.ts` with `maxDuration: 60` (others default); headers for `/(.*)`:
   - `Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob: data:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`
   - `Permissions-Policy: microphone=(self), camera=(self), geolocation=()`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `X-Content-Type-Options: nosniff`
   - keep `X-Frame-Options: DENY`
2. **`.github/workflows/ci.yml`**: on push and pull_request; `ubuntu-latest`; `actions/setup-node` with Node 24 and npm cache; `npm ci`; `npm test`.
3. **`.env.example`**: every name listed in Context, one per line as `NAME=` (no values), grouped with `#` comments; no real values.
4. **`.gitignore`**: dedupe; keep `.env*` ignored but add `!.env.example`; keep `node_modules/`, `dist/`, `.vercel/`, `*.log`; add `.codex/` and `.claude/`.
5. **`.nvmrc`** = `24`; `package.json` `"engines": { "node": ">=22" }` (no other package.json changes).
6. **`LICENSE`**: "Copyright (c) 2026 <HOLDER>. All rights reserved. This software is proprietary and confidential…" (short, standard all-rights-reserved text). Use the holder name from the orchestrator if provided, else `the project owner`.
7. **`test/config.test.cjs`** (node:test) asserting the above.

## Out of scope
Application code, service worker, manifest/icons, deployment itself.

## Files and directories
`vercel.json`, `.github/workflows/ci.yml`, `.env.example`, `.gitignore`, `.nvmrc`, `package.json` (engines), `LICENSE`, `test/config.test.cjs`.

## Acceptance criteria
- [ ] `test/config.test.cjs` passes: `vercel.json` has `regions` `["sin1"]`, no `rewrites`, and all five headers with the exact directives above (CSP includes `frame-ancestors 'none'` and `connect-src 'self'`; Permissions-Policy includes `microphone=(self)` and `camera=(self)`).
- [ ] `.env.example` lists every name in Context; no line has a value after `=`.
- [ ] `git check-ignore .env.example` returns nothing (not ignored); `git check-ignore .env.local`, `git check-ignore .codex/x` and `git check-ignore .claude/x` confirm ignored (asserted in the test via `child_process`).
- [ ] `package.json` has `engines.node` `>=22`; `.nvmrc` is `24`.
- [ ] The CI workflow contains these exact lines (trimmed): `runs-on: ubuntu-latest`, `node-version: 24`, `run: npm ci`, `run: npm test`, and triggers `push` and `pull_request` (line assertions; no YAML parser dependency).
- [ ] All other tests still pass.

## Verification commands
```powershell
npm test
git check-ignore -v .env.example; git check-ignore -v .env.local
```

## Owner inputs needed
Optional holder name for LICENSE. After merge, the owner confirms in Vercel that the region shows `sin1` (Hobby allows one function region; only multi-region needs Pro — verify on the dashboard).

## Pitfalls
- A too-strict CSP breaks the inline script; keep `'unsafe-inline'` for the prototype only (the rebuild uses a strict CSP).
- Don't add `.env.example` values, even fake-looking ones.

## Report
Final message: JSON per the result schema (`task_id: "T05"`).
