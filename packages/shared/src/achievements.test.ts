import { describe, expect, it } from "vitest";
import {
  ACHIEVEMENT_CATALOG,
  AchievementCatalogEntry,
  findAchievement,
  tierName,
  tierProgress,
} from "./achievements";

function mustFind(slug: string): AchievementCatalogEntry {
  const entry = findAchievement(slug);
  if (!entry) throw new Error(`Missing catalog entry ${slug}`);
  return entry;
}

const pullShark = mustFind("pull-shark");
const quickdraw = mustFind("quickdraw");

describe("achievement catalog", () => {
  it("validates every entry against the schema", () => {
    for (const entry of ACHIEVEMENT_CATALOG) {
      expect(() => AchievementCatalogEntry.parse(entry)).not.toThrow();
    }
  });

  it("has unique slugs", () => {
    const slugs = ACHIEVEMENT_CATALOG.map((entry) => entry.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("keeps tier thresholds strictly increasing", () => {
    for (const entry of ACHIEVEMENT_CATALOG) {
      if (!entry.tiers) continue;
      const sorted = [...entry.tiers].sort((a, b) => a - b);
      expect(entry.tiers).toEqual(sorted);
      expect(new Set(entry.tiers).size).toBe(4);
    }
  });

  it("marks tierless badges with no unit", () => {
    for (const entry of ACHIEVEMENT_CATALOG) {
      if (!entry.tiers) expect(entry.unit).toBeNull();
    }
  });

  it("returns undefined for unknown slugs", () => {
    expect(findAchievement("does-not-exist")).toBeUndefined();
  });
});

describe("tierName", () => {
  it("maps 1..4 to Portuguese tier names", () => {
    expect([1, 2, 3, 4].map(tierName)).toEqual(["Base", "Bronze", "Prata", "Ouro"]);
  });

  it("rejects out-of-range tiers", () => {
    expect(() => tierName(0)).toThrow(RangeError);
    expect(() => tierName(5)).toThrow(RangeError);
  });
});

describe("tierProgress", () => {
  it("starts at tier 0 with nothing earned", () => {
    expect(tierProgress(pullShark, 0, 0)).toEqual({ currentTier: 0, nextTier: 1, nextThreshold: 2, ratio: 0 });
  });

  it("derives the tier from the measured count", () => {
    const progress = tierProgress(pullShark, 20, 0);
    expect(progress.currentTier).toBe(2);
    expect(progress.nextThreshold).toBe(128);
    expect(progress.ratio).toBeCloseTo((20 - 16) / (128 - 16));
  });

  it("prefers the earned tier when the count is lower", () => {
    const progress = tierProgress(pullShark, 1, 2);
    expect(progress.currentTier).toBe(2);
    expect(progress.ratio).toBe(0);
  });

  it("returns a null ratio when the count is unknown", () => {
    expect(tierProgress(pullShark, null, 1)).toEqual({ currentTier: 1, nextTier: 2, nextThreshold: 16, ratio: null });
  });

  it("stops at gold", () => {
    expect(tierProgress(pullShark, 5000, 0)).toEqual({ currentTier: 4, nextTier: null, nextThreshold: null, ratio: 1 });
  });

  it("has no next tier for tierless badges", () => {
    expect(tierProgress(quickdraw, null, 1)).toEqual({ currentTier: 1, nextTier: null, nextThreshold: null, ratio: null });
  });
});
