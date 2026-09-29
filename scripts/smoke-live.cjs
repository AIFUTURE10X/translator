const base = process.env.SMOKE_BASE_URL;
if (!base) { console.error("Set SMOKE_BASE_URL to the deployed or local base URL."); process.exit(1); }
const code = process.env.SMOKE_ACCESS_CODE;
if (!code) { console.error("Set SMOKE_ACCESS_CODE to the access code."); process.exit(1); }

async function request(path, options = {}) {
  const start = Date.now();
  const response = await fetch(new URL(path, base), options);
  const elapsed = Date.now() - start;
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
  return { response, elapsed };
}
async function main() {
  const unlock = await fetch(new URL("/api/unlock", base), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) });
  if (!unlock.ok) throw new Error(`Unlock failed with HTTP ${unlock.status}`);
  const cookie = unlock.headers.get("set-cookie")?.split(";")[0];
  if (!cookie) throw new Error("Unlock response did not include an access cookie");
  const headers = { "content-type": "application/json", cookie };
  for (const [sourceLang, targetLang, text] of [["en", "th", "Good morning"], ["th", "en", "สวัสดี"]]) {
    const { response, elapsed } = await request("/api/translate/text", { method: "POST", headers, body: JSON.stringify({ text, sourceLang, targetLang }) });
    const result = await response.json();
    if (!result.ok || typeof result.data?.translatedText !== "string") throw new Error("Translation smoke check returned an invalid response");
    console.log(`translate ${sourceLang}->${targetLang}: ${elapsed} ms`);
  }
  const streamStarted = Date.now();
  const { response: stream } = await request("/api/translate/tts", { method: "POST", headers, body: JSON.stringify({ text: "สวัสดี", stream: true }) });
  const reader = stream.body.getReader();
  const first = await reader.read();
  await reader.cancel();
  if (first.done || !new TextDecoder().decode(first.value).includes("audioBase64")) throw new Error("TTS stream did not return an audio chunk");
  console.log(`tts first chunk: ${Date.now() - streamStarted} ms`);
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/XioAAAAASUVORK5CYII=", "base64");
  const { response: image, elapsed: imageElapsed } = await request("/api/translate/image?sourceLang=auto&targetLang=en&mode=describe", { method: "POST", headers: { cookie, "content-type": "image/png" }, body: png });
  if (!(await image.json()).ok) throw new Error("Image smoke check returned an invalid response");
  console.log(`image describe: ${imageElapsed} ms`);
}
main().catch((error) => { console.error(`Smoke failed: ${error.message}`); process.exitCode = 1; });
