// T05 acceptance: deployment config, security headers, CI and repo hygiene. Written before the implementation.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

const ENV_NAMES = [
  "GOOGLE_AI_API_KEY", "OPENAI_API_KEY", "GROQ_API_KEY", "TRANSLATE_PROVIDER", "TRANSLATE_MODEL",
  "OPENAI_TRANSLATE_MODEL", "TRANSLATE_VISION_MODEL", "TRANSLATE_TTS_MODEL", "TRANSLATE_TTS_STREAM_MODEL",
  "TRANSLATE_TTS_VOICE", "TRANSCRIBE_MODEL", "RETRY_BASE_MS", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN",
  "ACCESS_CODE_SHA256", "ACCESS_COOKIE_SECRET", "DAILY_AI_CALL_CAP", "AI_ENABLED", "SMOKE_BASE_URL", "SMOKE_ACCESS_CODE",
];

test("vercel.json pins sin1, drops the no-op rewrite and sets the TTS function duration", () => {
  const config = JSON.parse(read("vercel.json"));
  assert.deepEqual(config.regions, ["sin1"]);
  assert.equal(config.rewrites, undefined);
  assert.equal(config.functions["api/translate/tts.ts"].maxDuration, 60);
});

test("vercel.json sends the five security headers on every path", () => {
  const config = JSON.parse(read("vercel.json"));
  const all = config.headers.find((h) => h.source === "/(.*)");
  assert.ok(all, "a header block for /(.*) exists");
  const headers = Object.fromEntries(all.headers.map((h) => [h.key.toLowerCase(), h.value]));
  assert.equal(
    headers["content-security-policy"],
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob: data:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  );
  assert.equal(headers["permissions-policy"], "microphone=(self), camera=(self), geolocation=()");
  assert.equal(headers["referrer-policy"], "strict-origin-when-cross-origin");
  assert.equal(headers["x-content-type-options"], "nosniff");
  assert.equal(headers["x-frame-options"], "DENY");
});

test(".env.example lists every variable name with no values", () => {
  const lines = read(".env.example").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  for (const line of lines) assert.match(line, /^[A-Z][A-Z0-9_]*=$/, `line must be NAME= with no value: "${line}"`);
  const names = new Set(lines.map((l) => l.slice(0, -1)));
  for (const name of ENV_NAMES) assert.ok(names.has(name), `.env.example is missing ${name}`);
});

function ignored(p) {
  const result = spawnSync("git", ["check-ignore", "-q", p], { cwd: root });
  if (result.status !== 0 && result.status !== 1) throw new Error(`git check-ignore failed for ${p}: ${result.stderr}`);
  return result.status === 0;
}

test(".gitignore keeps secrets and tool folders out but tracks .env.example", () => {
  assert.equal(ignored(".env.example"), false, ".env.example must not be ignored");
  for (const p of [".env", ".env.local", ".env.production", ".codex/x", ".claude/x", "node_modules/x", "dist/x", ".vercel/x", "debug.log"]) {
    assert.equal(ignored(p), true, `${p} must be ignored`);
  }
  const entries = read(".gitignore").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  assert.equal(new Set(entries).size, entries.length, ".gitignore has no duplicate entries");
});

test("Node version is pinned and package.json scripts are exactly the known set", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.deepEqual(pkg.engines, { node: ">=22" });
  assert.equal(read(".nvmrc").trim(), "24");
  assert.deepEqual(pkg.scripts, {
    build: "tsc",
    dev: "npx --yes vercel@54.2.0 dev",
    local: "npm run build && node server.cjs",
    pretest: "npm run build",
    test: "node --test test/*.test.cjs",
    smoke: "node scripts/smoke-live.cjs",
  });
  assert.deepEqual(pkg.devDependencies, { "@types/node": "^22.0.0", typescript: "^5.7.0" });
  assert.equal(pkg.dependencies, undefined);
});

test("CI runs npm ci and npm test on Node 24 for pushes and pull requests", () => {
  const text = read(".github/workflows/ci.yml");
  const lines = text.split(/\r?\n/).map((l) => l.trim().replace(/^-\s+/, ""));
  assert.ok(lines.includes("runs-on: ubuntu-latest"));
  assert.ok(lines.some((l) => /^node-version:\s*['"]?24['"]?$/.test(l)), "node-version: 24");
  assert.ok(lines.includes("run: npm ci"));
  assert.ok(lines.includes("run: npm test"));
  assert.match(text, /\bpush\b/);
  assert.match(text, /\bpull_request\b/);
});

test("LICENSE is an all-rights-reserved proprietary notice", () => {
  const license = read("LICENSE");
  assert.match(license, /Copyright \(c\) 2026/);
  assert.match(license, /All rights reserved/i);
  assert.match(license, /proprietary/i);
});
