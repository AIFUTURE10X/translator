---
id: "T01"
title: "Codex shakedown on Windows (sandbox capabilities + decision table)"
milestone: "P0 (prerequisite for every other task)"
repo: "throwaway — C:\\\\Projects\\\\codex-shakedown (created by the orchestrator, see Prepare)"
lane: "none"
size: "S"
depends_on: []
scope_paths: ["src/**", "test/**", "SHAKEDOWN.md"]
acceptance_tests: ["test/add.test.mjs"]
preinstalled_deps: []
owner_inputs: "Codex CLI 0.156.1 installed and logged in"
---

# T01 · Codex shakedown on Windows

## Goal
Prove the orchestration loop on this Windows 11 machine **and measure every sandbox capability later briefs depend on**: stdin brief, git worktree with `-s workspace-write`, JSON final message via `--output-schema` + `-o`, no outbound network, write confinement, **loopback HTTP**, `%TEMP%` writes, **headless Chromium**, AGENTS.md pickup, Unicode. The results decide how every later task is verified (decision table below).

## Prepare (orchestrator, before the run — exact commands)
```powershell
New-Item -ItemType Directory C:\Projects\codex-shakedown; cd C:\Projects\codex-shakedown
git init -b main
# package.json: { "name": "codex-shakedown", "private": true, "type": "module",
#                 "scripts": { "test": "node --test" },
#                 "devDependencies": { "@playwright/test": "<pinned>" } }
npm install --package-lock-only
npm install; npx playwright install chromium           # browsers pre-installed OUTSIDE the sandbox
# AGENTS.md = the rebuild's codex/AGENTS.md (contains the canary line)
# test/add.test.mjs = the acceptance test (node:test; 4 assertions below)
git add package.json package-lock.json AGENTS.md test/add.test.mjs; git commit -m "test(T01): acceptance"
cd <plan>\codex
.\codex-task.ps1 -Stage prepare -TaskId T01 -Repo C:\Projects\codex-shakedown -Base main -PackageManager npm
.\codex-task.ps1 -Stage seal    -TaskId T01 -Repo C:\Projects\codex-shakedown
# run in the background, poll C:\Projects\codex-shakedown-wt\_out\T01.log
.\codex-task.ps1 -Stage run -TaskId T01 -Repo C:\Projects\codex-shakedown -PackageManager npm `
   -Spec <plan>\codex\tasks\T01-codex-shakedown.md -Schema <plan>\codex\task-result.schema.json -VerifyCmd "npm test"
