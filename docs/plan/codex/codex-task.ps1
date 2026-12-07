<#
.SYNOPSIS
  Run one Codex task brief in its own git worktree, then verify independently.
  Used by the orchestrator (Claude). Flag forms are confirmed in task T01 (`codex exec --help`, Codex CLI 0.156.1)
  and recorded in codex-defaults.json next to this script; adjust them here once, never per task.

  Stages (run in this order):
    -Stage prepare : worktree + branch from -Base; optional scaffold copy; optional pre-installed deps
                     (network is used HERE, by the orchestrator, never by Codex); install.
                     Then the orchestrator writes the failing acceptance tests / reference files / fixtures
                     into the worktree and commits them ("test(Txx): acceptance").
    -Stage seal    : records refs/codex/<ID>/base = HEAD (the acceptance commit). verify-task diffs against it,
                     so the orchestrator's own commits (scaffold, deps, tests, references) never count as Codex changes.
    -Stage run     : pipes the brief to `codex exec` via a stdin FILE (UTF-8 safe, no 32K command-line limit),
                     with a transcript log, a wall-clock timeout and a pinned model/effort; then runs the
                     independent verification with VERIFY_BASE=refs/codex/<ID>/base.
                     Codex runs take 20-60 min and the orchestrator's shell tools cap at 10 min:
                     ALWAYS launch -Stage run in the background and poll "$OutRoot\<ID>.log".
    -Stage reset   : before a retry: hard-reset the worktree to the base ref and clean untracked files
                     (node_modules kept), so a retry never inherits a failed attempt.

  Reports and logs go to "<repo>-wt\_out" (OUTSIDE the repository), never into the repo.

.EXAMPLE  (rebuild repo, package that does not exist yet)
  # scaffold folders are orchestrator-authored, outside the repo: C:\Projects\sayloop-scaffolds\<ID>\ (relative paths kept)
  .\codex-task.ps1 -Stage prepare -TaskId T13 -Repo C:\Projects\sayloop -Base main `
     -Scaffold C:\Projects\sayloop-scaffolds\T13
  # orchestrator copies reference files to docs/reference/prototype/, writes packages/audio/test/*.test.ts, commits
  .\codex-task.ps1 -Stage seal -TaskId T13 -Repo C:\Projects\sayloop
  .\codex-task.ps1 -Stage run  -TaskId T13 -Repo C:\Projects\sayloop -Spec C:\Projects\sayloop\docs\tasks\T13.md   # in background

.EXAMPLE  (standalone spike folder, not part of the workspace)
  .\codex-task.ps1 -Stage prepare -TaskId T07.A -Repo C:\Projects\sayloop -WorkDir spikes\audio-spike -IgnoreWorkspace `
     -Scaffold C:\Projects\sayloop-scaffolds\T07.A -Deps "vitest@<pin> typescript@<pin>"

