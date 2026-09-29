// T03 acceptance: verified request shapes for every provider call, provider flag, vision, TTS, STT and the smoke script.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

process.env.GOOGLE_AI_API_KEY = "fixture-only";
process.env.OPENAI_API_KEY = "fixture-only";
process.env.GROQ_API_KEY = "fixture-only";
process.env.ACCESS_COOKIE_SECRET = "test-cookie-secret-0123456789abcdef0123456789";
process.env.RETRY_BASE_MS = "0";
for (const name of ["TRANSLATE_PROVIDER", "TRANSLATE_MODEL", "TRANSLATE_VISION_MODEL", "TRANSLATE_TTS_MODEL", "TRANSLATE_TTS_STREAM_MODEL", "TRANSCRIBE_MODEL", "OPENAI_TRANSLATE_MODEL"]) delete process.env[name];

const { withAccess, mockResponse } = require("./helpers/access.cjs");
const { openai, gemini, mockProviders, headerOf, jsonBody, multipartFields } = require("./helpers/providers.cjs");
const { flush } = require("./helpers/translator-ui.cjs");
const { MemoryLimiter, setLimiterForTests } = require("../dist/lib/limiter.js");
const handlers = {
  text: require("../dist/api/translate/text.js").default,
  tts: require("../dist/api/translate/tts.js").default,
  voice: require("../dist/api/translate/voice.js").default,
  image: require("../dist/api/translate/image.js").default,
};

const ENV_TOUCHED = ["TRANSLATE_PROVIDER", "TRANSLATE_MODEL", "TRANSLATE_TTS_MODEL", "TRANSLATE_TTS_STREAM_MODEL"];
test.beforeEach(() => { setLimiterForTests(new MemoryLimiter()); for (const n of ENV_TOUCHED) delete process.env[n]; });
test.after(() => setLimiterForTests(null));

async function call(kind, req) {
  const res = mockResponse();
  await handlers[kind](withAccess({ method: "POST", query: {}, headers: {}, ...req }), res);
  return res;
}

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 3)]);
const WEBM = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(64, 1)]);
const M4A = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from("ftypM4A "), Buffer.alloc(64, 1)]);
const WAV_B64 = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WAVE"), Buffer.alloc(32)]).toString("base64");
const PCM_B64 = Buffer.from([0, 16, 0, 32]).toString("base64");

function schemaOf(genConfig) {
  return genConfig.responseJsonSchema;
}

test("the default translation provider is OpenAI (gpt-6-luna, Structured Outputs, reasoning none)", async (t) => {
  const calls = mockProviders(t, { openai: () => openai.ok({ translatedText: "hola" }) });
  const res = await call("text", { body: { text: "hello", sourceLang: "en", targetLang: "es" } });
  assert.equal(res.jsonBody.ok, true, JSON.stringify(res.jsonBody));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.openai.com/v1/responses");
  assert.equal(headerOf(calls[0].options, "authorization"), "Bearer fixture-only");
  const body = jsonBody(calls[0]);
  assert.equal(body.model, "gpt-6-luna");
  assert.deepEqual(body.reasoning, { effort: "none" });
  assert.equal(body.text.format.type, "json_schema");
  assert.equal(body.text.format.strict, true);
  assert.equal(body.input, "hello");
  assert.ok(!String(body.instructions).includes("hello"), "user text only in input, not in instructions");
});

test("TRANSLATE_PROVIDER switches providers", async (t) => {
  const calls = mockProviders(t, { openai: () => openai.ok({ translatedText: "hola" }), gemini: () => gemini.ok({ translatedText: "hola" }) });
  process.env.TRANSLATE_PROVIDER = "gemini";
  await call("text", { body: { text: "hello", sourceLang: "en", targetLang: "es" } });
  process.env.TRANSLATE_PROVIDER = "openai";
  await call("text", { body: { text: "hello", sourceLang: "en", targetLang: "es" } });
  assert.deepEqual(calls.map((c) => c.kind), ["gemini", "openai"]);
});

