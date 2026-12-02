import { describe, expect, it, vi } from "vitest";
import { GitHubClient, GitHubLogin } from "./client";

const repo = (name: string, stars: number, fork = false) => ({
  name,
  full_name: `octo/${name}`,
  fork,
  stargazers_count: stars,
  html_url: `https://github.com/octo/${name}`,
});

function routed(routes: Record<string, () => Response>) {
  const calls: string[] = [];
  const fetchMock = vi.fn(async (url: string) => {
    calls.push(url);
    const key = Object.keys(routes).find((prefix) => url.startsWith(prefix));
    return key ? (routes[key] as () => Response)() : new Response("not found", { status: 404 });
  });
  return { client: new GitHubClient({ fetch: fetchMock, sleep: async () => undefined }), calls };
}

describe("GitHubLogin", () => {
  it.each(["octo", "Felpsqzzw", "a-b-c", "a1"])("accepts %s", (login) => {
    expect(GitHubLogin.safeParse(login).success).toBe(true);
  });

  it.each(["", "-octo", "octo-", "a--b", "a/b", "x".repeat(40), "../etc"])("rejects %s", (login) => {
    expect(GitHubLogin.safeParse(login).success).toBe(false);
  });
});

describe("GitHubClient", () => {
  it("fetches and validates a user", async () => {
    const { client } = routed({
      "https://api.github.com/users/octo": () =>
        Response.json({
          login: "octo",
          name: null,
          avatar_url: "https://a.test/a.png",
          html_url: "https://github.com/octo",
          public_repos: 2,
          followers: 5,
        }),
    });
    await expect(client.getUser("octo")).resolves.toMatchObject({ login: "octo", followers: 5 });
  });

  it("rejects an invalid login before any request", async () => {
    const { client, calls } = routed({});
    await expect(client.getUser("../admin")).rejects.toThrow();
    expect(calls).toHaveLength(0);
  });

  it("follows pagination and drops forks", async () => {
    const firstPage = Array.from({ length: 100 }, (_, i) => repo(`r${i}`, 1, i % 2 === 0));
    const { client, calls } = routed({
      "https://api.github.com/users/octo/repos?type=owner&per_page=100&page=1": () => Response.json(firstPage),
      "https://api.github.com/users/octo/repos?type=owner&per_page=100&page=2": () => Response.json([repo("last", 9)]),
    });
    const repos = await client.listOwnedRepos("octo");
    expect(repos).toHaveLength(51);
    expect(repos.every((r) => !r.fork)).toBe(true);
    expect(calls).toHaveLength(2);
  });

  it("counts merged pull requests through the search API", async () => {
    const { client, calls } = routed({
      "https://api.github.com/search/issues": () => Response.json({ total_count: 17, items: [] }),
    });
    await expect(client.countMergedPullRequests("octo")).resolves.toBe(17);
    expect(decodeURIComponent(calls[0] ?? "")).toContain("is:pr is:merged author:octo");
  });

  it("parses earned achievements from the profile page", async () => {
    const html =
      '<details data-achievement-slug="yolo"><summary><img src="https://x.test/yolo.png"></summary></details>';
    const { client } = routed({ "https://github.com/octo?tab=achievements": () => new Response(html) });
    await expect(client.getEarnedAchievements("octo")).resolves.toEqual([
      { slug: "yolo", tier: 1, imageUrl: "https://x.test/yolo.png" },
    ]);
  });
});
