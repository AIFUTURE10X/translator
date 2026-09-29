// T04 acceptance: client hardening — friendly errors, unlock, text-first voice/photo, downscaling, microphone,
// safe storage without audio, deck export, AbortSignal fallback, change banner. Written before the implementation.
// Contract pinned for this task (see the run brief's orchestrator notes):
//   new element ids: unlockPanel, unlockCode, unlockBtn, unlockMsg, retryBtn, toast, exportDeckBtn,
//                    changeBanner, changeBannerExportBtn, changeBannerDismissBtn
//   visibility is toggled with the `hidden` property (initial state from the `hidden` attribute in index.html)
//   errors render as text in #outputText; messages are the fixed strings in MESSAGES below.
const nodeTest = require("node:test");
// Unimplemented behaviour must fail fast rather than hang: every test gets a timeout.
const test = (name, fn) => nodeTest(name, { timeout: 30_000 }, fn);
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createUI, flush, settle, isShown } = require("./helpers/translator-ui.cjs");
const { createAudioContext } = require("./helpers/audio-context.cjs");
const Learning = require("../public/learning.js");

const MESSAGES = {
  UNAUTHENTICATED: "Please enter the access code to continue.",
  RATE_LIMITED: "Too many requests. Please wait a moment and try again.",
  INPUT_TOO_LARGE: "That's too large. Please use a shorter text or a smaller photo.",
  UNSUPPORTED_MEDIA: "That file type isn't supported.",
  UNSUPPORTED_LANGUAGE: "Please choose a supported language.",
  INVALID_INPUT: "Please check your input and try again.",
  CONTENT_BLOCKED: "This content can't be translated. Please try something else.",
  PROVIDER_BUSY: "The translation service is busy. Please try again.",
  SERVICE_PAUSED: "Translation is paused for now. Please try again later.",
  INTERNAL: "Something went wrong. Please try again.",
};
const html = fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");

const jsonResponse = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });
const ok = (data) => jsonResponse({ ok: true, data });
const fail = (code, status, message = "server-side text that must not be shown") => jsonResponse({ ok: false, error: { code, message }, requestId: "req-1" }, status);
const LANGS = ok({ languages: [{ code: "auto", name: "Auto-detect" }, { code: "en", name: "English" }, { code: "th", name: "Thai" }] });

// routes: { "/api/translate/text": (url, opts, n) => Response, ... } matched by path; every call is logged.
function router(routes) {
  const calls = [];
  const fetch = async (url, opts = {}) => {
    const u = new URL(String(url), "http://translator.test");
    calls.push({ url: String(url), path: u.pathname, query: Object.fromEntries(u.searchParams), opts });
    if (u.pathname === "/api/translate/languages" && !routes[u.pathname]) return LANGS.clone();
    const route = routes[u.pathname];
    if (!route) throw new Error(`Unexpected request ${url}`);
    return route(String(url), opts, calls.filter((c) => c.path === u.pathname).length);
  };
  return { fetch, calls, count: (p) => calls.filter((c) => c.path === p).length };
}

async function bodyBytes(body) {
  return Buffer.from(await new Response(body).arrayBuffer());
}

function headerValue(opts, name) {
  return new Headers(opts.headers || {}).get(name);
}

async function translate(ui, text = "thank you") {
  ui.get("sourceText").value = text;
  await ui.get("translateBtn").dispatch("click");
  await settle();
}

function streamedSpeech() {
  const line = (d) => new TextEncoder().encode(JSON.stringify(d) + "\n");
  return new Response(new ReadableStream({ start(c) {
    c.enqueue(line({ audioBase64: Buffer.alloc(4800).toString("base64"), sampleRate: 24000 }));
    c.enqueue(line({ done: true }));
    c.close();
  } }), { headers: { "content-type": "application/x-ndjson" } });
}

// ---------- friendly errors ----------