test("gemini translate: gemini-3.5-flash-lite, JSON schema output, minimal thinking, key in header", async (t) => {
  process.env.TRANSLATE_PROVIDER = "gemini";
  const calls = mockProviders(t, { gemini: () => gemini.ok({ translatedText: "สวัสดี", detectedLang: "en", phonetic: "sà-wàt-dii" }) });
  const res = await call("text", { body: { text: "Good morning, friend", sourceLang: "auto", targetLang: "th" } });
  assert.equal(res.jsonBody.ok, true, JSON.stringify(res.jsonBody));
  const [c] = calls;
  assert.equal(c.url, "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent");
  assert.ok(!/[?&]key=/.test(c.url));
  assert.equal(headerOf(c.options, "x-goog-api-key"), "fixture-only");
  const body = jsonBody(c);
  const g = body.generationConfig;
  assert.deepEqual(g.thinkingConfig, { thinkingLevel: "minimal" });
  assert.equal(g.responseMimeType, "application/json");
  const schema = schemaOf(g);
  assert.equal(schema.type, "object");
  for (const field of ["translatedText", "detectedLang", "phonetic"]) assert.ok(schema.required.includes(field), `schema requires ${field}`);
  assert.equal(schema.properties.translatedText.type, "string");
  assert.deepEqual(body.contents.map((x) => x.parts.map((p) => p.text).join("")), ["Good morning, friend"]);
  const system = JSON.stringify(body.systemInstruction);
  assert.ok(system.includes("Thai"), "language names come from the registry");
  assert.ok(!system.includes("Good morning, friend"), "user text never in the system instruction");
});

test("gemini translate: TRANSLATE_MODEL overrides the model and detectedLang is optional when the source is known", async (t) => {
  process.env.TRANSLATE_PROVIDER = "gemini";
  process.env.TRANSLATE_MODEL = "gemini-3.8-flash";
  const calls = mockProviders(t, { gemini: () => gemini.ok({ translatedText: "hola" }) });
  await call("text", { body: { text: "hello", sourceLang: "en", targetLang: "es" } });
  assert.match(calls[0].url, /models\/gemini-3\.8-flash:generateContent$/);
  const schema = schemaOf(jsonBody(calls[0]).generationConfig);
  assert.ok(!schema.required.includes("detectedLang"));
  assert.ok(!schema.required.includes("phonetic"));
});

test("vision: 2.5 Flash with thinking off, JSON output, and the detected MIME (not the client header)", async (t) => {
  const calls = mockProviders(t, {
    gemini: () => gemini.ok({ text: "ห้ามจอด" }),
    openai: () => openai.ok({ translatedText: "No parking", detectedLang: "th" }),
  });
  const res = await call("image", { headers: { "content-type": "application/pdf" }, query: { sourceLang: "auto", targetLang: "en", mode: "ocr" }, body: PNG });
  assert.equal(res.jsonBody.ok, true, JSON.stringify(res.jsonBody));
  assert.equal(res.jsonBody.data.originalText, "ห้ามจอด");
  const vision = calls.find((c) => c.kind === "gemini");
  assert.equal(vision.url, "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent");
  const body = jsonBody(vision);
  assert.deepEqual(body.generationConfig.thinkingConfig, { thinkingBudget: 0 });
  assert.equal(body.generationConfig.responseMimeType, "application/json");
  assert.equal(schemaOf(body.generationConfig).properties.text.type, "string");
  const image = body.contents.flatMap((x) => x.parts).find((p) => p.inlineData);
  assert.equal(image.inlineData.mimeType, "image/png");
});

