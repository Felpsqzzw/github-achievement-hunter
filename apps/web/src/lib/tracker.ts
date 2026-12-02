import {
  ACHIEVEMENT_CATALOG,
  type AchievementCatalogEntry,
  type AchievementStatus,
  type EarnedAchievement,
  type ProgressSource,
  tierName,
  tierProgress,
} from "@devquest/shared";
import type { GitHubClient, GitHubRepo, GitHubUser } from "@devquest/github-client";

export type TrackerClient = Pick<
  GitHubClient,
  "getUser" | "getEarnedAchievements" | "countMergedPullRequests" | "listOwnedRepos"
>;

export interface AchievementReportItem {
  slug: string;
  name: string;
  status: AchievementStatus;
  description: string;
  officialCriteria: string | null;
  communityCriteria: string;
  /** Shown on the GitHub profile. */
  earned: boolean;
  /** Tier shown on the profile (0 when not earned). */
  tier: number;
  tierName: string | null;
  /**
   * Higher tier the measured count already qualifies for, while GitHub has not
   * granted it yet (GitHub updates badges with a delay). Null otherwise.
   */
  pendingTierName: string | null;
  imageUrl: string | null;
  progress: {
    source: ProgressSource;
    measured: number | null;
    unit: string | null;
    nextTierName: string | null;
    nextThreshold: number | null;
    ratio: number | null;
  };
}

export interface AchievementReport {
  login: string;
  name: string | null;
  avatarUrl: string;
  profileUrl: string;
  generatedAt: string;
  items: AchievementReportItem[];
  /** Badges found on the profile that the catalog does not know yet. */
  unknownEarned: EarnedAchievement[];
  /** Measurements that failed; the report is still returned without them. */
  warnings: string[];
}

function mostStarred(repos: GitHubRepo[]): number {
  return repos.reduce((max, repo) => Math.max(max, repo.stargazers_count), 0);
}

async function measure<T>(label: string, warnings: string[], run: () => Promise<T>): Promise<T | null> {
  try {
    return await run();
  } catch (error) {
    warnings.push(`${label}: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

function buildItem(
  entry: AchievementCatalogEntry,
  earned: EarnedAchievement | undefined,
  measured: number | null,
): AchievementReportItem {
  const earnedTier = earned?.tier ?? 0;
  const progress = tierProgress(entry, entry.progressSource === "api" ? measured : null, earnedTier);
  const hasTiers = entry.tiers !== null;
  return {
    slug: entry.slug,
    name: entry.name,
    status: entry.status,
    description: entry.description,
    officialCriteria: entry.officialCriteria,
    communityCriteria: entry.communityCriteria,
    earned: Boolean(earned),
    tier: earnedTier,
    tierName: earnedTier > 0 && hasTiers ? tierName(earnedTier) : null,
    pendingTierName: hasTiers && progress.currentTier > earnedTier ? tierName(progress.currentTier) : null,
    imageUrl: earned?.imageUrl ?? null,
    progress: {
      source: entry.progressSource,
      measured: entry.progressSource === "api" ? measured : null,
      unit: entry.unit,
      nextTierName: progress.nextTier ? tierName(progress.nextTier) : null,
      nextThreshold: progress.nextThreshold,
      ratio: progress.ratio,
    },
  };
}

export async function buildAchievementReport(
  client: TrackerClient,
  login: string,
  now: () => Date = () => new Date(),
): Promise<AchievementReport> {
  // The user lookup also validates that the account exists; let it throw.
  const user: GitHubUser = await client.getUser(login);
  const warnings: string[] = [];

  const [earnedList, mergedPrs, repos] = await Promise.all([
    measure("Conquistas do perfil", warnings, () => client.getEarnedAchievements(user.login)),
    measure("PRs mesclados", warnings, () => client.countMergedPullRequests(user.login)),
    measure("Repositórios", warnings, () => client.listOwnedRepos(user.login)),
  ]);

  const earned = new Map((earnedList ?? []).map((item) => [item.slug, item]));
  const measurements: Record<string, number | null> = {
    "pull-shark": mergedPrs,
    starstruck: repos ? mostStarred(repos) : null,
  };

  const items = ACHIEVEMENT_CATALOG.map((entry) =>
    buildItem(entry, earned.get(entry.slug), measurements[entry.slug] ?? null),
  );
  const known = new Set(ACHIEVEMENT_CATALOG.map((entry) => entry.slug));

  return {
    login: user.login,
    name: user.name,
    avatarUrl: user.avatar_url,
    profileUrl: user.html_url,
    generatedAt: now().toISOString(),
    items,
    unknownEarned: (earnedList ?? []).filter((item) => !known.has(item.slug)),
    warnings,
  };
}