test("a 502 with an HTML body shows the PROVIDER_BUSY message, never a parse error", async () => {
  const r = router({ "/api/translate/text": () => new Response("<html><body>Bad gateway</body></html>", { status: 502, headers: { "content-type": "text/html" } }) });
  const ui = createUI({ fetch: r.fetch });
  await settle();
  await translate(ui);
  const out = ui.get("outputText").textContent;
  assert.ok(out.includes(MESSAGES.PROVIDER_BUSY), out);
  assert.ok(!/Unexpected token|JSON|<html/i.test(out), out);
  assert.equal(ui.get("loading").classList.contains("active"), false);
});

test("a server error code shows the client's own message, not the server text", async () => {
  const r = router({ "/api/translate/text": () => fail("RATE_LIMITED", 429, "SERVER SAYS SLOW DOWN") });
  const ui = createUI({ fetch: r.fetch });
  await settle();
  await translate(ui);
  const out = ui.get("outputText").textContent;
  assert.ok(out.includes(MESSAGES.RATE_LIMITED), out);
  assert.ok(!out.includes("SERVER SAYS"), out);
});

test("unknown non-JSON statuses map by status: 413 → INPUT_TOO_LARGE, 404 → INTERNAL", async () => {
  const statuses = [413, 404];
  const r = router({ "/api/translate/text": (_u, _o, n) => new Response("nope", { status: statuses[n - 1] }) });
  const ui = createUI({ fetch: r.fetch });
  await settle();
  await translate(ui);
  assert.ok(ui.get("outputText").textContent.includes(MESSAGES.INPUT_TOO_LARGE));
  await translate(ui);
  assert.ok(ui.get("outputText").textContent.includes(MESSAGES.INTERNAL));
});

test("errors render inline with a Retry button that resends the request", async () => {
  const r = router({ "/api/translate/text": (_u, _o, n) => n === 1 ? fail("PROVIDER_BUSY", 503) : ok({ translatedText: "ขอบคุณ", originalText: "thank you" }) });
  const ui = createUI({ fetch: r.fetch });
  await settle();
  await translate(ui);
  assert.ok(isShown(ui.get("retryBtn")), "Retry is visible after an error");
  await ui.get("retryBtn").dispatch("click");
  await settle();
  assert.equal(r.count("/api/translate/text"), 2);
  assert.equal(ui.get("outputText").textContent, "ขอบคุณ");
  assert.ok(!isShown(ui.get("retryBtn")), "Retry hides after success");
});

// ---------- unlock ----------

test("UNAUTHENTICATED shows the unlock panel; a good code retries the original request exactly once", async () => {
  const r = router({
    "/api/translate/text": (_u, _o, n) => n === 1 ? fail("UNAUTHENTICATED", 401) : ok({ translatedText: "ขอบคุณ", originalText: "thank you" }),
    "/api/unlock": () => jsonResponse({ ok: true }),
  });
  const ui = createUI({ fetch: r.fetch });
  await settle();
  assert.ok(!isShown(ui.get("unlockPanel")), "the unlock panel starts hidden");
  await translate(ui);
  assert.ok(isShown(ui.get("unlockPanel")));
  ui.get("unlockCode").value = "open-sesame";
  await ui.get("unlockBtn").dispatch("click");
  await settle();
  const unlock = r.calls.find((c) => c.path === "/api/unlock");
  assert.equal((unlock.opts.method || "GET").toUpperCase(), "POST");
  assert.deepEqual(JSON.parse(unlock.opts.body), { code: "open-sesame" });
  assert.equal(r.count("/api/translate/text"), 2, "the original request is retried exactly once");
  assert.equal(ui.get("outputText").textContent, "ขอบคุณ");
  assert.ok(!isShown(ui.get("unlockPanel")));
});

test("a wrong code keeps the panel open with a message and does not retry", async () => {
  const r = router({
    "/api/translate/text": () => fail("UNAUTHENTICATED", 401),
    "/api/unlock": () => fail("UNAUTHENTICATED", 401),
  });
  const ui = createUI({ fetch: r.fetch });
  await settle();
  await translate(ui);
  ui.get("unlockCode").value = "wrong";
  await ui.get("unlockBtn").dispatch("click");
  await settle();
  assert.equal(ui.get("unlockMsg").textContent, "That code didn't work.");
  assert.ok(isShown(ui.get("unlockPanel")));
  assert.equal(r.count("/api/translate/text"), 1);
});

