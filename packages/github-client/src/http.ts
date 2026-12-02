export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface HttpOptions {
  fetch?: FetchLike;
  /** Personal or app token. Optional: public endpoints work without it, with lower limits. */
  token?: string | undefined;
  userAgent?: string;
  maxAttempts?: number;
  /** Upper bound for a single wait, so a request never hangs for an hour. */
  maxWaitMs?: number;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}

export class GitHubHttpError extends Error {
  constructor(
    readonly status: number,
    readonly url: string,
    readonly body: string,
  ) {
    super(`GitHub request failed with HTTP ${status}: ${url}`);
    this.name = "GitHubHttpError";
  }
}

export class GitHubRateLimitError extends GitHubHttpError {
  constructor(
    status: number,
    url: string,
    body: string,
    readonly resetAt: Date | null,
  ) {
    super(status, url, body);
    this.name = "GitHubRateLimitError";
  }
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function isRateLimited(response: Response): boolean {
  return response.status === 429 || (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0");
}

/** How long to wait before retrying, or null when the response is not retryable. */
export function retryDelayMs(response: Response, attempt: number, now: number): number | null {
  const retryAfter = response.headers.get("retry-after");
  if (retryAfter !== null) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  }
  if (isRateLimited(response)) {
    const reset = Number(response.headers.get("x-ratelimit-reset"));
    if (Number.isFinite(reset) && reset > 0) return Math.max(0, reset * 1000 - now);
    return 2 ** attempt * 1000;
  }
  if (response.status >= 500) return 2 ** attempt * 500;
  return null;
}

export class HttpClient {
  private readonly fetchImpl: FetchLike;
  private readonly token: string | undefined;
  private readonly userAgent: string;
  private readonly maxAttempts: number;
  private readonly maxWaitMs: number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly now: () => number;

  constructor(options: HttpOptions = {}) {
    this.fetchImpl = options.fetch ?? ((input, init) => fetch(input, init));
    this.token = options.token;
    this.userAgent = options.userAgent ?? "devquest";
    this.maxAttempts = options.maxAttempts ?? 3;
    this.maxWaitMs = options.maxWaitMs ?? 60_000;
    this.sleep = options.sleep ?? defaultSleep;
    this.now = options.now ?? Date.now;
  }

  async requestText(url: string, accept: string): Promise<string> {
    const response = await this.send(url, accept);
    return response.text();
  }

  async requestJson<T>(url: string): Promise<T> {
    const response = await this.send(url, "application/vnd.github+json");
    return (await response.json()) as T;
  }

  private async send(url: string, accept: string): Promise<Response> {
    const headers: Record<string, string> = {
      Accept: accept,
      "User-Agent": this.userAgent,
      "X-GitHub-Api-Version": "2022-11-28",
    };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;

    for (let attempt = 1; ; attempt++) {
      const response = await this.fetchImpl(url, { headers });
      if (response.ok) return response;

      const delay = retryDelayMs(response, attempt, this.now());
      const body = await response.text();
      if (delay === null || attempt >= this.maxAttempts || delay > this.maxWaitMs) {
        if (isRateLimited(response)) {
          const reset = Number(response.headers.get("x-ratelimit-reset"));
          const resetAt = Number.isFinite(reset) && reset > 0 ? new Date(reset * 1000) : null;
          throw new GitHubRateLimitError(response.status, url, body, resetAt);
        }
        throw new GitHubHttpError(response.status, url, body);
      }
      await this.sleep(delay);
    }
  }
}