test("vision: blocked output → CONTENT_BLOCKED, prose → PROVIDER_BUSY", async (t) => {
  mockProviders(t, { gemini: [() => gemini.blocked(), () => gemini.text("I see a sign that says no parking.")] });
  const blocked = await call("image", { query: { targetLang: "en" }, body: PNG });
  assert.equal(blocked.jsonBody.error.code, "CONTENT_BLOCKED");
  const prose = await call("image", { query: { targetLang: "en" }, body: PNG });
  assert.equal(prose.jsonBody.error.code, "PROVIDER_BUSY");
  assert.ok(!JSON.stringify(prose.jsonBody).includes("no parking"));
});

test("describe mode: the English description is translated with source en", async (t) => {
  const calls = mockProviders(t, {
    gemini: () => gemini.ok({ text: "A bowl of green curry with rice" }),
    openai: () => openai.ok({ translatedText: "แกงเขียวหวานกับข้าว", phonetic: "kaeng khiao waan" }),
  });
  const res = await call("image", { query: { sourceLang: "auto", targetLang: "th", mode: "describe" }, body: PNG });
  assert.equal(res.jsonBody.ok, true, JSON.stringify(res.jsonBody));
  const translation = jsonBody(calls.find((c) => c.kind === "openai"));
  assert.ok(!translation.text.format.schema.required.includes("detectedLang"), "source is en, not auto");
  assert.match(String(translation.instructions), /English/);
});

test("unary TTS: gemini-3.8-flash-tts, verbatim text, voiceConfig.voice, WAV passed through", async (t) => {
  const calls = mockProviders(t, { gemini: () => gemini.audio("audio/wav", WAV_B64) });
  const res = await call("tts", { body: { text: "ขอบคุณครับ", voice: "Puck" } });
  assert.equal(res.jsonBody.ok, true, JSON.stringify(res.jsonBody));
  assert.equal(res.jsonBody.data.audioBase64, WAV_B64);
  assert.equal(calls[0].url, "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent");
  const body = jsonBody(calls[0]);
  assert.deepEqual(body.generationConfig.responseModalities, ["AUDIO"]);
  assert.deepEqual(body.generationConfig.speechConfig.voiceConfig, { voice: "Puck" });
  assert.equal(body.contents[0].parts[0].text, "ขอบคุณครับ", "3.8 TTS reads text verbatim: no instruction prefix");
});

test("unary TTS: raw L16 PCM is wrapped in a WAV header", async (t) => {
  mockProviders(t, { gemini: () => gemini.audio("audio/L16;codec=pcm;rate=24000", PCM_B64) });
  const res = await call("tts", { body: { text: "ขอบคุณ" } });
  const wav = Buffer.from(res.jsonBody.data.audioBase64, "base64");
  assert.equal(wav.toString("ascii", 0, 4), "RIFF");
  assert.equal(wav.toString("ascii", 8, 12), "WAVE");
});

function sse(obj) { return new TextEncoder().encode(`data: ${JSON.stringify(obj)}\r\n\r\n`); }
function streamResponse() {
  return new Response(new ReadableStream({ start(c) {
    c.enqueue(sse({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "audio/L16;codec=pcm;rate=24000", data: PCM_B64 } }] } }] }));
    c.enqueue(sse({ candidates: [{ finishReason: "STOP" }] }));
    c.close();
  } }));
}

