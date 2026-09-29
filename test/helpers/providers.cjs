// Provider-boundary fixtures for T03 tests: route mocked fetch calls by host and build provider-shaped responses.
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const openai = {
  ok: (obj) => json({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(obj) }] }] }),
  text: (text) => json({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text }] }] }),
  refusal: () => json({ status: "completed", output: [{ type: "message", content: [{ type: "refusal", refusal: "I can't help with that." }] }] }),
  incomplete: () => json({ status: "incomplete", incomplete_details: { reason: "max_output_tokens" }, output: [{ type: "message", content: [{ type: "output_text", text: "{\"translatedText\": \"hol" }] }] }),
};

const gemini = {
  ok: (obj) => json({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] }, finishReason: "STOP" }] }),
  text: (text, finishReason = "STOP") => json({ candidates: [{ content: { parts: [{ text }] }, finishReason }] }),
  blocked: () => json({ promptFeedback: { blockReason: "SAFETY" } }),
  audio: (mimeType, data) => json({ candidates: [{ content: { parts: [{ inlineData: { mimeType, data } }] }, finishReason: "STOP" }] }),
};

function kindOf(url) {
  const u = String(url);
  if (u.startsWith("https://api.openai.com/")) return "openai";
  if (u.startsWith("https://api.groq.com/")) return "groq";
  if (u.includes(":streamGenerateContent")) return "gemini-stream";
  if (u.startsWith("https://generativelanguage.googleapis.com/")) return "gemini";
  return "unknown";
}

// routes: { openai: fn|fn[], gemini: ..., groq: ..., "gemini-stream": ... } — an array is consumed one response per call.
function mockProviders(t, routes) {
  const calls = [];
  const queues = Object.fromEntries(Object.entries(routes).map(([k, v]) => [k, Array.isArray(v) ? [...v] : v]));
  t.mock.method(global, "fetch", async (url, options = {}) => {
    const kind = kindOf(url);
    calls.push({ kind, url: String(url), options });
    const route = queues[kind];
    if (!route) throw new Error(`Unexpected provider call: ${url}`);
    const next = Array.isArray(route) ? route.shift() : route;
    if (!next) throw new Error(`No more mocked responses for ${kind}`);
    return next(String(url), options);
  });
  return calls;
}

function headerOf(options, name) {
  return new Headers(options.headers || {}).get(name);
}

function jsonBody(call) {
  return JSON.parse(typeof call.options.body === "string" ? call.options.body : Buffer.from(call.options.body).toString("utf8"));
}

// Multipart fields from either a FormData body or a hand-built multipart Buffer/string.
async function multipartFields(call) {
  const body = call.options.body;
  if (typeof FormData !== "undefined" && body instanceof FormData) {
    const fields = {};
    for (const [name, value] of body.entries()) fields[name] = typeof value === "string" ? value : { filename: value.name, type: value.type };
    return fields;
  }
  const text = Buffer.isBuffer(body) || body instanceof Uint8Array ? Buffer.from(body).toString("latin1") : String(body);
  const fields = {};
  for (const part of text.split(/--[^\r\n]+\r\n/)) {
    const name = /name="([^"]+)"/.exec(part)?.[1];
    if (!name) continue;
    const filename = /filename="([^"]+)"/.exec(part)?.[1];
    if (filename) fields[name] = { filename, type: /Content-Type:\s*([^\r\n]+)/i.exec(part)?.[1] };
    else fields[name] = part.split(/\r\n\r\n/)[1]?.replace(/\r\n$/, "").replace(/\r\n--.*$/s, "");
  }
  return fields;
}

module.exports = { openai, gemini, mockProviders, headerOf, jsonBody, multipartFields };
