import { describe, expect, it } from "vitest";
import { GitHubHttpError, GitHubLogin, GitHubRateLimitError } from "@devquest/github-client";
import { toApiError } from "./errors";

describe("toApiError", () => {
  it("maps validation errors to 400", () => {
    const result = GitHubLogin.safeParse("../x");
    expect(result.success).toBe(false);
    expect(toApiError(result.error)).toMatchObject({ status: 400, code: "invalid_login" });
  });

  it("maps rate limits to 429 with seconds until reset", () => {
    const error = new GitHubRateLimitError(403, "u", "", new Date(70_000));
    expect(toApiError(error, () => 10_000)).toMatchObject({ status: 429, retryAfterSeconds: 60 });
  });

  it("falls back to 60s when the reset time is unknown", () => {
    expect(toApiError(new GitHubRateLimitError(429, "u", "", null))).toMatchObject({ retryAfterSeconds: 60 });
  });

  it("maps 404 to not_found", () => {
    expect(toApiError(new GitHubHttpError(404, "u", "secret body"))).toEqual({
      status: 404,
      code: "not_found",
      message: "Usuário não encontrado no GitHub.",
    });
  });

  it("hides anything else behind a 502", () => {
    const result = toApiError(new Error("internal detail"));
    expect(result).toMatchObject({ status: 502, code: "upstream_error" });
    expect(JSON.stringify(result)).not.toContain("internal detail");
  });
});
