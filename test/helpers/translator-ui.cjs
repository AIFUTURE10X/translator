const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Learning = require("../../public/learning.js");

// A small DOM boundary for executing the real page script, not a copy of its logic.
function element(tag = "div") {
  const classes = new Set();
  const listeners = new Map();
  return {
    tagName: String(tag).toUpperCase(),
    value: "", textContent: "", innerHTML: "", disabled: false, style: {}, children: [], attributes: {}, files: [],
    classList: {
      add: (name) => classes.add(name), remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name),
      toggle(name, on = !classes.has(name)) { if (on) classes.add(name); else classes.delete(name); },
    },
    setAttribute(name, value) { this.attributes[name] = String(value); if (name === "hidden") this.hidden = true; },
    removeAttribute(name) { delete this.attributes[name]; if (name === "hidden") this.hidden = false; },
    getAttribute(name) { return name in this.attributes ? this.attributes[name] : null; },
    append(...items) { this.children.push(...items); },
    appendChild(item) { this.children.push(item); return item; },
    removeChild(item) { this.children = this.children.filter((c) => c !== item); return item; },
    remove() {},
    focus() {},
    click() { return this.dispatch("click"); },
    addEventListener(type, fn) { listeners.set(type, [...(listeners.get(type) || []), fn]); },
    removeEventListener(type, fn) { listeners.set(type, (listeners.get(type) || []).filter((f) => f !== fn)); },
    async dispatch(type, init = {}) { for (const fn of listeners.get(type) || []) await fn({ type, key: init.key, preventDefault() {}, stopPropagation() {}, target: this }); },
  };
}

// Visible = not hidden by the `hidden` property/attribute, inline display:none, or a "hidden" class.
function isShown(el) {
  return !!el && el.hidden !== true && el.style.display !== "none" && !el.classList.contains("hidden");
}

// localStorage double: optional size limit (in string characters, like browsers), failing reads/writes, and a write log.
function makeStorage({ map, limit, failWrites, failReads, writes }) {
  const size = () => [...map].reduce((n, [k, v]) => n + k.length + String(v).length, 0);
  const quota = () => new DOMException("The quota has been exceeded.", "QuotaExceededError");
  return {
    getItem(key) { if (failReads) throw new DOMException("Storage is disabled", "SecurityError"); return map.has(key) ? map.get(key) : null; },
    setItem(key, value) {
      if (failWrites) throw quota();
      const had = map.has(key), prev = map.get(key);
      map.set(key, String(value));
      if (limit && size() > limit) { if (had) map.set(key, prev); else map.delete(key); throw quota(); }
      writes.push({ key, value: String(value) });
    },
    removeItem(key) { if (failWrites) throw quota(); map.delete(key); },
  };
}

function makeTimers(fake) {
  if (!fake) return { setTimeout, clearTimeout, fire() { throw new Error("fakeTimers not enabled"); }, pending: [] };
  const pending = [];
  let next = 1;
  return {
    pending,
    setTimeout(fn, ms = 0, ...args) { const id = next++; pending.push({ id, fn, ms: Number(ms) || 0, args }); return id; },
    clearTimeout(id) { const i = pending.findIndex((t) => t.id === id); if (i >= 0) pending.splice(i, 1); },
    // Runs (and removes) every pending timer whose delay is >= minMs.
    fire(minMs = 0) { for (const t of pending.filter((x) => x.ms >= minMs)) { pending.splice(pending.indexOf(t), 1); t.fn(...t.args); } },
  };
}

function makeMediaRecorder(isTypeSupported, recorders) {
  return class FakeMediaRecorder {
    static isTypeSupported(type) { return isTypeSupported(type); }
    constructor(stream, options = {}) {
      this.stream = stream; this.options = options; this.mimeType = options.mimeType || "audio/webm";
      this.state = "inactive"; this.listeners = {}; this.ondataavailable = null; this.onstop = null; this.onerror = null;
      recorders.push(this);
    }
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
    removeEventListener(type, fn) { this.listeners[type] = (this.listeners[type] || []).filter((f) => f !== fn); }
    start() { this.state = "recording"; }
    stop() {
      if (this.state === "inactive") return;
      this.state = "inactive";
      const data = new Blob(["fake-voice-bytes"], { type: this.mimeType });
      const dataEvent = { data };
      if (this.ondataavailable) this.ondataavailable(dataEvent);
      for (const fn of this.listeners.dataavailable || []) fn(dataEvent);
      const stopEvent = {};
      if (this.onstop) this.onstop(stopEvent);
      for (const fn of this.listeners.stop || []) fn(stopEvent);
    }
  };
}

