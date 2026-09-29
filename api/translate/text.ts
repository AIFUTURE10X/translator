import type { VercelRequest, VercelResponse } from "../../lib/vercel";
import { translateText, synthesizeMultilingual } from "../../lib/translate";
import { withGuard } from "../../lib/guard";
import { requireLanguage, requireText, requireVoice } from "../../lib/validate";

export const config = { api: { bodyParser: { sizeLimit: "1mb" } } };

async function handler(req: VercelRequest, res: VercelResponse) {
  const body = req.body && typeof req.body === "object" ? req.body as Record<string, unknown> : {};
  requireText(body.text, 2000);
  requireVoice(body.voice);
  const sourceLang = body.sourceLang === undefined ? "auto" : body.sourceLang;
  requireLanguage(sourceLang, { allowAuto: true });
  requireLanguage(body.targetLang, { allowAuto: false });
  const result = await translateText(body.text, sourceLang, body.targetLang);
  let audioBase64: string | undefined;
  if (body.tts && result.translatedText) {
    try { audioBase64 = await synthesizeMultilingual(result.translatedText, body.voice as string | undefined); } catch { /* Translation remains useful without optional audio. */ }
  }
  res.json({ ok: true, data: { originalText: body.text, translatedText: result.translatedText, phonetic: result.phonetic, detectedLang: result.detectedLang, audioBase64 } });
}

export default withGuard(handler, { kind: "text" });
