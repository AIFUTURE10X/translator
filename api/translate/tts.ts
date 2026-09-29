import type { VercelRequest, VercelResponse } from "../../lib/vercel";
import { synthesizeMultilingual } from "../../lib/translate";
import { streamSpeech } from "../../lib/tts-stream";
import { once } from "node:events";
import { withGuard } from "../../lib/guard";
import { requireText, requireVoice } from "../../lib/validate";
import { AppError } from "../../lib/errors";

export const config = { maxDuration: 60 };

async function handler(req: VercelRequest, res: VercelResponse) {
  const body = req.body && typeof req.body === "object" ? req.body as Record<string, unknown> : {};
  requireText(body.text, 500);
  requireVoice(body.voice);
  const voice = body.voice as string | undefined;
  if (body.stream === true) {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(55000)]);
    const disconnected = () => { if (!res.writableEnded) controller.abort(); };
    res.on("close", disconnected);
    try {
      for await (const chunk of streamSpeech(body.text, voice, signal)) {
        if (!res.headersSent) {
          res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
          res.setHeader("Cache-Control", "no-store, no-transform");
          res.setHeader("X-Accel-Buffering", "no");
        }
        if (!res.write(JSON.stringify(chunk) + "\n")) await once(res, "drain", { signal });
      }
      res.end(JSON.stringify({ done: true }) + "\n");
    } catch {
      if (!controller.signal.aborted) {
        if (!res.headersSent) throw new AppError("PROVIDER_BUSY");
        res.end(JSON.stringify({ error: "PROVIDER_BUSY" }) + "\n");
      }
    } finally { controller.abort(); res.off("close", disconnected); }
    return;
  }
  const audioBase64 = await synthesizeMultilingual(body.text, voice);
  res.json({ ok: true, data: { audioBase64 } });
}

export default withGuard(handler, { kind: "tts" });
