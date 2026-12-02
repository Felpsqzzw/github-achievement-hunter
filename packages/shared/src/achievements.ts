import { z } from "zod";

/**
 * Availability of an achievement today.
 * - available: can still be earned by any user
 * - historical: was granted for a past event and can no longer be earned
 * - unavailable: announced or seen before, but not currently granted
 */
export const AchievementStatus = z.enum(["available", "historical", "unavailable"]);
export type AchievementStatus = z.infer<typeof AchievementStatus>;

/**
 * How progress toward the next tier can be measured.
 * - api: a public GitHub API exposes a number we can compare with the thresholds
 * - manual: no reliable public signal exists; the UI must say "verificação manual necessária"
 */
export const ProgressSource = z.enum(["api", "manual"]);
export type ProgressSource = z.infer<typeof ProgressSource>;

export const TierThresholds = z.tuple([z.number(), z.number(), z.number(), z.number()]);

export const AchievementCatalogEntry = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  status: AchievementStatus,
  description: z.string(),
  /** Criteria GitHub states in its own docs, when it states any. */
  officialCriteria: z.string().nullable(),
  /** Criteria observed by the community. Not guaranteed by GitHub. */
  communityCriteria: z.string(),
  /** Thresholds for base, bronze, silver and gold. Null when the badge has no tiers. */
  tiers: TierThresholds.nullable(),
  progressSource: ProgressSource,
  unit: z.string().nullable(),
});
export type AchievementCatalogEntry = z.infer<typeof AchievementCatalogEntry>;

export const EarnedAchievement = z.object({
  slug: z.string(),
  /** 1 = base, 2 = bronze, 3 = silver, 4 = gold. */
  tier: z.number().int().min(1).max(4),
  imageUrl: z.string().url().nullable(),
});
export type EarnedAchievement = z.infer<typeof EarnedAchievement>;

export const TIER_NAMES = ["Base", "Bronze", "Prata", "Ouro"] as const;
export type TierName = (typeof TIER_NAMES)[number];

export function tierName(tier: number): TierName {
  const name = TIER_NAMES[tier - 1];
  if (!name) throw new RangeError(`Tier must be between 1 and 4, got ${tier}`);
  return name;
}

