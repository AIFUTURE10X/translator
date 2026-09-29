import type { VercelResponse } from "./vercel";

export type ErrorCode = "UNAUTHENTICATED" | "RATE_LIMITED" | "INPUT_TOO_LARGE" | "UNSUPPORTED_MEDIA" | "UNSUPPORTED_LANGUAGE" | "INVALID_INPUT" | "CONTENT_BLOCKED" | "PROVIDER_BUSY" | "SERVICE_PAUSED" | "INTERNAL";

const statuses: Record<ErrorCode, number> = {
  UNAUTHENTICATED: 401, RATE_LIMITED: 429, INPUT_TOO_LARGE: 413, UNSUPPORTED_MEDIA: 415,
  UNSUPPORTED_LANGUAGE: 400, INVALID_INPUT: 400, CONTENT_BLOCKED: 422, PROVIDER_BUSY: 503,
  SERVICE_PAUSED: 503, INTERNAL: 500,
};
const messages: Record<ErrorCode, string> = {
  UNAUTHENTICATED: "Please unlock the translator to continue.", RATE_LIMITED: "Too many requests. Please try again shortly.",
  INPUT_TOO_LARGE: "This input is too large. Please shorten it and try again.", UNSUPPORTED_MEDIA: "This file or option is not supported.",
  UNSUPPORTED_LANGUAGE: "Please choose a supported language.", INVALID_INPUT: "Please check your input and try again.",
  CONTENT_BLOCKED: "This request could not be processed. Please try different content.", PROVIDER_BUSY: "The service is temporarily unavailable. Please try again.",
  SERVICE_PAUSED: "The service is temporarily paused. Please try again later.", INTERNAL: "Something went wrong. Please try again.",
};

export class AppError extends Error {
  constructor(public readonly code: ErrorCode, public readonly options: { retryAfterSec?: number; statusCode?: number } = {}) { super(code); }
  get statusCode(): number { return this.options.statusCode || statuses[this.code]; }
}

export function sendError(res: VercelResponse, code: ErrorCode, requestId: string, extraHeaders: Record<string, string> = {}, statusCode = statuses[code]) {
  res.setHeader("x-request-id", requestId);
  for (const [name, value] of Object.entries(extraHeaders)) res.setHeader(name, value);
  res.status(statusCode).json({ ok: false, error: { code, message: messages[code] }, requestId });
}

export function toAppError(err: unknown): AppError {
  return err instanceof AppError ? err : new AppError("INTERNAL");
}
