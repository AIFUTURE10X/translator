// T03 acceptance: structured, validated model output on both translation providers; retries; no raw model text.
const test = require("node:test");
const assert = require("node:assert/strict");

process.env.GOOGLE_AI_API_KEY = "fixture-only";
process.env.OPENAI_API_KEY = "fixture-only";
process.env.GROQ_API_KEY = "fixture-only";
process.env.ACCESS_COOKIE_SECRET = "test-cookie-secret-0123456789abcdef0123456789";
process.env.RETRY_BASE_MS = "0";
delete process.env.TRANSLATE_PROVIDER;
delete process.env.TRANSLATE_MODEL;

const { withAccess, mockResponse } = require("./helpers/access.cjs");
const { openai, gemini, mockProviders } = require("./helpers/providers.cjs");
const { MemoryLimiter, setLimiterForTests } = require("../dist/lib/limiter.js");
const text = require("../dist/api/translate/text.js").default;
const tts = require("../dist/api/translate/tts.js").default;

test.beforeEach(() => { setLimiterForTests(new MemoryLimiter()); delete process.env.TRANSLATE_PROVIDER; });
test.after(() => setLimiterForTests(null));

async function translate(body) {
  const res = mockResponse();
  await text(withAccess({ method: "POST", query: {}, body: { sourceLang: "en", targetLang: "es", ...body } }), res);
  return res;
}

function assertCode(res, status, code) {
  assert.equal(res.statusCode, status, JSON.stringify(res.jsonBody));
  assert.equal(res.jsonBody.ok, false);
  assert.equal(res.jsonBody.error.code, code);
}

const PROSE = "Sure! Here is your translation: hola amigo, have a great day";

const PROVIDERS = {
  openai: { env: undefined, key: "openai", r: {
    valid: () => openai.ok({ translatedText: "hola" }),
    fenced: () => openai.text("```json\n{\"translatedText\": \"hola\"}\n```"),
    empty: () => openai.text(""),
    blocked: () => openai.refusal(),
    truncated: () => openai.incomplete(),
    wrongType: () => openai.ok({ translatedText: {} }),
    prose: () => openai.text(PROSE),
  } },
  gemini: { env: "gemini", key: "gemini", r: {
    valid: () => gemini.ok({ translatedText: "hola" }),
    fenced: () => gemini.text("```json\n{\"translatedText\": \"hola\"}\n```"),
    empty: () => gemini.text(""),
    blocked: () => gemini.blocked(),
    truncated: () => gemini.text("{\"translatedText\": \"hol", "MAX_TOKENS"),
    wrongType: () => gemini.ok({ translatedText: {} }),
    prose: () => gemini.text(PROSE),
  } },
};

for (const [name, p] of Object.entries(PROVIDERS)) {
  const use = () => { if (p.env) process.env.TRANSLATE_PROVIDER = p.env; };

  test(`${name}: valid JSON → translation`, async (t) => {
    use(); mockProviders(t, { [p.key]: p.r.valid });
    const res = await translate({ text: "hello" });
    assert.equal(res.jsonBody.ok, true, JSON.stringify(res.jsonBody));
    assert.equal(res.jsonBody.data.translatedText, "hola");
  });

  test(`${name}: fenced JSON is parsed`, async (t) => {
    use(); mockProviders(t, { [p.key]: p.r.fenced });
    const res = await translate({ text: "hello" });
    assert.equal(res.jsonBody.ok, true, JSON.stringify(res.jsonBody));
    assert.equal(res.jsonBody.data.translatedText, "hola");
  });

  test(`${name}: empty output → PROVIDER_BUSY`, async (t) => {
    use(); mockProviders(t, { [p.key]: p.r.empty });
    assertCode(await translate({ text: "hello" }), 503, "PROVIDER_BUSY");
  });

  test(`${name}: blocked or refused → CONTENT_BLOCKED`, async (t) => {
    use(); mockProviders(t, { [p.key]: p.r.blocked });
    assertCode(await translate({ text: "hello" }), 422, "CONTENT_BLOCKED");
  });

  test(`${name}: truncated output (MAX_TOKENS / incomplete) → PROVIDER_BUSY`, async (t) => {
    use(); mockProviders(t, { [p.key]: p.r.truncated });
    assertCode(await translate({ text: "hello" }), 503, "PROVIDER_BUSY");
  });

  test(`${name}: translatedText of the wrong type → PROVIDER_BUSY`, async (t) => {
    use(); mockProviders(t, { [p.key]: p.r.wrongType });
    assertCode(await translate({ text: "hello" }), 503, "PROVIDER_BUSY");
  });

  test(`${name}: plain prose is never returned`, async (t) => {
    use(); mockProviders(t, { [p.key]: p.r.prose });
    const res = await translate({ text: "hello" });
    assertCode(res, 503, "PROVIDER_BUSY");
    assert.ok(!JSON.stringify(res.jsonBody).includes("hola amigo"), "raw model text leaked to the client");
  });
}

