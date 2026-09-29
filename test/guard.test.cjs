// T02 acceptance: access gate, kill switch, rate limits, safe errors. Written before the implementation.
// Contracts assumed by these tests (see docs/plan/codex/tasks/T02-p0-api-guard.md):
//   dist/lib/limiter.js exports MemoryLimiter (constructor(clock?: () => number)), UpstashLimiter
//   (constructor({ url, token, fetch? })), getLimiter(), setLimiterForTests(limiter | null).
//   Env (AI_ENABLED, VERCEL_ENV, UPSTASH_*, DAILY_AI_CALL_CAP, VERCEL) is read per request, not at module load.
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const path = require("node:path");
const { spawn } = require("node:child_process");

process.env.GOOGLE_AI_API_KEY = "fixture-only";
process.env.OPENAI_API_KEY = "fixture-only";
process.env.GROQ_API_KEY = "fixture-only";
process.env.ACCESS_COOKIE_SECRET = "test-cookie-secret-0123456789abcdef0123456789";
process.env.ACCESS_CODE_SHA256 = crypto.createHash("sha256").update("open-sesame").digest("hex");
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;
delete process.env.VERCEL;
delete process.env.VERCEL_ENV;
delete process.env.AI_ENABLED;
delete process.env.DAILY_AI_CALL_CAP;

const { signAccessCookie, withAccess, mockResponse } = require("./helpers/access.cjs");
const { MemoryLimiter, UpstashLimiter, setLimiterForTests } = require("../dist/lib/limiter.js");
const handlers = {
  text: require("../dist/api/translate/text.js").default,
  tts: require("../dist/api/translate/tts.js").default,
  voice: require("../dist/api/translate/voice.js").default,
  image: require("../dist/api/translate/image.js").default,
};
const unlock = require("../dist/api/unlock.js").default;
const health = require("../dist/api/health.js").default;

const WEBM = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(64, 1)]);
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 2)]);

function request(kind, extra = {}) {
  const base = {
    text: { method: "POST", query: {}, body: { text: "hello", sourceLang: "en", targetLang: "th" } },
    tts: { method: "POST", query: {}, body: { text: "สวัสดี", voice: "Kore" } },
    voice: { method: "POST", query: { sourceLang: "auto", targetLang: "th" }, body: WEBM },
    image: { method: "POST", query: { sourceLang: "auto", targetLang: "en", mode: "ocr" }, body: JPEG },
  }[kind];
  return { ...base, headers: {}, ...extra };
}

async function call(kind, req) {
  const res = mockResponse();
  await handlers[kind](req, res);
  return res;
}

function assertError(res, status, code) {
  assert.equal(res.statusCode, status, `expected HTTP ${status}, got ${res.statusCode}: ${JSON.stringify(res.jsonBody)}`);
  assert.equal(res.jsonBody.ok, false);
  assert.equal(res.jsonBody.error.code, code);
  assert.equal(typeof res.jsonBody.error.message, "string");
  assert.ok(res.jsonBody.requestId, "every error response carries a requestId");
  assert.equal(res.getHeader("x-request-id"), res.jsonBody.requestId, "x-request-id header echoes the requestId");
}

function providerMock(t, { status = 503, body = { error: { message: "upstream unavailable" } } } = {}) {
  const urls = [];
  t.mock.method(global, "fetch", async (url) => {
    urls.push(String(url));
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  });
  return urls;
}

test.beforeEach(() => setLimiterForTests(new MemoryLimiter()));
test.after(() => setLimiterForTests(null));

