import type { EarnedAchievement } from "@devquest/shared";

/**
 * GitHub has no API for profile achievements. The only public source is the
 * achievements tab of the profile page, so this parser reads that HTML.
 * It is deliberately small and defensive: if GitHub changes the markup, it
 * returns fewer items instead of throwing, and the UI shows the gap.
 */
export function parseAchievementsPage(html: string): EarnedAchievement[] {
  const results: EarnedAchievement[] = [];
  const seen = new Set<string>();
  const cardPattern = /data-achievement-slug="([a-z0-9-]+)"([\s\S]*?)<\/summary>/g;

  for (const match of html.matchAll(cardPattern)) {
    const slug = match[1] as string;
    if (seen.has(slug)) continue;
    seen.add(slug);
    const inner = match[2] ?? "";
    const image = /<img[^>]*\ssrc="(https:\/\/[^"]+)"/.exec(inner);
    const tier = /achievement-tier-label[^>]*>\s*x(\d)/.exec(inner);
    const tierNumber = tier ? Number(tier[1]) : 1;
    results.push({
      slug,
      tier: Math.min(4, Math.max(1, tierNumber)),
      imageUrl: image ? (image[1] as string) : null,
    });
  }
  return results;
}
