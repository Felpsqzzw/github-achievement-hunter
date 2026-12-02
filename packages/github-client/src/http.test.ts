import { describe, expect, it, vi } from "vitest";
import { GitHubHttpError, GitHubRateLimitError, HttpClient, type HttpOptions, retryDelayMs } from "./http";

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });

function client(responses: Response[], extra: HttpOptions = {}) {
  const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => responses.shift() ?? json({}, 500));
  const sleep = vi.fn(async (_ms: number) => undefined);
  const http = new HttpClient({ fetch: fetchMock, sleep, now: () => 1_000_000, ...extra });
  return { http, fetchMock, sleep };
}

describe("retryDelayMs", () => {
  it("honours Retry-After seconds", () => {
    expect(retryDelayMs(json({}, 429, { "retry-after": "3" }), 1, 0)).toBe(3000);
  });

  it("waits until the rate-limit reset time", () => {
    const response = json({}, 403, { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1010" });
    expect(retryDelayMs(response, 1, 1_000_000)).toBe(10_000);
  });

  it("backs off exponentially on 429 without headers", () => {
    expect(retryDelayMs(json({}, 429), 2, 0)).toBe(4000);
  });

  it("backs off on server errors", () => {
    expect(retryDelayMs(json({}, 502), 1, 0)).toBe(1000);
  });

  it("does not retry client errors", () => {
    expect(retryDelayMs(json({}, 404), 1, 0)).toBeNull();
    expect(retryDelayMs(json({}, 403), 1, 0)).toBeNull();
  });
});

describe("HttpClient", () => {
  it("returns parsed JSON on success", async () => {
    const { http } = client([json({ ok: true })]);
    await expect(http.requestJson("https://api.github.com/x")).resolves.toEqual({ ok: true });
  });

  it("sends the token only when one is configured", async () => {
    const withToken = client([json({})], { token: "abc" });
    await withToken.http.requestJson("https://api.github.com/x");
    const init = withToken.fetchMock.mock.calls[0]?.[1];
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer abc");

    const anonymous = client([json({})]);
    await anonymous.http.requestJson("https://api.github.com/x");
    const anonInit = anonymous.fetchMock.mock.calls[0]?.[1];
    expect((anonInit?.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("retries server errors and then succeeds", async () => {
    const { http, sleep } = client([json({}, 503), json({ done: 1 })]);
    await expect(http.requestJson("https://api.github.com/x")).resolves.toEqual({ done: 1 });
    expect(sleep).toHaveBeenCalledWith(1000);
  });

  it("throws GitHubHttpError for non-retryable statuses", async () => {
    const { http } = client([new Response("missing", { status: 404 })]);
    await expect(http.requestText("https://github.com/x", "text/html")).rejects.toBeInstanceOf(GitHubHttpError);
  });

  it("throws GitHubRateLimitError after exhausting attempts", async () => {
    const limited = () => json({}, 403, { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1001" });
    const { http } = client([limited(), limited(), limited()]);
    const error = await http.requestJson("https://api.github.com/x").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GitHubRateLimitError);
    expect((error as GitHubRateLimitError).resetAt?.getTime()).toBe(1_001_000);
  });

  it("gives up instead of waiting longer than maxWaitMs", async () => {
    const { http, sleep } = client([json({}, 429, { "retry-after": "3600" })], { maxWaitMs: 1000 });
    await expect(http.requestJson("https://api.github.com/x")).rejects.toBeInstanceOf(GitHubRateLimitError);
    expect(sleep).not.toHaveBeenCalled();
  });
});
