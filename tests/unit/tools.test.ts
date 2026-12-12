import { describe, expect, it } from "vitest";
import { splitReviews, ReviewsResultSchema } from "@/lib/reviews";
import { guardDiscount, BundlesResultSchema } from "@/lib/bundles";
import { shareHeadline } from "@/lib/share-text";
import { computeXray } from "@/lib/xray";
import { SAMPLE_PROFILE } from "@/lib/profile";
import reviewsAi from "../fixtures/reviews-ai.json";
import bundlesAi from "../fixtures/bundles-ai.json";

describe("splitReviews", () => {
  it("splits by blank lines and joins wrapped lines", () => {
    expect(splitReviews("Первый\nпродолжение\n\nВторой\r\n\r\nТретий")).toEqual(["Первый продолжение", "Второй", "Третий"]);
  });
  it("splits by lines when there are no blank lines", () => {
    expect(splitReviews("а\nб\nв")).toEqual(["а", "б", "в"]);
  });
  it("returns nothing for blank input", () => {
    expect(splitReviews("   \n\n  ")).toEqual([]);
  });
});

describe("guardDiscount: bundle discount is at most half the margin", () => {
  const b = (regularPrice: number, bundlePrice: number) => ({ regularPrice, bundlePrice, saving: regularPrice - bundlePrice, name: "x" });

  it("keeps an allowed discount", () => {
    expect(guardDiscount(b(2400, 2240), 15)).toMatchObject({ bundlePrice: 2240, saving: 160 }); // 6.7% ≤ 7.5%
  });
  it("raises a too-deep discount to the floor, rounded up to 10 ₽", () => {
    const g = guardDiscount(b(2400, 1800), 15); // 25% asked, 7.5% allowed → 2220
    expect(g.bundlePrice).toBe(2220);
    expect(g.saving).toBe(180);
    expect(g.saving / g.regularPrice).toBeLessThanOrEqual(0.075);
  });
  it("never sells above the regular price", () => {
    expect(guardDiscount(b(1000, 1500), 40).bundlePrice).toBe(1000);
  });
  it("uses the real price-list sum when the model inflates the regular price", () => {
    const detected = [{ name: "Маникюр", price: 1800 }, { name: "Парафин для рук", price: 600 }];
    const g = guardDiscount({ items: ["маникюр", "Парафин для рук"], regularPrice: 3200, bundlePrice: 2500, saving: 700 }, 40, detected);
    expect(g.regularPrice).toBe(2400);
    expect(g.bundlePrice).toBe(2400); // 2500 would cost more than buying separately
    expect(g.saving).toBe(0);
  });
  it("recomputes saving even if the model got it wrong", () => {
    expect(guardDiscount({ regularPrice: 3000, bundlePrice: 2800, saving: 999 }, 50).saving).toBe(200);
  });
});

describe("live AI answers match the schemas the UI renders", () => {
  it("reviews", () => {
    expect(ReviewsResultSchema.safeParse(reviewsAi.result).success).toBe(true);
  });
  it("bundles", () => {
    const r = BundlesResultSchema.safeParse(bundlesAi.result);
    expect(r.success).toBe(true);
    for (const x of bundlesAi.result.bundles) expect(x.saving).toBe(x.regularPrice - x.bundlePrice);
  });
});

describe("shareHeadline", () => {
  it("shows the headline gain for an X-ray share", () => {
    const h = shareHeadline({ tool: "xray", payload: { name: "Лаванда", xray: computeXray(SAMPLE_PROFILE) } });
    expect(h.big.replace(/ | /g, " ")).toBe("+196 830 ₽");
    expect(h.line).toContain("Лаванда");
  });
  it("has a default for a missing share", () => {
    expect(shareHeadline(null).big).toBe("3 минуты");
  });
});
