# AGENTS.md (prototype repo, Phase 0 only)

This file is committed as `AGENTS.md` at the root of the **old prototype repo** (`C:\Projects\translator`, branch `p0/base`) by the orchestrator **before T02**. It applies to every Codex run there (T02–T05, T41). The rebuild repo has its own, different `AGENTS.md` — do not mix them.

> Canary: if a brief asks for the AGENTS canary, write `AGENTS-CANARY-P0` where it says.

## 1. What this repo is

A single-file vanilla-JS PWA (`public/index.html`, `public/learning.js`, `public/streaming-audio.js`, `public/sw.js`) plus plain Vercel Node functions (`api/**`, compiled by `tsc` from `lib/**` and `api/**` into `dist/`). It is the owner's live prototype. Phase 0 **protects** it (closes the open AI proxy, hardens the client, saves the owner's progress). It gets **no new features**.

## 2. Commands (Windows PowerShell and Linux)

| Purpose | Command |
|---|---|
| Build + all tests | `npm test` (runs `pretest` = `tsc`, then `node --test test/*.test.cjs`) |
| Local server | `npm run local` (after T02 needs `ACCESS_*` in `.env.local`, which only the owner edits) |

Use **npm** here (never pnpm or yarn). `npm test` is the definition of done. There is no CI until T05 merges; local `npm test` plus the orchestrator's scope check (`git diff --name-only refs/codex/<ID>/base`) is the gate.

## 3. Hard rules

- **No network.** You run in a sandbox without network access. Never call provider APIs; tests mock only `global.fetch`.
- **No dependencies.** The prototype stays dependency-free (`typescript` and `@types/node` only). Never run `npm install`, `npm ci` or `npx`.
- **Never create, read or modify `.env`, `.env.local` or any file holding secret values.** You may edit `.env.example` (names only) when your brief says so.
- **Never run git write commands** (`add`, `commit`, `stash`, `checkout`, `reset`, `switch`). The orchestrator commits.
- **Scope is a hard boundary.** Modify only the paths your brief lists as in scope. If the correct fix needs another path, stop and report it in `open_questions`.
- **Tests first.** The orchestrator commits the acceptance tests (and any sanctioned edits to existing tests) before your run. Do not weaken, skip, delete or rename them. Only the existing-test edits your brief explicitly sanctions are allowed.
- **Errors to clients are stable codes** (`lib/errors.ts` after T02): never copy provider text, stack traces or `err.message` into a response.
- **Keys only in headers**, never in URLs or logs.
- **Keep `public/index.html`'s app script inline** (the vm test harness runs the last inline `<script>`).
- **Model IDs** are read from env with defaults in one place per provider module; never scatter them.

## 4. Definition of done

1. Every acceptance criterion in the brief is met; `npm test` passes (all 44 original tests, with only the sanctioned edits, plus the new ones).
2. No files changed outside scope since `refs/codex/<ID>/base`; no new dependencies; `package-lock.json` unchanged.
3. No secrets, no provider text reachable by clients.

## 5. Status report

Your final message must be JSON matching `task-result.schema.json` (passed with `--output-schema`): `task_id`, `status` (`done | partial | blocked`), `summary`, `files_changed`, `tests[{name, result}]`, `commands_run[{cmd, exit_code}]`, `deviations`, `open_questions`, `owner_actions_needed`. Report `blocked` rather than working around a failing test or a missing "Verified shapes" block.
