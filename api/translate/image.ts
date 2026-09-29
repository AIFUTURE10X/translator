import type { VercelRequest, VercelResponse } from "../../lib/vercel";
import { extractTextFromImage, describeImage, translateText, synthesizeMultilingual } from "../../lib/translate";
import { withGuard } from "../../lib/guard";
import { requireLanguage, requireVoice } from "../../lib/validate";
import { readMedia } from "../../lib/media";
import { AppError } from "../../lib/errors";

export const config = { api: { bodyParser: { sizeLimit: "5mb" } } };

async function handler(req: VercelRequest, res: VercelResponse) {
  const query = req.query || {};
  const sourceLang = query.sourceLang === undefined ? "auto" : query.sourceLang;
  const targetLang = query.targetLang;
  const voice = query.voice;
  const tts = query.tts === "true";
  const mode = query.mode === undefined ? "ocr" : query.mode;
  requireLanguage(sourceLang, { allowAuto: true });
  requireLanguage(targetLang, { allowAuto: false });
  requireVoice(voice);
  if (mode !== "ocr" && mode !== "describe") throw new AppError("INVALID_INPUT");
  const { buffer, detected } = await readMedia(req as any, "image");
  const extractedText = mode === "describe" ? await describeImage(buffer, detected.mime) : await extractTextFromImage(buffer, detected.mime);
  if (!extractedText.trim()) throw new AppError("INVALID_INPUT");
  const result = await translateText(extractedText, mode === "describe" ? "en" : sourceLang, targetLang);
  let audioBase64: string | undefined;
  if (tts && result.translatedText.length <= 500) {
    try { audioBase64 = await synthesizeMultilingual(result.translatedText, voice as string | undefined); } catch { /* Optional audio failure does not discard translation. */ }
  }
  res.json({ ok: true, data: { originalText: extractedText, translatedText: result.translatedText, phonetic: result.phonetic, detectedLang: result.detectedLang, ...(audioBase64 ? { audioBase64 } : {}) } });
}

export default withGuard(handler, { kind: "image" });