test("file mode explains that the web address is needed instead of showing the panel", async () => {
  const r = router({ "/api/translate/text": () => fail("UNAUTHENTICATED", 401) });
  const ui = createUI({ fetch: r.fetch, protocol: "file:" });
  await settle();
  await translate(ui);
  assert.ok(ui.get("outputText").textContent.includes("This app now needs the web address; open it from the link."));
  assert.ok(!isShown(ui.get("unlockPanel")));
});

// ---------- text-first voice and photo ----------

function translationRoutes(extra = {}) {
  const speechAt = [];
  let ui;
  const r = router({
    "/api/translate/voice": () => ok({ originalText: "thank you", translatedText: "ขอบคุณ" }),
    "/api/translate/image": () => ok({ originalText: "ห้ามจอด", translatedText: "No parking" }),
    "/api/translate/tts": () => { speechAt.push(ui.get("outputText").textContent); return streamedSpeech(); },
    ...extra,
  });
  return { r, speechAt, bind(u) { ui = u; return u; } };
}

test("voice: the request sends tts=false and the text renders before any speech request", async () => {
  const t = translationRoutes();
  const ui = t.bind(createUI({ fetch: t.r.fetch, autoPlay: true, audioContext: createAudioContext() }));
  await settle();
  await ui.get("micBtn").dispatch("click");
  await settle();
  assert.equal(ui.recorders.length, 1);
  await ui.get("micBtn").dispatch("click");
  await settle();
  const voice = t.r.calls.find((c) => c.path === "/api/translate/voice");
  assert.equal(voice.query.tts, "false");
  assert.equal(headerValue(voice.opts, "content-type"), ui.recorders[0].mimeType, "Content-Type is the recorder's real type");
  assert.equal(ui.get("outputText").textContent, "ขอบคุณ");
  assert.ok(t.speechAt.length >= 1, "auto-play requests speech after the text");
  assert.ok(t.speechAt.every((text) => text === "ขอบคุณ"), "speech is requested only after the text rendered");
  assert.ok(ui.tracks.every((track) => track.stopped), "all microphone tracks are stopped");
});

async function pickFile(ui, inputId, file) {
  ui.get(inputId).files = [file];
  await ui.get(inputId).dispatch("change");
  await settle();
}

test("photo: a 4032×3024 image is downscaled to 1600×1200 JPEG q0.8 and sent with tts=false", async () => {
  const t = translationRoutes();
  const ui = t.bind(createUI({
    fetch: t.r.fetch, autoPlay: true, audioContext: createAudioContext(),
    createImageBitmap: async () => ({ width: 4032, height: 3024, close() {} }),
  }));
  await settle();
  await pickFile(ui, "fileInput", new File([Buffer.alloc(3_000_000, 7)], "IMG_0001.HEIC", { type: "image/heic" }));
  assert.equal(ui.canvases.length, 1);
  assert.deepEqual({ w: ui.canvases[0].width, h: ui.canvases[0].height }, { w: 1600, h: 1200 });
  assert.equal(ui.canvases[0].type, "image/jpeg");
  assert.equal(ui.canvases[0].quality, 0.8);
  const upload = t.r.calls.find((c) => c.path === "/api/translate/image");
  assert.equal(upload.query.tts, "false");
  assert.notEqual(upload.query.mode, "describe");
  assert.equal(headerValue(upload.opts, "content-type"), "image/jpeg");
  assert.deepEqual(await bodyBytes(upload.opts.body), Buffer.from(await ui.canvases[0].blob.arrayBuffer()), "the downscaled blob is uploaded");
  assert.equal(ui.get("outputText").textContent, "No parking");
  assert.ok(t.speechAt.every((text) => text === "No parking"));
});

test("photo: an 800×600 image keeps its size", async () => {
  const t = translationRoutes();
  const ui = t.bind(createUI({ fetch: t.r.fetch, createImageBitmap: async () => ({ width: 800, height: 600, close() {} }) }));
  await settle();
  await pickFile(ui, "fileInput", new File([Buffer.alloc(200_000, 7)], "small.png", { type: "image/png" }));
  assert.deepEqual({ w: ui.canvases[0].width, h: ui.canvases[0].height }, { w: 800, h: 600 });
});

