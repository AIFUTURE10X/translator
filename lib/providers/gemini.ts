import { AppError } from "../errors";

export class ProviderStatusError extends Error {
  constructor(readonly status: number) { super("provider request failed"); }
}

export async function generate(model: string, body: unknown, signal?: AbortSignal, retryable = false): Promise<any> {
  const apiKey = process.env.GOOGLE_AI_API_KEY || "";
  if (!apiKey || !/^(models\/|tunedModels\/)?[a-zA-Z0-9.-]+$/.test(model) || model.includes("..")) throw new AppError("PROVIDER_BUSY");
  const path = model.startsWith("models/") || model.startsWith("tunedModels/") ? model : `models/${model}`;
  let response: Response;
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/${path}:generateContent`, {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(body), signal: AbortSignal.any([AbortSignal.timeout(15000), ...(signal ? [signal] : [])]),
    });
  } catch { throw new AppError("PROVIDER_BUSY"); }
  if (!response.ok) {
    if (retryable && (response.status === 429 || response.status === 503)) throw new ProviderStatusError(response.status);
    throw new AppError("PROVIDER_BUSY");
  }
  try { return await response.json(); } catch { throw new AppError("PROVIDER_BUSY"); }
}
