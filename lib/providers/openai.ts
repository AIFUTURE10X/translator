import { AppError } from "../errors";
import { ProviderStatusError } from "./gemini";

export async function generate(body: unknown, signal?: AbortSignal, retryable = false): Promise<any> {
  const key = process.env.OPENAI_API_KEY || "";
  if (!key) throw new AppError("PROVIDER_BUSY");
  let response: Response;
  try { response = await fetch("https://api.openai.com/v1/responses", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.any([AbortSignal.timeout(15000), ...(signal ? [signal] : [])]) }); }
  catch { throw new AppError("PROVIDER_BUSY"); }
  if (!response.ok) { if (retryable && (response.status === 429 || response.status === 503)) throw new ProviderStatusError(response.status); throw new AppError("PROVIDER_BUSY"); }
  try { return await response.json(); } catch { throw new AppError("PROVIDER_BUSY"); }
}