test("identify: describe mode also sends tts=false and the downscaled JPEG", async () => {
  const t = translationRoutes();
  const ui = t.bind(createUI({ fetch: t.r.fetch, createImageBitmap: async () => ({ width: 3000, height: 4000, close() {} }) }));
  await settle();
  await pickFile(ui, "identifyFileInput", new File([Buffer.alloc(1000, 7)], "dish.jpg", { type: "image/jpeg" }));
  const upload = t.r.calls.find((c) => c.path === "/api/translate/image");
  assert.equal(upload.query.mode, "describe");
  assert.equal(upload.query.tts, "false");
  assert.deepEqual({ w: ui.canvases[0].width, h: ui.canvases[0].height }, { w: 1200, h: 1600 });
});

test("photo: an undecodable image over 4 MB shows INPUT_TOO_LARGE without uploading", async () => {
  const t = translationRoutes();
  const ui = t.bind(createUI({ fetch: t.r.fetch, createImageBitmap: async () => { throw new DOMException("cannot decode", "InvalidStateError"); } }));
  await settle();
  await pickFile(ui, "fileInput", new File([Buffer.alloc(5 * 1024 * 1024, 1)], "huge.heic", { type: "image/heic" }));
  assert.equal(t.r.count("/api/translate/image"), 0);
  assert.ok(ui.get("outputText").textContent.includes(MESSAGES.INPUT_TOO_LARGE));
});

test("photo inputs allow the gallery (no capture attribute)", () => {
  for (const id of ["fileInput", "identifyFileInput"]) {
    const tag = new RegExp(`<input[^>]*id="${id}"[^>]*>`).exec(html)[0];
    assert.ok(!/\scapture(=|\s|>)/.test(tag), `${id} must not force the camera: ${tag}`);
  }
});

// ---------- microphone ----------

test("microphone: picks audio/mp4 when WebM is unsupported and uploads with that type", async () => {
  const t = translationRoutes();
  const ui = t.bind(createUI({ fetch: t.r.fetch, isTypeSupported: (type) => type.startsWith("audio/mp4") }));
  await settle();
  await ui.get("micBtn").dispatch("click");
  await settle();
  assert.equal(ui.recorders[0].options.mimeType, "audio/mp4");
  await ui.get("micBtn").dispatch("click");
  await settle();
  const voice = t.r.calls.find((c) => c.path === "/api/translate/voice");
  assert.equal(headerValue(voice.opts, "content-type"), "audio/mp4");
  assert.ok(ui.tracks.length >= 1 && ui.tracks.every((track) => track.stopped));
});

for (const [name, errorName, message] of [
  ["permission denied", "NotAllowedError", "Microphone permission was denied."],
  ["no microphone", "NotFoundError", "No microphone was found."],
]) {
  test(`microphone: ${name} shows its own message`, async () => {
    const r = router({});
    const ui = createUI({ fetch: r.fetch, getUserMedia: async () => { throw new DOMException("x", errorName); } });
    await settle();
    await ui.get("micBtn").dispatch("click");
    await settle();
    assert.ok(ui.get("outputText").textContent.includes(message), ui.get("outputText").textContent);
    assert.equal(ui.recorders.length, 0);
  });
}

test("microphone: an insecure context explains that https is needed", async () => {
  const r = router({});
  const ui = createUI({ fetch: r.fetch, secureContext: false });
  await settle();
  await ui.get("micBtn").dispatch("click");
  await settle();
  assert.ok(ui.get("outputText").textContent.includes("Voice needs a secure (https) connection."));
});

test("microphone: no MediaRecorder support shows a message and releases any microphone", async () => {
  const r = router({});
  const ui = createUI({ fetch: r.fetch, mediaRecorder: false });
  await settle();
  await ui.get("micBtn").dispatch("click");
  await settle();
  assert.ok(ui.get("outputText").textContent.includes("Voice recording isn't supported in this browser."));
  assert.ok(ui.tracks.every((track) => track.stopped));
});