function createUI({
  fetch, autoPlay = false, audioContext,
  protocol = "http:", storage, storageLimit, failWrites = false, failReads = false,
  isTypeSupported = () => true, mediaRecorder = true, getUserMedia, secureContext = true,
  createImageBitmap, abortSignal = "native", fakeTimers = false,
} = {}) {
  const html = fs.readFileSync(path.join(__dirname, "../../public/index.html"), "utf8");
  const elements = new Map();
  for (const match of html.matchAll(/<([a-zA-Z][\w-]*)([^>]*?)\sid="([^"]+)"([^>]*)>/g)) {
    const [, tag, before, id, after] = match;
    const attrs = `${before} ${after}`;
    const el = element(tag);
    if (/(^|\s)hidden(\s|=|$|\/)/.test(attrs)) el.hidden = true;
    if (/style="[^"]*display:\s*none/.test(attrs)) el.style.display = "none";
    elements.set(`#${id}`, el);
  }
  elements.set('label[for="autoPlayToggle"]', element("label"));
  elements.get("#voiceSelect").value = "Kore";
  elements.get("#speedSelect").value = "1";
  elements.get("#outputText").textContent = "Translation will appear here";

  const map = storage || new Map();
  if (!storage) map.set("translator_autoplay", String(autoPlay));
  const storageWrites = [];
  const localStorage = makeStorage({ map, limit: storageLimit, failWrites, failReads, writes: storageWrites });

  const played = [];
  const recorders = [];
  const tracks = [];
  const canvases = [];
  const anchors = [];
  const objectURLs = [];
  const revokedURLs = [];
  const timeoutControllers = [];
  const timers = makeTimers(fakeTimers);

  const canvasElement = () => Object.assign(element("canvas"), {
    width: 0, height: 0,
    getContext() { return { drawImage() {}, imageSmoothingEnabled: true, imageSmoothingQuality: "low" }; },
    toBlob(callback, type, quality) {
      const blob = new Blob([`jpeg:${this.width}x${this.height}`], { type: type || "image/png" });
      canvases.push({ width: this.width, height: this.height, type, quality, blob });
      Promise.resolve().then(() => callback(blob));
    },
  });
  const anchorElement = () => {
    const a = element("a");
    a.href = ""; a.download = "";
    a.click = function click() { anchors.push({ href: this.href || this.attributes.href, download: this.download || this.attributes.download }); };
    return a;
  };
  const createElement = (tag) => {
    const t = String(tag).toLowerCase();
    if (t === "canvas") return canvasElement();
    if (t === "a") return anchorElement();
    return element(t);
  };

  class FakeURL extends URL {
    static createObjectURL(blob) { const url = `blob:translator.test/${objectURLs.length + 1}`; objectURLs.push({ url, blob }); return url; }
    static revokeObjectURL(url) { revokedURLs.push(url); }
  }

  const defaultGetUserMedia = async () => {
    const track = { kind: "audio", stopped: false, stop() { this.stopped = true; } };
    tracks.push(track);
    return { getTracks: () => [track], getAudioTracks: () => [track] };
  };
  const mediaDevices = secureContext ? { getUserMedia: getUserMedia ? (c) => getUserMedia(c, tracks) : defaultGetUserMedia } : undefined;

  let AbortSignalGlobal = AbortSignal;
  if (abortSignal === "noAny") {
    AbortSignalGlobal = {
      timeout(ms) { const c = new AbortController(); timeoutControllers.push({ ms, controller: c }); return c.signal; },
      abort(reason) { const c = new AbortController(); c.abort(reason); return c.signal; },
    };
  }

  const windowObj = {
    ThaiLearning: Learning,
    isSecureContext: secureContext,
    ...(audioContext ? {
      StreamingAudio: require("../../public/streaming-audio.js"),
      AudioContext: class { constructor() { return audioContext; } },
    } : {}),
  };
  const context = vm.createContext({
    document: {
      querySelector: (selector) => elements.get(selector),
      querySelectorAll: () => [],
      getElementById: (id) => elements.get(`#${id}`),
      createElement,
      body: element("body"),
    },
    location: { protocol, origin: protocol === "file:" ? "null" : "http://translator.test" },
    window: windowObj,
    localStorage,
    navigator: { clipboard: { writeText: async () => {} }, mediaDevices },
    isSecureContext: secureContext,
    ...(mediaRecorder ? { MediaRecorder: makeMediaRecorder(isTypeSupported, recorders) } : {}),
    ...(createImageBitmap ? { createImageBitmap } : {}),
    Audio: class {
      constructor(src) { this.src = src; }
      async play() { played.push(this.src); }
      pause() {}
      addEventListener() {}
    },
    fetch, AbortController, AbortSignal: AbortSignalGlobal, URLSearchParams, URL: FakeURL, Blob, File,
    TextEncoder, TextDecoder, console, setTimeout: timers.setTimeout, clearTimeout: timers.clearTimeout,
    ReadableStream, DOMException, Response, Headers,
    alert(message) { throw new Error(message); }, confirm: () => true,
  });
  Object.assign(windowObj, { MediaRecorder: context.MediaRecorder, createImageBitmap: context.createImageBitmap, URL: FakeURL, localStorage });
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
  vm.runInContext(script, context, { filename: "public/index.html" });
  return {
    get: (id) => elements.get(`#${id}`), played, storage: map, storageWrites,
    recorders, tracks, canvases, anchors, objectURLs, revokedURLs, timers,
    fireTimeouts(minMs) { timers.fire(minMs); for (const t of timeoutControllers.filter((x) => x.ms >= minMs)) t.controller.abort(new DOMException("The operation timed out.", "TimeoutError")); },
  };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));
async function settle(rounds = 12) { for (let i = 0; i < rounds; i++) await flush(); }
function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

module.exports = { createUI, flush, settle, deferred, isShown };