for (const kind of Object.keys(handlers)) {
  test(`${kind}: a missing access cookie is rejected with 401 UNAUTHENTICATED and no provider call`, async (t) => {
    const urls = providerMock(t);
    assertError(await call(kind, request(kind)), 401, "UNAUTHENTICATED");
    assertError(await call(kind, request(kind, { headers: undefined })), 401, "UNAUTHENTICATED");
    assert.equal(urls.length, 0);
  });

  test(`${kind}: tampered and expired cookies are rejected`, async (t) => {
    const urls = providerMock(t);
    const good = signAccessCookie(process.env.ACCESS_COOKIE_SECRET, 3600);
    const tampered = good.slice(0, -1) + (good.endsWith("A") ? "B" : "A");
    assertError(await call(kind, withAccess(request(kind), { cookie: tampered })), 401, "UNAUTHENTICATED");
    const forgedExpiry = `${Number(good.split(".")[0]) + 999999}.${good.split(".")[1]}`;
    assertError(await call(kind, withAccess(request(kind), { cookie: forgedExpiry })), 401, "UNAUTHENTICATED");
    assertError(await call(kind, withAccess(request(kind), { ttlSec: -10 })), 401, "UNAUTHENTICATED");
    const otherSecret = signAccessCookie("a-different-secret-that-is-long-enough-xx", 3600);
    assertError(await call(kind, withAccess(request(kind), { cookie: otherSecret })), 401, "UNAUTHENTICATED");
    assert.equal(urls.length, 0);
  });

  test(`${kind}: a valid cookie reaches the provider, the key is never in a URL, and provider errors are generic`, async (t) => {
    const urls = providerMock(t);
    const res = await call(kind, withAccess(request(kind)));
    assert.ok(urls.length >= 1, "a valid cookie must reach the provider mock");
    for (const url of urls) assert.ok(!/[?&]key=/.test(url), `API key leaked into URL: ${url}`);
    assertError(res, 503, "PROVIDER_BUSY");
    assert.ok(!JSON.stringify(res.jsonBody).includes("upstream unavailable"), "provider text must not reach the client");
  });
}

test("a missing ACCESS_COOKIE_SECRET fails closed", async (t) => {
  const urls = providerMock(t);
  const req = withAccess(request("text"));
  const saved = process.env.ACCESS_COOKIE_SECRET;
  delete process.env.ACCESS_COOKIE_SECRET;
  try {
    assertError(await call("text", req), 401, "UNAUTHENTICATED");
  } finally {
    process.env.ACCESS_COOKIE_SECRET = saved;
  }
  assert.equal(urls.length, 0);
});

test("non-POST methods get 405 INVALID_INPUT", async (t) => {
  providerMock(t);
  assertError(await call("text", withAccess({ ...request("text"), method: "GET" })), 405, "INVALID_INPUT");
});

test("the kill switch pauses every AI endpoint with zero provider calls", async (t) => {
  const urls = providerMock(t);
  process.env.AI_ENABLED = "false";
  try {
    for (const kind of Object.keys(handlers)) {
      assertError(await call(kind, withAccess(request(kind))), 503, "SERVICE_PAUSED");
    }
  } finally {
    delete process.env.AI_ENABLED;
  }
  assert.equal(urls.length, 0);
});

test("the 31st request in a minute from one IP is rate limited with Retry-After", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 9, 1, 12, 0, 0) });
  setLimiterForTests(new MemoryLimiter(() => Date.now()));
  providerMock(t);
  for (let i = 1; i <= 30; i++) {
    const res = await call("text", withAccess(request("text"), { ip: "198.51.100.1" }));
    assert.notEqual(res.statusCode, 429, `request ${i} must not be limited`);
  }
  const limited = await call("text", withAccess(request("text"), { ip: "198.51.100.1" }));
  assertError(limited, 429, "RATE_LIMITED");
  assert.ok(Number(limited.getHeader("retry-after")) > 0, "Retry-After header is set");
  const otherIp = await call("text", withAccess(request("text"), { ip: "198.51.100.2" }));
  assert.notEqual(otherIp.statusCode, 429, "limits are per IP");
});

test("the 301st request in a UTC day from one IP is rate limited", async (t) => {
  let now = Date.UTC(2026, 9, 1, 12, 0, 0);
  t.mock.timers.enable({ apis: ["Date"], now });
  setLimiterForTests(new MemoryLimiter(() => Date.now()));
  providerMock(t);
  for (let i = 1; i <= 301; i++) {
    if (i > 1 && (i - 1) % 30 === 0) { now += 61_000; t.mock.timers.setTime(now); }
    const res = await call("text", withAccess(request("text"), { ip: "198.51.100.3" }));
    if (i <= 300) assert.notEqual(res.statusCode, 429, `request ${i} must not be limited`);
    else assertError(res, 429, "RATE_LIMITED");
  }
});