test("microphone: recording stops by itself after 60 seconds", async () => {
  const t = translationRoutes();
  const ui = t.bind(createUI({ fetch: t.r.fetch, fakeTimers: true }));
  await settle();
  await ui.get("micBtn").dispatch("click");
  await settle();
  assert.equal(ui.recorders[0].state, "recording");
  ui.timers.fire(60_000);
  await settle();
  assert.equal(ui.recorders[0].state, "inactive");
  assert.equal(t.r.count("/api/translate/voice"), 1);
  assert.ok(ui.tracks.every((track) => track.stopped));
});

// ---------- safe storage ----------

const bigAudio = Buffer.alloc(75_000, 9).toString("base64"); // 100,000 base64 characters

test("saving 200 cards with 100 KB of audio each into a 1 MB localStorage never throws and stores no audio", async () => {
  const r = router({ "/api/translate/text": (url, opts) => {
    const { text } = JSON.parse(opts.body);
    return ok({ translatedText: `ขอบคุณ ${text}`, originalText: text, phonetic: "khop khun", audioBase64: bigAudio });
  } });
  const ui = createUI({ fetch: r.fetch, storageLimit: 1024 * 1024 });
  await settle();
  for (let i = 0; i < 200; i++) {
    await translate(ui, `thanks ${i}`);
    await ui.get("saveCardBtn").dispatch("click");
  }
  const raw = ui.storage.get("thai_learning_cards_v1");
  assert.ok(!raw.includes("audioBase64"), "no audio is persisted");
  assert.ok(!raw.includes(bigAudio.slice(0, 64)));
  const cards = JSON.parse(raw);
  assert.equal(cards.length, 200);
  assert.equal(ui.get("statTotal").textContent, "200");
  assert.ok(!isShown(ui.get("toast")), "no save failure was reported");
  await ui.get("learnTab").dispatch("click");
  await ui.get("revealBtn").dispatch("click");
  await ui.get("knowBtn").dispatch("click");
  const after = JSON.parse(ui.storage.get("thai_learning_cards_v1"));
  assert.ok(after.some((card) => card.reviewCount === 1), "review progress persists");
});

test("a failing setItem shows the toast and keeps the in-memory deck (Export still has it)", async () => {
  const r = router({ "/api/translate/text": () => ok({ translatedText: "ขอบคุณ", originalText: "thank you" }) });
  const ui = createUI({ fetch: r.fetch, failWrites: true });
  await settle();
  await translate(ui);
  await ui.get("saveCardBtn").dispatch("click");
  await settle();
  assert.ok(isShown(ui.get("toast")));
  assert.ok(ui.get("toast").textContent.includes("Couldn't save on this device. Use Export to back up."));
  assert.equal(ui.get("statTotal").textContent, "1");
  await ui.get("exportDeckBtn").dispatch("click");
  await settle();
  const exported = JSON.parse(await ui.objectURLs.at(-1).blob.text());
  assert.equal(exported.cards.length, 1);
  assert.equal(exported.cards[0].thaiText, "ขอบคุณ");
});

test("unreadable localStorage does not break the page", async () => {
  const r = router({});
  const ui = createUI({ fetch: r.fetch, failReads: true });
  await settle();
  assert.equal(ui.get("statTotal").textContent, "0");
});

test("legacy cards with audio are stripped and re-saved exactly once on load", async () => {
  const now = Date.UTC(2026, 8, 1);
  const legacy = ["น้ำ", "ข้าว", "ขอบคุณ"].map((thai, i) => Learning.createCardFromTranslation({
    originalText: `word ${i}`, translatedText: thai, phonetic: "p", audioBase64: "UklGR" + "A".repeat(5000), sourceLang: "en", targetLang: "th",
  }, now + i));
  const storage = new Map([["translator_autoplay", "false"], ["thai_learning_cards_v1", JSON.stringify(legacy)]]);
  const r = router({});
  const ui = createUI({ fetch: r.fetch, storage });
  await settle();
  const raw = storage.get("thai_learning_cards_v1");
  assert.ok(!raw.includes("audioBase64"));
  assert.deepEqual(JSON.parse(raw).map((c) => c.id), legacy.map((c) => c.id));
  assert.equal(ui.storageWrites.filter((w) => w.key === "thai_learning_cards_v1").length, 1);
});

