import { GitHubHttpError, GitHubRateLimitError } from "@devquest/github-client";
import { ZodError } from "zod";

export interface ApiError {
  status: number;
  code: "invalid_login" | "not_found" | "rate_limited" | "upstream_error";
  message: string;
  retryAfterSeconds?: number;
}

/** Maps any failure to a safe, user-facing error. Never leaks upstream bodies. */
export function toApiError(error: unknown, now: () => number = Date.now): ApiError {
  if (error instanceof ZodError) {
    return { status: 400, code: "invalid_login", message: "Login do GitHub inválido." };
  }
  if (error instanceof GitHubRateLimitError) {
    const retryAfterSeconds = error.resetAt ? Math.max(1, Math.ceil((error.resetAt.getTime() - now()) / 1000)) : 60;
    return {
      status: 429,
      code: "rate_limited",
      message: "Limite da API do GitHub atingido. Tente de novo em instantes.",
      retryAfterSeconds,
    };
  }
  if (error instanceof GitHubHttpError && error.status === 404) {
    return { status: 404, code: "not_found", message: "Usuário não encontrado no GitHub." };
  }
  return { status: 502, code: "upstream_error", message: "Não foi possível consultar o GitHub agora." };
}
