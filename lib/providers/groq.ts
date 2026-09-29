import { AppError } from "../errors";

export async function transcribe(audio: Buffer, filename: string, mime: string, sourceLang: string): Promise<string> {
  const key = process.env.GROQ_API_KEY || "";
  if (!key) throw new AppError("PROVIDER_BUSY");
  const boundary = `----FormBoundary${Date.now()}${Math.random().toString(16).slice(2)}`;
  const fields: Record<string, string> = { model: process.env.TRANSCRIBE_MODEL || "whisper-large-v3-turbo", response_format: "json", temperature: "0" };
  if (sourceLang !== "auto") fields.language = sourceLang === "fil" ? "tl" : sourceLang;
  const parts: Buffer[] = [Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${mime}\r\n\r\n`), audio, Buffer.from("\r\n")];
  for (const [name, value] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`));
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  let response: Response;
  try { response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": `multipart/form-data; boundary=${boundary}` }, body: Buffer.concat(parts), signal: AbortSignal.timeout(15000) }); }
  catch { throw new AppError("PROVIDER_BUSY"); }
  if (!response.ok) throw new AppError("PROVIDER_BUSY");
  try { const value = await response.json() as { text?: unknown }; if (typeof value.text !== "string") throw new Error(); return value.text; } catch { throw new AppError("PROVIDER_BUSY"); }
}