// ---------- export ----------

test("buildDeckExport round-trips without audio and without mutating the cards", () => {
  const now = Date.UTC(2026, 8, 29, 10, 0, 0);
  const cards = ["น้ำ", "ข้าว"].map((thai, i) => Learning.createCardFromTranslation({
    originalText: `word ${i}`, translatedText: thai, audioBase64: "UklGRxyz", sourceLang: "en", targetLang: "th",
  }, now));
  const out = Learning.buildDeckExport(cards, now);
  const parsed = JSON.parse(typeof out === "string" ? out : JSON.stringify(out));
  assert.equal(parsed.format, "translator-deck-export");
  assert.equal(parsed.version, 1);
  assert.equal(parsed.exportedAt, new Date(now).toISOString());
  assert.equal(parsed.storageKey, "thai_learning_cards_v1");
  assert.deepEqual(parsed.cards.map((c) => c.id), cards.map((c) => c.id));
  assert.ok(!JSON.stringify(parsed).includes("audioBase64"));
  assert.equal(cards[0].audioBase64, "UklGRxyz", "the input cards are not mutated");
});

test("Export my deck downloads a dated JSON file without any network request", async () => {
  const r = router({ "/api/translate/text": () => ok({ translatedText: "ขอบคุณ", originalText: "thank you", audioBase64: "UklGRabc" }) });
  const ui = createUI({ fetch: r.fetch });
  await settle();
  await translate(ui);
  await ui.get("saveCardBtn").dispatch("click");
  const before = r.calls.length;
  await ui.get("exportDeckBtn").dispatch("click");
  await settle();
  assert.equal(r.calls.length, before, "export makes no network request");
  assert.equal(ui.anchors.length, 1);
  assert.match(ui.anchors[0].download, /^learning-cards-\d{4}-\d{2}-\d{2}\.json$/);
  assert.equal(ui.anchors[0].href, ui.objectURLs.at(-1).url);
  const exported = JSON.parse(await ui.objectURLs.at(-1).blob.text());
  assert.equal(exported.format, "translator-deck-export");
  assert.equal(exported.cards.length, 1);
  assert.ok(!JSON.stringify(exported).includes("audioBase64"));
});

// ---------- timeouts without AbortSignal.any ----------

test("without AbortSignal.any a timed-out request still aborts (manual combine) and the page recovers", async () => {
  let seen;
  const r = router({ "/api/translate/text": (_u, opts) => new Promise((_resolve, reject) => {
    seen = opts.signal;
    opts.signal.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
  }) });
  const ui = createUI({ fetch: r.fetch, abortSignal: "noAny", fakeTimers: true });
  await settle();
  ui.get("sourceText").value = "hello";
  const pending = ui.get("translateBtn").dispatch("click");
  await settle();
  assert.ok(seen, "the request was sent with a signal");
  assert.equal(seen.aborted, false);
  ui.fireTimeouts(30_000);
  await pending;
  await settle();
  assert.equal(seen.aborted, true, "the 30 s timeout aborts the request");
  assert.equal(ui.get("loading").classList.contains("active"), false);
});

// ---------- change banner ----------

test("the change banner sits in the Learn view, exports, and stays dismissed", async () => {
  assert.ok(html.indexOf('id="changeBanner"') > html.indexOf('id="learnView"'), "banner is inside the Learn view");
  const storage = new Map([["translator_autoplay", "false"]]);
  const r = router({});
  const ui = createUI({ fetch: r.fetch, storage });
  await settle();
  const banner = ui.get("changeBanner");
  assert.ok(isShown(banner));
  await ui.get("changeBannerExportBtn").dispatch("click");
  await settle();
  assert.equal(ui.anchors.length, 1, "the banner's Export button downloads the deck");
  await ui.get("changeBannerDismissBtn").dispatch("click");
  assert.ok(!isShown(banner));
  const again = createUI({ fetch: router({}).fetch, storage });
  await settle();
  assert.ok(!isShown(again.get("changeBanner")), "dismissal persists");
});
