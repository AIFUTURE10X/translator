import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { VercelRequest, VercelResponse } from "../lib/vercel";
import { AppError, sendError, toAppError } from "../lib/errors";
import { getLimiter } from "../lib/limiter";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const idValue = req.headers?.["x-request-id"];
  const requestId = (Array.isArray(idValue) ? idValue[0] : idValue) || randomUUID();
  res.setHeader("x-request-id", requestId);
  try {
    if (req.method !== "POST") { res.setHeader("x-request-id", requestId); res.status(405).json({ ok: false, error: { code: "INVALID_INPUT", message: "Please check your input and try again." }, requestId }); return; }
    const ipValue = req.headers?.["x-forwarded-for"] || req.headers?.["x-real-ip"] || "unknown";
    const ip = String(Array.isArray(ipValue) ? ipValue[0] : ipValue).split(",")[0].trim() || "unknown";
    let attempt;
    try { attempt = await getLimiter().hit(`unlock:${ip}:m`, 5, 60); } catch { throw new AppError("SERVICE_PAUSED"); }
    if (!attempt.allowed) throw new AppError("RATE_LIMITED", { retryAfterSec: attempt.retryAfterSec });
    const code = req.body && typeof req.body === "object" ? (req.body as any).code : undefined;
    const configured = process.env.ACCESS_CODE_SHA256 || "";
    if (typeof code !== "string" || !configured || !/^[0-9a-f]{64}$/i.test(configured)) throw new AppError("UNAUTHENTICATED");
    const actual = createHash("sha256").update(code).digest();
    const expected = Buffer.from(configured, "hex");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new AppError("UNAUTHENTICATED");
    const secret = process.env.ACCESS_COOKIE_SECRET;
    if (!secret) throw new AppError("UNAUTHENTICATED");
    const expires = Math.floor(Date.now() / 1000) + 2592000;
    const signature = createHmac("sha256", secret).update(String(expires)).digest("base64url");
    const secure = req.headers?.["x-forwarded-proto"] === "https" || Boolean(process.env.VERCEL);
    res.setHeader("Set-Cookie", `tl_access=${expires}.${signature}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000${secure ? "; Secure" : ""}`);
    res.status(200).json({ ok: true });
  } catch (error) {
    const app = toAppError(error);
    sendError(res, app.code, requestId, app.code === "RATE_LIMITED" ? { "Retry-After": String(app.options.retryAfterSec || 60) } : {});
  }
}