test("limiter keys: per-minute, per-UTC-day and global-cap keys expire at the right time", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 9, 1, 12, 0, 0) });
  const inner = new MemoryLimiter(() => Date.now());
  const calls = [];
  setLimiterForTests({ hit: async (key, limit, windowSec) => { calls.push({ key, limit, windowSec }); return inner.hit(key, limit, windowSec); } });
  providerMock(t);
  await call("text", withAccess(request("text"), { ip: "198.51.100.9" }));
  const find = (key) => calls.find((c) => c.key === key);
  assert.deepEqual(find("ip:198.51.100.9:m"), { key: "ip:198.51.100.9:m", limit: 30, windowSec: 60 });
  assert.deepEqual(find("ip:198.51.100.9:2026-10-01"), { key: "ip:198.51.100.9:2026-10-01", limit: 300, windowSec: 43200 });
  assert.deepEqual(find("cap:2026-10-01"), { key: "cap:2026-10-01", limit: 2000, windowSec: 43200 });
});

test("the global daily cap pauses the service with 503 SERVICE_PAUSED", async (t) => {
  providerMock(t);
  process.env.DAILY_AI_CALL_CAP = "3";
  try {
    for (let i = 1; i <= 3; i++) {
      const res = await call("text", withAccess(request("text"), { ip: `192.0.2.${i}` }));
      assert.ok(!(res.statusCode === 503 && res.jsonBody?.error?.code === "SERVICE_PAUSED"), `request ${i} is under the cap`);
    }
    assertError(await call("text", withAccess(request("text"), { ip: "192.0.2.4" })), 503, "SERVICE_PAUSED");
  } finally {
    delete process.env.DAILY_AI_CALL_CAP;
  }
});

test("production without Upstash config fails closed: every guarded call is denied, zero provider calls", async (t) => {
  const urls = providerMock(t);
  setLimiterForTests(null);
  process.env.VERCEL_ENV = "production";
  try {
    for (const kind of Object.keys(handlers)) {
      const res = await call(kind, withAccess(request(kind)));
      assert.ok([429, 503].includes(res.statusCode), `${kind} must be denied, got ${res.statusCode}`);
      assert.ok(["RATE_LIMITED", "SERVICE_PAUSED"].includes(res.jsonBody.error.code));
    }
  } finally {
    delete process.env.VERCEL_ENV;
  }
  assert.equal(urls.length, 0);
});

test("UpstashLimiter uses the REST pipeline with a bearer token and INCR + EXPIRE NX", async () => {
  const seen = [];
  let count = 0;
  const fakeFetch = async (url, options) => {
    seen.push({ url: String(url), options });
    count++;
    return new Response(JSON.stringify([{ result: count }, { result: 1 }]), { status: 200 });
  };
  const limiter = new UpstashLimiter({ url: "https://example-123.upstash.io", token: "tkn-fixture", fetch: fakeFetch });
  const first = await limiter.hit("ip:1.2.3.4:m", 2, 60);
  assert.equal(first.allowed, true);
  assert.equal(seen[0].url, "https://example-123.upstash.io/pipeline");
  assert.equal((seen[0].options.method || "GET").toUpperCase(), "POST");
  assert.equal(new Headers(seen[0].options.headers).get("authorization"), "Bearer tkn-fixture");
  const body = JSON.parse(seen[0].options.body);
  assert.deepEqual(body[0], ["INCR", "ip:1.2.3.4:m"]);
  assert.equal(body[1][0], "EXPIRE");
  assert.equal(body[1][1], "ip:1.2.3.4:m");
  assert.equal(String(body[1][2]), "60");
  assert.equal(body[1][3], "NX");
  await limiter.hit("ip:1.2.3.4:m", 2, 60);
  const third = await limiter.hit("ip:1.2.3.4:m", 2, 60);
  assert.equal(third.allowed, false);
  assert.ok(third.retryAfterSec > 0);
});