export const ACHIEVEMENT_CATALOG: readonly AchievementCatalogEntry[] = [
  {
    slug: "pull-shark",
    name: "Pull Shark",
    status: "available",
    description: "Pull requests que você abriu e foram mesclados.",
    officialCriteria: "Opened pull requests that have been merged.",
    communityCriteria: "Níveis observados em 2, 16, 128 e 1024 PRs mesclados.",
    tiers: [2, 16, 128, 1024],
    progressSource: "api",
    unit: "PRs mesclados",
  },
  {
    slug: "pair-extraordinaire",
    name: "Pair Extraordinaire",
    status: "available",
    description: "Commits em coautoria dentro de pull requests mesclados.",
    officialCriteria: "Coauthored in a merged pull request.",
    communityCriteria: "Níveis observados em 1, 10, 24 e 48 PRs em coautoria.",
    tiers: [1, 10, 24, 48],
    progressSource: "manual",
    unit: "PRs em coautoria",
  },
  {
    slug: "galaxy-brain",
    name: "Galaxy Brain",
    status: "available",
    description: "Respostas aceitas em GitHub Discussions.",
    officialCriteria: "Answered a discussion and the answer was accepted.",
    communityCriteria: "Níveis observados em 2, 8, 16 e 32 respostas aceitas.",
    tiers: [2, 8, 16, 32],
    progressSource: "manual",
    unit: "respostas aceitas",
  },
  {
    slug: "starstruck",
    name: "Starstruck",
    status: "available",
    description: "Um repositório seu recebeu estrelas.",
    officialCriteria: "Created a repository that has many stars.",
    communityCriteria: "Níveis observados em 16, 128, 512 e 4096 estrelas em um único repositório.",
    tiers: [16, 128, 512, 4096],
    progressSource: "api",
    unit: "estrelas no repo mais popular",
  },
  {
    slug: "quickdraw",
    name: "Quickdraw",
    status: "available",
    description: "Fechou uma issue ou PR em até 5 minutos após a abertura.",
    officialCriteria: "Closed an issue or pull request within 5 minutes of opening.",
    communityCriteria: "Sem níveis.",
    tiers: null,
    progressSource: "manual",
    unit: null,
  },
  {
    slug: "yolo",
    name: "YOLO",
    status: "available",
    description: "Mesclou um pull request sem code review.",
    officialCriteria: "Merged a pull request without code review.",
    communityCriteria: "Sem níveis. Relatos indicam que é preciso haver um review pedido e não feito.",
    tiers: null,
    progressSource: "manual",
    unit: null,
  },
  {
    slug: "public-sponsor",
    name: "Public Sponsor",
    status: "available",
    description: "Patrocina publicamente alguém pelo GitHub Sponsors.",
    officialCriteria: "Sponsored an open source contributor through GitHub Sponsors.",
    communityCriteria: "Sem níveis. Envolve pagamento.",
    tiers: null,
    progressSource: "manual",
    unit: null,
  },
  {
    slug: "arctic-code-vault-contributor",
    name: "Arctic Code Vault Contributor",
    status: "historical",
    description: "Código em repositórios arquivados no GitHub Archive Program em 2020.",
    officialCriteria: "Contributed code to repositories in the 2020 GitHub Archive Program.",
    communityCriteria: "Concedida uma única vez em 2020.",
    tiers: null,
    progressSource: "manual",
    unit: null,
  },
  {
    slug: "mars-2020-contributor",
    name: "Mars 2020 Contributor",
    status: "historical",
    description: "Contribuiu para projetos usados na missão Mars 2020 Helicopter.",
    officialCriteria: "Contributed code to repositories used in the Mars 2020 Helicopter Mission.",
    communityCriteria: "Concedida uma única vez.",
    tiers: null,
    progressSource: "manual",
    unit: null,
  },
  {
    slug: "heart-on-your-sleeve",
    name: "Heart On Your Sleeve",
    status: "unavailable",
    description: "Reagiu com ❤️ em algo no GitHub.",
    officialCriteria: null,
    communityCriteria: "Vista em testes do GitHub, não é concedida atualmente.",
    tiers: null,
    progressSource: "manual",
    unit: null,
  },
  {
    slug: "open-sourcerer",
    name: "Open Sourcerer",
    status: "unavailable",
    description: "PRs mesclados em vários repositórios públicos.",
    officialCriteria: null,
    communityCriteria: "Vista em testes do GitHub, não é concedida atualmente.",
    tiers: null,
    progressSource: "manual",
    unit: null,
  },
];

export function findAchievement(slug: string): AchievementCatalogEntry | undefined {
  return ACHIEVEMENT_CATALOG.find((entry) => entry.slug === slug);
}

export interface TierProgress {
  /** Tier the user has now (0 when not earned). */
  currentTier: number;
  /** Next tier to reach, or null when gold or the badge has no tiers. */
  nextTier: number | null;
  /** Count needed to reach the next tier. */
  nextThreshold: number | null;
  /** 0..1 progress from the current tier threshold to the next one. */
  ratio: number | null;
}

/**
 * Computes progress toward the next tier from a measured count.
 * The earned tier, when known from the profile page, wins over the count:
 * the count may miss private or older activity that GitHub did credit.
 */
export function tierProgress(
  entry: AchievementCatalogEntry,
  measured: number | null,
  earnedTier: number,
): TierProgress {
  if (!entry.tiers) {
    return { currentTier: earnedTier, nextTier: null, nextThreshold: null, ratio: null };
  }
  const fromCount = measured === null ? 0 : entry.tiers.filter((threshold) => measured >= threshold).length;
  const currentTier = Math.max(earnedTier, fromCount);
  if (currentTier >= 4) {
    return { currentTier: 4, nextTier: null, nextThreshold: null, ratio: 1 };
  }
  const nextThreshold = entry.tiers[currentTier] as number;
  const floor = currentTier === 0 ? 0 : (entry.tiers[currentTier - 1] as number);
  const ratio = measured === null ? null : Math.min(1, Math.max(0, (measured - floor) / (nextThreshold - floor)));
  return { currentTier, nextTier: currentTier + 1, nextThreshold, ratio };
}