test("streaming and unary TTS use the same model and voice field; TRANSLATE_TTS_STREAM_MODEL overrides only the stream", async (t) => {
  const calls = mockProviders(t, { "gemini-stream": () => streamResponse(), gemini: () => gemini.audio("audio/wav", WAV_B64) });
  await call("tts", { body: { text: "สวัสดี", voice: "Kore", stream: true } });
  await flush();
  const stream1 = calls.find((c) => c.kind === "gemini-stream");
  assert.equal(stream1.url, "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:streamGenerateContent?alt=sse");
  assert.deepEqual(jsonBody(stream1).generationConfig.speechConfig.voiceConfig, { voice: "Kore" });
  assert.equal(headerOf(stream1.options, "x-goog-api-key"), "fixture-only");

  process.env.TRANSLATE_TTS_MODEL = "gemini-3.8-flash-tts-custom";
  await call("tts", { body: { text: "สวัสดี", stream: true } });
  await call("tts", { body: { text: "สวัสดี" } });
  process.env.TRANSLATE_TTS_STREAM_MODEL = "gemini-3.8-flash-tts-stream-only";
  await call("tts", { body: { text: "สวัสดี", stream: true } });
  await call("tts", { body: { text: "สวัสดี" } });
  const urls = calls.slice(1).map((c) => c.url.replace("https://generativelanguage.googleapis.com/v1beta/models/", ""));
  assert.deepEqual(urls, [
    "gemini-3.8-flash-tts-custom:streamGenerateContent?alt=sse",
    "gemini-3.8-flash-tts-custom:generateContent",
    "gemini-3.8-flash-tts-stream-only:streamGenerateContent?alt=sse",
    "gemini-3.8-flash-tts-custom:generateContent",
  ]);
});

test("STT: whisper-large-v3-turbo, language hint only for a known source, detected file type", async (t) => {
  const calls = mockProviders(t, {
    groq: () => new Response(JSON.stringify({ text: "สวัสดีครับ" }), { status: 200, headers: { "content-type": "application/json" } }),
    openai: () => openai.ok({ translatedText: "Hello" }),
  });
  await call("voice", { query: { sourceLang: "th", targetLang: "en" }, body: M4A });
  await call("voice", { query: { sourceLang: "auto", targetLang: "en" }, body: WEBM });
  await call("voice", { query: { sourceLang: "fil", targetLang: "en" }, body: WEBM });
  const groq = calls.filter((c) => c.kind === "groq");
  assert.equal(groq.length, 3);
  assert.equal(groq[0].url, "https://api.groq.com/openai/v1/audio/transcriptions");
  const [thai, auto, filipino] = await Promise.all(groq.map(multipartFields));
  assert.equal(thai.model, "whisper-large-v3-turbo");
  assert.equal(thai.language, "th");
  assert.equal(thai.file.filename, "audio.m4a");
  assert.equal(auto.language, undefined, "no language hint for auto");
  assert.equal(auto.file.filename, "audio.webm");
  assert.equal(filipino.language, "tl", "Whisper uses tl for Filipino");
});

test("voice endpoint with the default query performs no TTS call", async (t) => {
  const calls = mockProviders(t, {
    groq: () => new Response(JSON.stringify({ text: "hello" }), { status: 200, headers: { "content-type": "application/json" } }),
    openai: () => openai.ok({ translatedText: "สวัสดี", phonetic: "sà-wàt-dii" }),
  });
  const res = await call("voice", { query: { sourceLang: "en", targetLang: "th" }, body: WEBM });
  assert.equal(res.jsonBody.ok, true, JSON.stringify(res.jsonBody));
  assert.equal(res.jsonBody.data.audioBase64, undefined);
  assert.deepEqual(calls.map((c) => c.kind), ["groq", "openai"]);
});

test("STT provider errors are generic", async (t) => {
  mockProviders(t, { groq: () => new Response("invalid_api_key: gsk_fixture", { status: 401 }) });
  const res = await call("voice", { query: { targetLang: "en" }, body: WEBM });
  assert.equal(res.jsonBody.error.code, "PROVIDER_BUSY");
  assert.ok(!JSON.stringify(res.jsonBody).includes("gsk_"));
});

test("npm run smoke without SMOKE_BASE_URL exits non-zero with a clear message", () => {
  const env = { ...process.env };
  delete env.SMOKE_BASE_URL;
  const result = spawnSync(process.execPath, [path.join(__dirname, "..", "scripts", "smoke-live.cjs")], { env, encoding: "utf8", timeout: 20_000 });
  assert.notEqual(result.status, 0);
  assert.match(result.stdout + result.stderr, /SMOKE_BASE_URL/);
  const pkg = require("../package.json");
  assert.equal(pkg.scripts.smoke, "node scripts/smoke-live.cjs");
});
