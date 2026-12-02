import { describe, expect, it } from "vitest";
import { parseAchievementsPage } from "./achievements-page";

// Trimmed from the real markup of github.com/<login>?tab=achievements (Dec 2026).
const card = (slug: string, image: string, tierLabel = "") => `
<details class="js-achievement-card-details" data-achievement-slug="${slug}">
  <summary class="achievement-card" role="button">
    <img src="${image}" width="90" alt="Achievement: ${slug}" class="achievement-badge-card">
    <div class="d-flex"><h3 class="f4 ws-normal">${slug}</h3>${tierLabel}</div>
  </summary>
  <details-dialog src="/users/x/achievements/${slug}/detail"></details-dialog>
</details>`;

describe("parseAchievementsPage", () => {
  it("reads slug, image and base tier", () => {
    const html = card("quickdraw", "https://github.githubassets.com/assets/quickdraw-default-39c6aec8ff89.png");
    expect(parseAchievementsPage(html)).toEqual([
      {
        slug: "quickdraw",
        tier: 1,
        imageUrl: "https://github.githubassets.com/assets/quickdraw-default-39c6aec8ff89.png",
      },
    ]);
  });

  it("reads the tier label", () => {
    const label = '<span class="Label achievement-tier-label achievement-tier-label--gold">x4</span>';
    const html = card("pull-shark", "https://github.githubassets.com/assets/pull-shark.png", label);
    expect(parseAchievementsPage(html)[0]?.tier).toBe(4);
  });

  it("clamps unexpected tier numbers", () => {
    const label = '<span class="achievement-tier-label">x9</span>';
    expect(parseAchievementsPage(card("pull-shark", "https://x.test/a.png", label))[0]?.tier).toBe(4);
  });

  it("ignores duplicated cards (the page renders each badge more than once)", () => {
    const html = card("yolo", "https://x.test/y.png") + card("yolo", "https://x.test/y.png");
    expect(parseAchievementsPage(html)).toHaveLength(1);
  });

  it("returns null image when the card has none", () => {
    const html = '<details data-achievement-slug="galaxy-brain"><summary>no image</summary></details>';
    expect(parseAchievementsPage(html)).toEqual([{ slug: "galaxy-brain", tier: 1, imageUrl: null }]);
  });

  it("returns an empty list for a profile without achievements", () => {
    expect(parseAchievementsPage("<html><body>No achievements</body></html>")).toEqual([]);
  });
});
