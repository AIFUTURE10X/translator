import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { VercelRequest, VercelResponse } from "./vercel";
import { AppError, sendError, toAppError } from "./errors";
import { getLimiter } from "./limiter";

type Kind = "text" | "tts" | "voice" | "image";
function header(req: VercelRequest, name: string): string | undefined {
  const value = req.headers?.[name.toLowerCase()];
  return Array.isArray(value) ? value[0] : value;
}
function hasAccess(req: VercelRequest): boolean {
  const secret = process.env.ACCESS_COOKIE_SECRET;
  if (!secret) return false;
  const cookie = header(req, "cookie") || "";
  const token = cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith("tl_access="))?.slice(10);
  if (!token) return false;
  const [expiry, signature, extra] = token.split(".");
  if (!expiry || !signature || extra !== undefined || !/^\d+$/.test(expiry) || Number(expiry) <= Math.floor(Date.now() / 1000)) return false;
  const expected = createHmac("sha256", secret).update(expiry).digest();
  let supplied: Buffer;
  try { supplied = Buffer.from(signature, "base64url"); } catch { return false; }
  // Canonical-encoding check compares the input with itself only; the secret-dependent comparison is constant-time.
  return supplied.length === expected.length && supplied.toString("base64url") === signature && timingSafeEqual(supplied, expected);
}
function ip(req: VercelRequest) { return (header(req, "x-forwarded-for") || header(req, "x-real-ip") || "unknown").split(",")[0].trim() || "unknown"; }
function utcDay(now: Date) { return now.toISOString().slice(0, 10); }
function secondsToMidnight(now: Date) { const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1); return Math.max(1, Math.ceil((next - now.getTime()) / 1000)); }

export function withGuard(handler: (req: VercelRequest, res: VercelResponse) => Promise<void> | void, _opts: { kind: Kind }) {
  return async (req: VercelRequest, res: VercelResponse) => {
    const requestId = header(req, "x-request-id") || randomUUID();
    res.setHeader("x-request-id", requestId);
    const fail = (err: unknown) => {
      const app = toAppError(err);
      sendError(res, app.code, requestId, app.code === "RATE_LIMITED" ? { "Retry-After": String(app.options.retryAfterSec || 60) } : {}, app.statusCode);
    };
    try {
      if (process.env.AI_ENABLED === "false") throw new AppError("SERVICE_PAUSED");
      if (!hasAccess(req)) throw new AppError("UNAUTHENTICATED");
      const limiter = getLimiter(), now = new Date();
      let minute;
      try { minute = await limiter.hit(`ip:${ip(req)}:m`, 30, 60); } catch { throw new AppError("SERVICE_PAUSED"); }
      if (!minute.allowed) throw new AppError("RATE_LIMITED", { retryAfterSec: minute.retryAfterSec });
      const ttl = secondsToMidnight(now), day = utcDay(now);
      let daily;
      try { daily = await limiter.hit(`ip:${ip(req)}:${day}`, 300, ttl); } catch { throw new AppError("SERVICE_PAUSED"); }
      if (!daily.allowed) throw new AppError("RATE_LIMITED", { retryAfterSec: daily.retryAfterSec });
      const cap = Number(process.env.DAILY_AI_CALL_CAP || 2000);
      let global;
      try { global = await limiter.hit(`cap:${day}`, Number.isFinite(cap) && cap > 0 ? cap : 2000, ttl); } catch { throw new AppError("SERVICE_PAUSED"); }
      if (!global.allowed) throw new AppError("SERVICE_PAUSED");
      if (req.method !== "POST") { res.setHeader("x-request-id", requestId); res.status(405).json({ ok: false, error: { code: "INVALID_INPUT", message: "Please check your input and try again." }, requestId }); return; }
      await handler(req, res);
    } catch (err) { fail(err); }
  };
}
