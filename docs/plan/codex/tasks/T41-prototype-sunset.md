---
id: "T41"
title: "Prototype sunset — move-over banner with Export and a link to the new app's importer, a standalone export page that survives the redirect, and a self-unregistering service worker"
milestone: "M8 (when the web paid beta opens)"
repo: "prototype — C:\\\\Projects\\\\translator (worktree from p0/base = master after P0)"
lane: "proto-client"
size: "S"
depends_on: ["T04", "T31.B1"]  # the new app's import/prototype route must be live on app.<domain>
scope_paths: ["public/index.html", "public/sw.js", "public/export.html", "test/sunset.test.cjs", "test/helpers/translator-ui.cjs (stubs only)"]
acceptance_tests: ["test/sunset.test.cjs"]
preinstalled_deps: []
owner_inputs: "the new web app URL (app.<domain>); the date the domain redirect will start (O-38, ≥4 weeks after this deploy)"
---

# T41 · Prototype sunset

## Goal
Move **every** prototype user — not only the owner — into the new app without stranding their progress: an announcement banner that explains the change and offers **Export my deck** plus a link to the new app's importer; a **standalone `/export.html`** that keeps working after the domain redirect (it reads this origin's `localStorage`, which the new domain can't); and a final service worker that **unregisters itself and clears its caches**, so installed copies stop serving the old shell.

## Prepare (orchestrator — exact commands)
```powershell
.\codex-task.ps1 -Stage prepare -TaskId T41 -Repo C:\Projects\translator -Base p0/base -PackageManager npm
# acceptance commit: test/sunset.test.cjs; set NEW_APP_URL in the brief below
.\codex-task.ps1 -Stage seal -TaskId T41 -Repo C:\Projects\translator
.\codex-task.ps1 -Stage run  -TaskId T41 -Repo C:\Projects\translator -PackageManager npm `
   -Spec <plan>\codex\tasks\T41-prototype-sunset.md -Schema <plan>\codex\task-result.schema.json -VerifyCmd "npm test"
```
`NEW_APP_URL = <ORCHESTRATOR: https://app.<domain>>` — placeholder → report `blocked`.

## Context (read first)
- Rules: the prototype repo's `AGENTS.md` (prototype version). The T04 Export (`buildDeckExport`, format `translator-deck-export` v1) already exists; the new app imports that JSON at `import/prototype` (T31.B1) and accepts `?from=prototype`.
- The prototype's service worker (`public/sw.js`, cache `translator-v5`, network-first, `skipWaiting` + `clients.claim`) keeps serving the old shell to installed users; a redirect alone doesn't reach them.
- After the redirect (O-38), `https://<old-domain>/*` redirects to the new app **except `/export.html` and `/sw.js`**, so users who come back late can still export (same origin as their data).

## Depends on
T04 (Export), T31.B1 (the new app's importer is live).

## Scope (build exactly this)
1. **Banner** (`id="sunsetBanner"`, shown on every view, not dismissible for more than 24 h): "We've moved to the new app. Your phrases are on this device — **Export my deck**, then open the new app and import it. Your review progress comes with you." Buttons: **Export my deck** (existing export) and **Open the new app** → `${NEW_APP_URL}/import/prototype?from=prototype`.
2. **`public/export.html`**: a standalone page (no API, no dependency on `index.html`'s script) that reads `thai_learning_cards_v1` with guarded `localStorage` access, strips audio fields, builds the same export format (duplicate the small pure builder; keep it byte-compatible) and downloads `learning-cards-YYYY-MM-DD.json`; explains the next step with the link above; handles "nothing saved on this device".
3. **Final `public/sw.js`**: `install` → `skipWaiting()`; `activate` → delete **all** caches, `self.registration.unregister()`, then reload open clients once (`clients.matchAll` → `client.navigate(client.url)`); `fetch` → no interception (pure passthrough). `index.html` stops registering a new worker (it only unregisters existing registrations on load).
4. **Tests** `test/sunset.test.cjs` (node:test, vm harness + a small SW harness with fake `caches`, `registration`, `clients`): banner visible with both actions; the new-app link is exactly `${NEW_APP_URL}/import/prototype?from=prototype`; `export.html`'s builder output equals `buildDeckExport` for the same cards and contains no audio; the SW deletes every cache key, unregisters, navigates each client once and never calls `respondWith`.

## Out of scope
Server changes, the domain redirect itself (owner, O-38), any new feature.

## Acceptance criteria
- [ ] All existing tests pass; `test/sunset.test.cjs` passes.
- [ ] `git diff --name-only refs/codex/T41/base` lists only scope paths.

## Verification commands
```powershell
npm test
```

## Owner inputs needed
Deploy (O-07 procedure), then **O-38**: after ≥4 weeks, add a Vercel redirect of every path except `/export.html` and `/sw.js` to `NEW_APP_URL`, and keep the prototype project alive (gated API off: `AI_ENABLED=false`) for at least 6 more months so late users can export.

## Pitfalls
- Don't delete `localStorage` anywhere — the export depends on it.
- Keep `index.html`'s app script inline (the vm harness runs the last inline script).

## Report
Final message: JSON per the result schema (`task_id: "T41"`).
