export interface Limiter { hit(key: string, limit: number, windowSec: number): Promise<{ allowed: boolean; retryAfterSec: number }> }

export class MemoryLimiter implements Limiter {
  private entries = new Map<string, { count: number; expiresAt: number }>();
  constructor(private readonly clock: () => number = () => Date.now()) {}
  async hit(key: string, limit: number, windowSec: number) {
    const now = this.clock();
    let entry = this.entries.get(key);
    if (!entry || now >= entry.expiresAt) { entry = { count: 0, expiresAt: now + windowSec * 1000 }; this.entries.set(key, entry); }
    entry.count++;
    return { allowed: entry.count <= limit, retryAfterSec: Math.max(1, Math.ceil((entry.expiresAt - now) / 1000)) };
  }
}

export class UpstashLimiter implements Limiter {
  constructor(private readonly options: { url: string; token: string; fetch?: typeof fetch }) {}
  async hit(key: string, limit: number, windowSec: number) {
    const response = await (this.options.fetch || globalThis.fetch)(`${this.options.url.replace(/\/$/, "")}/pipeline`, {
      method: "POST", headers: { Authorization: `Bearer ${this.options.token}`, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", key], ["EXPIRE", key, windowSec, "NX"]]),
    });
    if (!response.ok) throw new Error("Limiter unavailable");
    const result = await response.json() as Array<{ result?: number }>;
    const count = Number(result?.[0]?.result);
    if (!Number.isFinite(count)) throw new Error("Limiter unavailable");
    return { allowed: count <= limit, retryAfterSec: Math.max(1, windowSec) };
  }
}

const memory = new MemoryLimiter();
let testLimiter: Limiter | null | undefined;
const failClosed: Limiter = { hit: async () => ({ allowed: false, retryAfterSec: 60 }) };
export function setLimiterForTests(limiter: Limiter | null) { testLimiter = limiter === null ? undefined : limiter; }
export function getLimiter(): Limiter {
  if (testLimiter) return testLimiter;
  const url = process.env.UPSTASH_REDIS_REST_URL, token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return new UpstashLimiter({ url, token });
  if (process.env.VERCEL_ENV === "production") return failClosed;
  return memory;
}
