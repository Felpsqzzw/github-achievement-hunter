import "server-only";
import { GitHubClient } from "@devquest/github-client";
import { TtlCache } from "./cache";
import { type AchievementReport, buildAchievementReport } from "./tracker";

const TEN_MINUTES = 10 * 60 * 1000;

// One client and one cache per server instance.
const client = new GitHubClient({
  token: process.env.GITHUB_TOKEN || undefined,
  userAgent: "devquest-achievement-tracker",
});
const cache = new TtlCache<AchievementReport>(TEN_MINUTES);

export function getReport(login: string): Promise<AchievementReport> {
  return cache.getOrLoad(login.toLowerCase(), () => buildAchievementReport(client, login));
}
