import { z } from "zod";
import type { EarnedAchievement } from "@devquest/shared";
import { parseAchievementsPage } from "./achievements-page";
import { HttpClient, type HttpOptions } from "./http";

const API_ROOT = "https://api.github.com";
const WEB_ROOT = "https://github.com";

/** GitHub logins: 1-39 chars, alphanumeric or single hyphens, not starting/ending with a hyphen. */
export const GitHubLogin = z
  .string()
  .min(1)
  .max(39)
  .regex(/^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9]))*$/, "Login do GitHub inválido");

const UserSchema = z.object({
  login: z.string(),
  name: z.string().nullable(),
  avatar_url: z.string(),
  html_url: z.string(),
  public_repos: z.number(),
  followers: z.number(),
});
export type GitHubUser = z.infer<typeof UserSchema>;

const RepoSchema = z.object({
  name: z.string(),
  full_name: z.string(),
  fork: z.boolean(),
  stargazers_count: z.number(),
  html_url: z.string(),
});
export type GitHubRepo = z.infer<typeof RepoSchema>;

const SearchCountSchema = z.object({ total_count: z.number() });

export class GitHubClient {
  private readonly http: HttpClient;

  constructor(options: HttpOptions = {}) {
    this.http = new HttpClient(options);
  }

  async getUser(login: string): Promise<GitHubUser> {
    const safe = GitHubLogin.parse(login);
    return UserSchema.parse(await this.http.requestJson(`${API_ROOT}/users/${safe}`));
  }

  /** Public, non-fork repositories owned by the user, following pagination. */
  async listOwnedRepos(login: string, maxPages = 10): Promise<GitHubRepo[]> {
    const safe = GitHubLogin.parse(login);
    const repos: GitHubRepo[] = [];
    for (let page = 1; page <= maxPages; page++) {
      const batch = z
        .array(RepoSchema)
        .parse(await this.http.requestJson(`${API_ROOT}/users/${safe}/repos?type=owner&per_page=100&page=${page}`));
      repos.push(...batch.filter((repo) => !repo.fork));
      if (batch.length < 100) break;
    }
    return repos;
  }

  /** Merged pull requests authored by the user, across all public repositories. */
  async countMergedPullRequests(login: string): Promise<number> {
    const safe = GitHubLogin.parse(login);
    const query = encodeURIComponent(`is:pr is:merged author:${safe}`);
    const result = SearchCountSchema.parse(await this.http.requestJson(`${API_ROOT}/search/issues?q=${query}&per_page=1`));
    return result.total_count;
  }

  async getEarnedAchievements(login: string): Promise<EarnedAchievement[]> {
    const safe = GitHubLogin.parse(login);
    const html = await this.http.requestText(`${WEB_ROOT}/${safe}?tab=achievements`, "text/html");
    return parseAchievementsPage(html);
  }
}
