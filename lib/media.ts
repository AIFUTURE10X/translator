import { AppError } from "./errors";
export type DetectedMedia = { mime: string; extension: string; kind: "image" | "voice" };
export function detectMedia(buf: Buffer): DetectedMedia | undefined {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: "image/jpeg", extension: "jpg", kind: "image" };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", extension: "png", kind: "image" };
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return { mime: "image/webp", extension: "webp", kind: "image" };
  const brand = buf.toString("ascii", 8, 12);
  if (buf.toString("ascii", 4, 8) === "ftyp" && /^(heic|heix|mif1|msf1)$/.test(brand)) return { mime: "image/heic", extension: "heic", kind: "image" };
  if (buf.length >= 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return { mime: "audio/webm", extension: "webm", kind: "voice" };
  if (buf.toString("ascii", 0, 4) === "OggS") return { mime: "audio/ogg", extension: "ogg", kind: "voice" };
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WAVE") return { mime: "audio/wav", extension: "wav", kind: "voice" };
  if (buf.toString("ascii", 4, 8) === "ftyp") return { mime: "audio/mp4", extension: "m4a", kind: "voice" };
  return undefined;
}
export async function readMedia(req: { body?: unknown } & AsyncIterable<unknown>, kind: "image" | "voice") {
  const max = kind === "image" ? 4 * 1024 * 1024 : 1.5 * 1024 * 1024;
  const chunks: Buffer[] = [];
  if (Buffer.isBuffer(req.body)) chunks.push(req.body);
  else if (typeof req.body === "string") chunks.push(Buffer.from(req.body, "base64"));
  else if (req.body !== undefined) throw new AppError("INVALID_INPUT");
  else {
    for await (const chunk of req) { const next = Buffer.from(chunk as any); chunks.push(next); if (chunks.reduce((n, b) => n + b.length, 0) > max) throw new AppError("INPUT_TOO_LARGE"); }
  }
  const buffer = Buffer.concat(chunks);
  if (!buffer.length) throw new AppError("INVALID_INPUT");
  if (buffer.length > max) throw new AppError("INPUT_TOO_LARGE");
  const detected = detectMedia(buffer);
  if (!detected || detected.kind !== kind) throw new AppError("UNSUPPORTED_MEDIA");
  return { buffer, detected };
}