.EXAMPLE  (prototype, Phase 0 — npm, schema and brief from the plan folder)
  .\codex-task.ps1 -Stage prepare -TaskId T02 -Repo C:\Projects\translator -Base p0/base -PackageManager npm
  .\codex-task.ps1 -Stage seal    -TaskId T02 -Repo C:\Projects\translator
  .\codex-task.ps1 -Stage run     -TaskId T02 -Repo C:\Projects\translator -PackageManager npm `
     -Spec <plan>\codex\tasks\T02-p0-api-guard.md -Schema <plan>\codex\task-result.schema.json -VerifyCmd "npm test"
#>
param(
  [Parameter(Mandatory)] [ValidateSet("prepare", "seal", "run", "reset")] [string] $Stage,
  [Parameter(Mandatory)] [string] $TaskId,
  [Parameter(Mandatory)] [string] $Repo,
  [string] $Spec = "",
  [string] $Base = "main",
  [ValidateSet("pnpm", "npm")] [string] $PackageManager = "pnpm",
  [string] $Deps = "",
  [string] $DepsFilter = "",
  [string] $WorkDir = "",            # relative folder for standalone installs (e.g. spikes\evals)
  [switch] $IgnoreWorkspace,         # pnpm --ignore-workspace inside -WorkDir
  [string] $Scaffold = "",           # folder whose files are copied into the worktree (relative paths kept) and committed before deps
  [string] $VerifyCmd = "",
  [string] $Schema = "",
  [int]    $TimeoutMin = 75,
  [string] $Model = "",              # default from codex-defaults.json (written after T01)
  [string] $Effort = "",             # default from codex-defaults.json, e.g. "high"
  [string] $OutRoot = ""
)

$ErrorActionPreference = "Stop"
$OutputEncoding = New-Object System.Text.UTF8Encoding($false)
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)

$repoName = Split-Path $Repo -Leaf
$wtRoot   = Join-Path (Split-Path $Repo -Parent) "$repoName-wt"
$wt       = Join-Path $wtRoot $TaskId
$branch   = "task/$TaskId"
$baseRef  = "refs/codex/$TaskId/base"
if (-not $OutRoot) { $OutRoot = Join-Path $wtRoot "_out" }
$installDir = if ($WorkDir) { Join-Path $wt $WorkDir } else { $wt }
if (-not $Schema)    { $Schema = Join-Path $Repo "docs\codex\task-result.schema.json" }
if (-not $VerifyCmd) { $VerifyCmd = if ($PackageManager -eq "pnpm") { "pnpm verify:task $TaskId" } else { "npm test" } }
$defaultsFile = Join-Path $PSScriptRoot "codex-defaults.json"
$codexExe = ""
if (Test-Path $defaultsFile) {
  $d = Get-Content $defaultsFile -Raw -Encoding UTF8 | ConvertFrom-Json
  if (-not $Model  -and $d.model)  { $Model  = $d.model }
  if (-not $Effort -and $d.effort) { $Effort = $d.effort }
  if ($d.exe) { $codexExe = $d.exe }   # full path recorded by T01
}
if (-not $codexExe) {
  # npm installs a codex.cmd shim on Windows; Start-Process with redirection can't resolve PATHEXT itself.
  $codexExe = (Get-Command codex.exe, codex.cmd -ErrorAction SilentlyContinue | Select-Object -First 1).Source
}
New-Item -ItemType Directory -Force $wtRoot, $OutRoot | Out-Null

function Invoke-Checked([scriptblock] $block, [string] $what) {
  & $block
  if ($LASTEXITCODE -ne 0) { throw "$what failed (exit $LASTEXITCODE)" }
}

switch ($Stage) {

  "prepare" {
    if (Test-Path $wt) { throw "worktree $wt exists. For a retry use -Stage reset; to start over: git -C $Repo worktree remove --force $wt; git -C $Repo branch -D $branch; git -C $Repo update-ref -d $baseRef" }
    Write-Host "==> [$TaskId] worktree $wt on branch $branch from $Base"
    Invoke-Checked { git -C $Repo worktree add $wt -b $branch $Base } "git worktree add"

    if ($Scaffold) {
      Write-Host "==> [$TaskId] scaffold from $Scaffold"
      Copy-Item -Path (Join-Path $Scaffold "*") -Destination $wt -Recurse -Force
      git -C $wt add -A; Invoke-Checked { git -C $wt commit -m "chore(${TaskId}): scaffold (orchestrator)" } "scaffold commit"
    }

    if ($PackageManager -eq "pnpm") {
      $wsArgs = @(); if ($IgnoreWorkspace) { $wsArgs = @("--ignore-workspace") }
      if ($Deps) {
        $filterArgs = @(); if ($DepsFilter) { $filterArgs = @("--filter", $DepsFilter) }
        $depList = @($Deps -split '\s+' | Where-Object { $_ })   # splat as separate args (passing $Deps.Split() only sent the first)
        Invoke-Checked { pnpm -C $installDir @wsArgs @filterArgs add @depList } "pre-install of deps"
        git -C $wt add -A; Invoke-Checked { git -C $wt commit -m "chore(${TaskId}): pre-install deps: $Deps" } "deps commit"
      }
      Invoke-Checked { pnpm -C $installDir @wsArgs install --frozen-lockfile } "pnpm install"
    } else {
      if ($Deps) { throw "npm-mode tasks (prototype, T01) must not add dependencies" }
      if (-not (Test-Path (Join-Path $installDir "package-lock.json"))) {
        throw "npm ci needs package-lock.json. Orchestrator: run 'npm install --package-lock-only' in the repo, commit package-lock.json, then prepare again."
      }
      Invoke-Checked { npm --prefix $installDir ci } "npm ci"
    }
    Write-Host "==> [$TaskId] prepared. Now: copy reference files, write the acceptance tests, confirm they FAIL for the right reason, commit 'test($TaskId): acceptance', then -Stage seal."
  }

  "seal" {
    if (-not (Test-Path $wt)) { throw "worktree $wt not found; run -Stage prepare first" }
    $dirty = git -C $wt status --porcelain
    if ($dirty) { throw "worktree has uncommitted changes; commit the acceptance tests first:`n$dirty" }
    Invoke-Checked { git -C $wt update-ref $baseRef HEAD } "update-ref"
    $sha = git -C $wt rev-parse $baseRef
    Write-Host "==> [$TaskId] sealed: $baseRef = $sha. Next: -Stage run (in the background)."
  }

  "reset" {
    if (-not (Test-Path $wt)) { throw "worktree $wt not found" }
    Invoke-Checked { git -C $wt reset --hard $baseRef } "reset to base"
    Invoke-Checked { git -C $wt clean -fdx -e node_modules } "clean"
    Write-Host "==> [$TaskId] reset to $baseRef. Append the failure log to the brief's 'Retry notes' and run again."
  }

  "run" {
    if (-not $Spec) { throw "-Spec is required for -Stage run" }
    if (-not (Test-Path $wt)) { throw "worktree $wt not found; run -Stage prepare first" }
    git -C $wt rev-parse --verify --quiet $baseRef | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "$baseRef missing; run -Stage seal after committing the acceptance tests" }

    $log     = Join-Path $OutRoot "$TaskId.log"
    $outFile = Join-Path $OutRoot "$TaskId.json"
    $specIn  = Join-Path $OutRoot "$TaskId.spec.md"
    Start-Transcript -Path $log -Append | Out-Null
    # Keep Windows from idle-sleeping while Codex runs (an overnight sleep killed T10/T08.B once).
    # ES_CONTINUOUS | ES_SYSTEM_REQUIRED for this process only; no settings change, released in finally.
    Add-Type -Namespace CodexTask -Name Power -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint esFlags);' -ErrorAction SilentlyContinue
    $null = [CodexTask.Power]::SetThreadExecutionState([uint32]2147483649)
    try {
      # UTF-8 without BOM, so Thai text in briefs survives the stdin hop.
      [IO.File]::WriteAllText($specIn, (Get-Content $Spec -Raw -Encoding UTF8), (New-Object System.Text.UTF8Encoding($false)))
      $codexArgs = @("exec", "-C", $wt, "-s", "workspace-write", "--output-schema", $Schema, "-o", $outFile)
      if ($Model)  { $codexArgs += @("-m", $Model) }
      if ($Effort) { $codexArgs += @("-c", "model_reasoning_effort=$Effort") }
      $codexArgs += "-"
      if (-not $codexExe) { throw "codex executable not found on PATH; record its full path as 'exe' in codex-defaults.json" }
      # PowerShell 5.1 joins -ArgumentList without quoting: quote anything with spaces ourselves.
      $argLine = ($codexArgs | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }) -join ' '
      $file = $codexExe
      if ($codexExe -match '\.(cmd|bat)$') { $file = $env:ComSpec; $argLine = '/d /c "' + '"' + $codexExe + '" ' + $argLine + '"' }
      Write-Host "==> [$TaskId] $codexExe $argLine  (timeout $TimeoutMin min)"
      $p = Start-Process -FilePath $file -ArgumentList $argLine -NoNewWindow -PassThru `
             -RedirectStandardInput $specIn `
             -RedirectStandardOutput (Join-Path $OutRoot "$TaskId.stdout.log") `
             -RedirectStandardError  (Join-Path $OutRoot "$TaskId.stderr.log")
      $null = $p.Handle   # cache the handle, otherwise ExitCode is empty after WaitForExit (PowerShell 5.1)
      if (-not $p.WaitForExit($TimeoutMin * 60 * 1000)) {
        Write-Warning "[$TaskId] timeout after $TimeoutMin min; killing the codex process tree"
        taskkill /T /F /PID $p.Id | Out-Null
        $codexExit = 124
      } else { $codexExit = $p.ExitCode }

      Write-Host "==> [$TaskId] independent verification: $VerifyCmd (VERIFY_BASE=$baseRef)"
      $env:VERIFY_BASE = $baseRef
      Push-Location $wt
      try { cmd /c $VerifyCmd; $verifyExit = $LASTEXITCODE } finally { Pop-Location; Remove-Item Env:\VERIFY_BASE -ErrorAction SilentlyContinue }

      $status = "unknown"
      if (Test-Path $outFile) {
        $report = Get-Content $outFile -Raw -Encoding UTF8 | ConvertFrom-Json
        $status = $report.status
        if ($report.task_id -notmatch '^T[0-9]{2}(\.[A-Z][0-9]?)?$' -or $report.task_id -ne $TaskId) { Write-Warning "[$TaskId] report task_id '$($report.task_id)' does not match"; $status = "invalid" }
      }
      Write-Host ("==> [{0}] codex exit={1} status={2} verify exit={3}" -f $TaskId, $codexExit, $status, $verifyExit)
      Write-Host "    files changed since the base ref (Codex's work only):"
      git -C $wt diff --name-only $baseRef
      git -C $wt status --porcelain
      git -C $wt diff --stat $baseRef

      if ($verifyExit -ne 0 -or $status -ne "done") {
        Write-Warning "[$TaskId] NOT accepted. Retry once: -Stage reset, append the failure log to the brief, -Stage run. A second failure => split (see the brief's 'Split plan')."
        exit 1
      }
      Write-Host "==> [$TaskId] verified. Next: review the diff (scope, secrets, model IDs, provider text, acceptance tests byte-identical), commit, push $branch, PR, merge when CI is green, log in docs/progress.md."
    } finally {
      $null = [CodexTask.Power]::SetThreadExecutionState([uint32]2147483648)   # ES_CONTINUOUS only: allow sleep again
      Stop-Transcript | Out-Null
    }
  }
}
