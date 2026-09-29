import type { VercelRequest, VercelResponse } from "../lib/vercel";

export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.json({ ok: true, time: new Date().toISOString(), configured: {
    google: Boolean(process.env.GOOGLE_AI_API_KEY),
    openai: Boolean(process.env.OPENAI_API_KEY),
    groq: Boolean(process.env.GROQ_API_KEY),
    upstash: Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN),
    gate: Boolean(process.env.ACCESS_CODE_SHA256 && process.env.ACCESS_COOKIE_SECRET),
  } });
}
