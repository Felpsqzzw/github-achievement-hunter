import { describe, expect, it, vi } from "vitest";
import type { GitHubRepo } from "@devquest/github-client";
import { buildAchievementReport, type TrackerClient } from "./tracker";

const repo = (stars: number): GitHubRepo => ({
  name: `r${stars}`,
  full_name: `octo/r${stars}`,
  fork: false,
  stargazers_count: stars,
  html_url: "https://github.com/octo/r",
});

function fakeClient(overrides: Partial<TrackerClient> = {}): TrackerClient {
  return {
    getUser: vi.fn(async () => ({
      login: "octo",
      name: "Octo Cat",
      avatar_url: "https://a.test/a.png",
      html_url: "https://github.com/octo",
      public_repos: 2,
      followers: 1,
    })),
    getEarnedAchievements: vi.fn(async () => [
      { slug: "quickdraw", tier: 1, imageUrl: "https://x.test/q.png" },
      { slug: "pull-shark", tier: 2, imageUrl: "https://x.test/p.png" },
      { slug: "brand-new-badge", tier: 1, imageUrl: null },
    ]),
    countMergedPullRequests: vi.fn(async () => 20),
    listOwnedRepos: vi.fn(async () => [repo(3), repo(17)]),
    ...overrides,
  };
}

const fixedNow = () => new Date("2026-12-02T12:00:00Z");

describe("buildAchievementReport", () => {
  it("combines catalog, earned badges and measured counts", async () => {
    const report = await buildAchievementReport(fakeClient(), "octo", fixedNow);
    expect(report.login).toBe("octo");
    expect(report.generatedAt).toBe("2026-12-02T12:00:00.000Z");
    expect(report.warnings).toEqual([]);

    const pullShark = report.items.find((item) => item.slug === "pull-shark");
    expect(pullShark).toMatchObject({ earned: true, tier: 2, tierName: "Bronze", imageUrl: "https://x.test/p.png" });
    expect(pullShark?.progress).toMatchObject({ measured: 20, nextThreshold: 128, nextTierName: "Prata" });

    const quickdraw = report.items.find((item) => item.slug === "quickdraw");
    expect(quickdraw).toMatchObject({ earned: true, tier: 1, tierName: null });
  });

  it("marks a tier the count qualifies for but GitHub has not granted as pending", async () => {
    const report = await buildAchievementReport(fakeClient(), "octo", fixedNow);
    const starstruck = report.items.find((item) => item.slug === "starstruck");
    expect(starstruck).toMatchObject({ earned: false, tier: 0, tierName: null, pendingTierName: "Base" });
    expect(starstruck?.progress.measured).toBe(17);
  });

  it("has no pending tier when the profile already shows it", async () => {
    const report = await buildAchievementReport(fakeClient(), "octo", fixedNow);
    expect(report.items.find((item) => item.slug === "pull-shark")?.pendingTierName).toBeNull();
  });

  it("never reports a measurement for manual badges", async () => {
    const report = await buildAchievementReport(fakeClient(), "octo", fixedNow);
    const pair = report.items.find((item) => item.slug === "pair-extraordinaire");
    expect(pair?.progress).toMatchObject({ source: "manual", measured: null });
    expect(pair?.earned).toBe(false);
  });

  it("lists badges the catalog does not know", async () => {
    const report = await buildAchievementReport(fakeClient(), "octo", fixedNow);
    expect(report.unknownEarned.map((item) => item.slug)).toEqual(["brand-new-badge"]);
  });

  it("keeps going when one source fails and reports a warning", async () => {
    const client = fakeClient({
      countMergedPullRequests: vi.fn(async () => Promise.reject(new Error("search down"))),
    });
    const report = await buildAchievementReport(client, "octo", fixedNow);
    expect(report.warnings).toEqual(["PRs mesclados: search down"]);
    const pullShark = report.items.find((item) => item.slug === "pull-shark");
    expect(pullShark?.progress.measured).toBeNull();
    expect(pullShark?.tier).toBe(2);
  });

  it("propagates a missing user", async () => {
    const client = fakeClient({ getUser: vi.fn(async () => Promise.reject(new Error("404"))) });
    await expect(buildAchievementReport(client, "ghost", fixedNow)).rejects.toThrow("404");
  });
});
