import type { VercelRequest, VercelResponse } from "../../lib/vercel";
import { transcribeAudio, translateText, synthesizeMultilingual } from "../../lib/translate";
import { withGuard } from "../../lib/guard";
import { requireLanguage, requireVoice } from "../../lib/validate";
import { readMedia } from "../../lib/media";
import { AppError } from "../../lib/errors";

export const config = { api: { bodyParser: { sizeLimit: "2mb" } } };

async function handler(req: VercelRequest, res: VercelResponse) {
  const query = req.query || {};
  const sourceLang = query.sourceLang === undefined ? "auto" : query.sourceLang;
  const targetLang = query.targetLang;
  const voice = query.voice;
  const tts = query.tts === "true";
  requireLanguage(sourceLang, { allowAuto: true });
  requireLanguage(targetLang, { allowAuto: false });
  requireVoice(voice);
  const { buffer, detected } = await readMedia(req as any, "voice");
  const transcript = await transcribeAudio(buffer, `audio.${detected.extension}`, detected.mime, sourceLang);
  if (!transcript.trim()) throw new AppError("INVALID_INPUT");
  const result = await translateText(transcript, sourceLang, targetLang);
  let audioBase64: string | undefined;
  if (tts && result.translatedText.length <= 500) {
    try { audioBase64 = await synthesizeMultilingual(result.translatedText, voice as string | undefined); } catch { /* Optional audio failure does not discard translation. */ }
  }
  res.json({ ok: true, data: { originalText: transcript, translatedText: result.translatedText, phonetic: result.phonetic, detectedLang: result.detectedLang, ...(audioBase64 ? { audioBase64 } : {}) } });
}

export default withGuard(handler, { kind: "voice" });