test("target th with a Latin-only translation: exactly 2 provider calls, then PROVIDER_BUSY", async (t) => {
  const calls = mockProviders(t, { openai: () => openai.ok({ translatedText: "sawatdee khrap", phonetic: "sa-wat-dee khrap" }) });
  assertCode(await translate({ text: "hello", targetLang: "th" }), 503, "PROVIDER_BUSY");
  assert.equal(calls.filter((c) => c.kind === "openai").length, 2);
});

test("target th: a Thai translation on the retry succeeds", async (t) => {
  mockProviders(t, { openai: [
    () => openai.ok({ translatedText: "sawatdee", phonetic: "sa-wat-dee" }),
    () => openai.ok({ translatedText: "สวัสดี", phonetic: "sà-wàt-dii" }),
  ] });
  const res = await translate({ text: "hello", targetLang: "th" });
  assert.equal(res.jsonBody.ok, true, JSON.stringify(res.jsonBody));
  assert.equal(res.jsonBody.data.translatedText, "สวัสดี");
});

test("detectedLang is validated against the language registry", async (t) => {
  mockProviders(t, { openai: [
    () => openai.ok({ translatedText: "hola", detectedLang: "klingon" }),
    () => openai.ok({ translatedText: "hola", detectedLang: "en" }),
  ] });
  const unknown = await translate({ text: "hello", sourceLang: "auto" });
  assert.equal(unknown.jsonBody.ok, true, JSON.stringify(unknown.jsonBody));
  assert.equal(unknown.jsonBody.data.detectedLang, undefined);
  const known = await translate({ text: "hello", sourceLang: "auto" });
  assert.equal(known.jsonBody.data.detectedLang, "en");
});

for (const status of [503, 429]) {
  test(`translate: provider ${status} then 200 → success after exactly 2 calls`, async (t) => {
    const calls = mockProviders(t, { openai: [
      () => new Response(JSON.stringify({ error: { message: "busy" } }), { status }),
      () => openai.ok({ translatedText: "hola" }),
    ] });
    const res = await translate({ text: "hello" });
    assert.equal(res.jsonBody.ok, true, JSON.stringify(res.jsonBody));
    assert.equal(calls.length, 2);
  });
}

test("translate: provider 400 is not retried", async (t) => {
  const calls = mockProviders(t, { openai: () => new Response(JSON.stringify({ error: { message: "bad" } }), { status: 400 }) });
  assertCode(await translate({ text: "hello" }), 503, "PROVIDER_BUSY");
  assert.equal(calls.length, 1);
});

test("gemini translate: 503 then 200 → success after exactly 2 calls", async (t) => {
  process.env.TRANSLATE_PROVIDER = "gemini";
  const calls = mockProviders(t, { gemini: [
    () => new Response(JSON.stringify({ error: { message: "busy" } }), { status: 503 }),
    () => gemini.ok({ translatedText: "hola" }),
  ] });
  const res = await translate({ text: "hello" });
  assert.equal(res.jsonBody.ok, true, JSON.stringify(res.jsonBody));
  assert.equal(calls.length, 2);
});

test("unary TTS 503 → exactly one call, no retry", async (t) => {
  const calls = mockProviders(t, { gemini: () => new Response(JSON.stringify({ error: { message: "busy" } }), { status: 503 }) });
  const res = mockResponse();
  await tts(withAccess({ method: "POST", query: {}, body: { text: "สวัสดี", voice: "Kore" } }), res);
  assertCode(res, 503, "PROVIDER_BUSY");
  assert.equal(calls.length, 1);
});