function unlockReq(code, { ip = "203.0.113.50", proto } = {}) {
  const headers = { "x-forwarded-for": ip };
  if (proto) headers["x-forwarded-proto"] = proto;
  return { method: "POST", query: {}, headers, body: { code } };
}
function setCookieOf(res) {
  const raw = res.getHeader("set-cookie");
  return Array.isArray(raw) ? raw.join("\n") : String(raw || "");
}

test("unlock: the right code sets an HttpOnly, SameSite=Lax cookie that the guard accepts", async (t) => {
  const res = mockResponse();
  await unlock(unlockReq("open-sesame", { proto: "https" }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.jsonBody.ok, true);
  const cookie = setCookieOf(res);
  assert.match(cookie, /tl_access=[^;]+/);
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Lax/i);
  assert.match(cookie, /Secure/i);
  assert.match(cookie, /Path=\//);
  const value = cookie.match(/tl_access=([^;\s]+)/)[1];
  const urls = providerMock(t);
  await call("text", withAccess(request("text"), { cookie: value }));
  assert.ok(urls.length >= 1, "the cookie issued by /api/unlock opens the gate");
});

test("unlock: plain http without VERCEL gets no Secure flag", async () => {
  const res = mockResponse();
  await unlock(unlockReq("open-sesame"), res);
  assert.equal(res.statusCode, 200);
  assert.doesNotMatch(setCookieOf(res), /Secure/i);
});

test("unlock: a wrong code is 401 and the 6th attempt in a minute is 429", async () => {
  for (let i = 1; i <= 5; i++) {
    const res = mockResponse();
    await unlock(unlockReq("wrong-code", { ip: "203.0.113.60" }), res);
    assertError(res, 401, "UNAUTHENTICATED");
    assert.equal(res.getHeader("set-cookie"), undefined);
  }
  const sixth = mockResponse();
  await unlock(unlockReq("open-sesame", { ip: "203.0.113.60" }), sixth);
  assertError(sixth, 429, "RATE_LIMITED");
});

test("health reports which services are configured as booleans only", async () => {
  const res = mockResponse();
  await health({ method: "GET", query: {}, headers: {} }, res);
  const body = res.jsonBody;
  for (const key of ["google", "openai", "groq", "upstash", "gate"]) {
    assert.equal(typeof body.configured[key], "boolean", `configured.${key} is a boolean`);
  }
  assert.equal(body.configured.upstash, false);
  assert.equal(body.configured.gate, true);
  assert.ok(!JSON.stringify(body).includes("fixture-only"));
  assert.ok(!JSON.stringify(body).includes(process.env.ACCESS_COOKIE_SECRET));
});

test("server.cjs survives a malformed URL, sends no CORS wildcard and routes /api/unlock", async () => {
  const port = 20000 + (process.pid % 20000);
  const env = { ...process.env, PORT: String(port) };
  delete env.ACCESS_CODE_SHA256;
  const child = spawn(process.execPath, [path.join(__dirname, "..", "server.cjs")], { cwd: path.join(__dirname, ".."), env, stdio: ["ignore", "pipe", "pipe"] });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("server.cjs did not start within 10 s")), 10_000);
      child.stdout.on("data", (d) => { if (String(d).includes("Translator local server")) { clearTimeout(timer); resolve(); } });
      child.on("exit", (code) => { clearTimeout(timer); reject(new Error(`server.cjs exited early (${code})`)); });
    });
    const base = `http://127.0.0.1:${port}`;
    const bad = await fetch(`${base}/%E0%A4%A`);
    assert.equal(bad.status, 400);
    const langs = await fetch(`${base}/api/translate/languages`);
    assert.equal(langs.status, 200, "the process is still running after the malformed URL");
    assert.equal(langs.headers.get("access-control-allow-origin"), null);
    const unlocked = await fetch(`${base}/api/unlock`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: "definitely-wrong" }) });
    assert.equal(unlocked.status, 401, "/api/unlock is routed (not 404)");
    assert.equal((await unlocked.json()).error.code, "UNAUTHENTICATED");
  } finally {
    child.kill();
  }
});
