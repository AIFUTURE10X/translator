import { AppError } from "./errors";
import { SUPPORTED_LANGUAGES } from "./translate";

export function requireLanguage(code: unknown, options: { allowAuto: boolean }): asserts code is string {
  if (typeof code !== "string" || !SUPPORTED_LANGUAGES.some((language) => language.code === code) || (!options.allowAuto && code === "auto")) throw new AppError("UNSUPPORTED_LANGUAGE");
}
export function requireText(text: unknown, maxChars: number): asserts text is string {
  if (typeof text !== "string" || !text.length) throw new AppError("INVALID_INPUT");
  if (text.length > maxChars) throw new AppError("INPUT_TOO_LARGE");
}
export function requireVoice(voice: unknown): asserts voice is string | undefined {
  if (voice !== undefined && voice !== "" && voice !== "Kore" && voice !== "Puck") throw new AppError("UNSUPPORTED_MEDIA", { statusCode: 400 });
}