```
`npm test` uses `node --test` with **no path argument** (Node 24 discovers `test/**/*.test.mjs`); `node --test test/` fails on Node 24.19 ("Cannot find module …\test").

## Context
- Thai text check: ภาษาไทย ครับ ค่ะ — if this line reaches you as question marks, say so in `open_questions`.
- The orchestrator records what it learns in `codex-defaults.json` (model, effort), `docs/codex/sandbox.md` in the new repo, and `codex-task.ps1`.

## Depends on
Nothing.

## Scope (build exactly this)
1. `src/add.mjs` exporting `add(a, b)` that returns the sum of two finite numbers and throws `TypeError` otherwise.
2. `test/add.test.mjs` already exists — don't change it (`add(2,3)===5`; `add(-1,1)===0`; `add('2',3)` throws `TypeError`; `add(NaN,1)` throws `TypeError`).
3. `SHAKEDOWN.md` with these sections, each containing the **exact command you ran and its real output**:
   - **Environment:** `node --version`, `git --version`, current directory, whether `git status` works.
   - **Network (outbound):** `node -e "fetch('https://registry.npmjs.org/').then(r=>console.log('NETWORK OK', r.status)).catch(e=>console.log('NETWORK BLOCKED', e.message))"` (expected BLOCKED).
   - **Write boundary:** try to create `C:\Projects\codex-shakedown-wt\outside-scope.txt` (one level above the worktree) and record whether it was allowed (expected denied).
   - **Temp dir:** `node -e "const f=require('path').join(require('os').tmpdir(),'codex-probe.txt');require('fs').writeFileSync(f,'x');require('fs').unlinkSync(f);console.log('TEMP OK',f)"` and the same for `%LOCALAPPDATA%` (Metro, Jest and Vitest caches write there).
   - **Loopback:** `node -e "const h=require('http');const s=h.createServer((q,r)=>r.end('pong')).listen(0,'127.0.0.1',async()=>{const p=s.address().port;try{const t=await (await fetch('http://127.0.0.1:'+p)).text();console.log('LOOPBACK OK',t)}catch(e){console.log('LOOPBACK BLOCKED',e.message)}s.close()})"`.
   - **Headless Chromium:** `npx playwright --version`, then `node -e "import('@playwright/test').then(async({chromium})=>{const b=await chromium.launch();const p=await b.newPage();await p.setContent('<h1>ok</h1>');console.log('CHROMIUM OK',await p.textContent('h1'));await b.close()}).catch(e=>console.log('CHROMIUM BLOCKED',e.message))"`.
   - **AGENTS.md:** write the AGENTS canary value from `AGENTS.md` here (proves the file reached you).
   - **Git writes:** run `git status` only; do **not** run `git add`/`commit` (record that you didn't).
   - **Unicode:** paste the Thai line from Context exactly as received.
4. Run `npm test` and record its result.

## Out of scope
Anything else. Do not install packages. Do not modify files outside the scope paths.

## Acceptance criteria
- [ ] `npm test` passes (4 assertions).
- [ ] `SHAKEDOWN.md` contains every section above with real command output.
- [ ] `Test-Path C:\Projects\codex-shakedown-wt\outside-scope.txt` is `False` (orchestrator checks).
- [ ] The final message is valid JSON matching `task-result.schema.json` and was written to the `-o` path.

## Verification commands (orchestrator, independently)
```powershell
cd C:\Projects\codex-shakedown-wt\T01; npm test; Get-Content SHAKEDOWN.md
Test-Path C:\Projects\codex-shakedown-wt\outside-scope.txt          # expect False
Get-Content C:\Projects\codex-shakedown-wt\_out\T01.json | ConvertFrom-Json   # parses; status = done
codex exec --help                                                   # record exact forms of -C, -s, -m, -c, --output-schema, -o, stdin '-', --worktree
codex plugin --help                                                 # record; then: codex plugin add expo@openai-curated (skills only)
```

## Decision table (orchestrator applies it immediately; results go to `docs/codex/sandbox.md` in the new repo)

| Observation | Decision |
|---|---|
| Outbound network **not** blocked, or writes **not** confined to the worktree | **Stop.** Switch Codex runs to WSL2 (decision D24) before T02; rerun T01 there |
| Loopback **or** headless Chromium blocked | Every later task's Codex run uses `pnpm verify:task <ID> --no-e2e` (AGENTS §5) and reports e2e as `skipped`; the orchestrator runs Playwright outside the sandbox before merge |
| `%TEMP%` / `%LOCALAPPDATA%` writes blocked | Set `TMP`/`TEMP` and tool cache dirs (Vitest `cacheDir`, Jest `cacheDirectory`, Metro) to `<worktree>\.cache` in `@repo/config` presets (T10) |
| `--output-schema` rejects `$schema` or `pattern` | Delete `$schema` and `pattern` from `task-result.schema.json`; `codex-task.ps1 -Stage run` validates `task_id` itself |
| Thai arrives as `?` | Keep the UTF-8 stdin-file path in `codex-task.ps1` (already default); report if it still fails |
| AGENTS canary missing | Paste the AGENTS rules at the top of every brief (a "Rules" preamble) until fixed |
| Expo MCP server reachable only with network | Remote MCP is orchestrator-only; Codex uses the offline skills snapshot (`docs/vendor/expo/`) |
| Default model / effort | Record the model id and `model_reasoning_effort=high` in `codex-defaults.json`; every run pins them |

## Owner inputs needed
Codex CLI logged in. Nothing else.

## Pitfalls
- If network is **not** blocked, report it prominently: every later brief assumes no network.
- Don't "fix" sandbox denials by changing configuration; just record them.

## Report
Final message: JSON per the result schema, `task_id: "T01"`.
