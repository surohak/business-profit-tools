import { describe, expect, it } from "vitest";
import { computeXray, formatRub } from "@/lib/xray";
import { fallbackPlan, PlanSchema } from "@/lib/xray-plan";
import { SAMPLE_PROFILE, ProfileSchema, type Profile } from "@/lib/profile";
import { NICHES } from "@/lib/niches";

const nbsp = (s: string) => s.replace(/ | /g, " ");

describe("computeXray: sample salon", () => {
  const x = computeXray(SAMPLE_PROFILE);

  it("matches the hand calculation", () => {
    // 180 leads × 45% = 81 clients; 2400 × (1 + 0.35 × 5) = 6600 ₽ a year each
    expect(x.newClients).toBe(81);
    expect(x.revenue).toBe(534_600);
    expect(x.profit).toBe(240_570); // × 45% margin
  });

  it("sorts levers by gain and picks the top two for the headline", () => {
    const gains = x.levers.map((l) => l.gain);
    expect([...gains].sort((a, b) => b - a)).toEqual(gains);
    expect(x.levers[0].id).toBe("returnRate");
    expect(x.levers[1].id).toBe("conversion");
    // two levers together are worth more than the sum (they multiply)
    expect(x.focusGain).toBeGreaterThan(x.levers[0].gain + x.levers[1].gain);
    expect(x.totalGain).toBeGreaterThanOrEqual(x.focusGain);
  });

  it("gives zero gain when a lever is already at or above target", () => {
    const y = computeXray({ ...SAMPLE_PROFILE, referralShare: 80 });
    const ref = y.levers.find((l) => l.id === "referrals")!;
    expect(ref.target).toBe(80);
    expect(ref.gain).toBe(0);
  });

  it("custom targets change the result", () => {
    const y = computeXray(SAMPLE_PROFILE, { returnRate: 80 });
    expect(y.levers.find((l) => l.id === "returnRate")!.gain).toBeGreaterThan(x.levers.find((l) => l.id === "returnRate")!.gain);
  });
});

describe("computeXray: edge inputs never produce NaN or Infinity", () => {
  const base: Profile = { ...SAMPLE_PROFILE };
  const cases: [string, Partial<Profile>][] = [
    ["zero leads", { leads: 0 }],
    ["zero conversion", { conversion: 0 }],
    ["zero check", { avgCheck: 0 }],
    ["frequency 1", { frequency: 1 }],
    ["margin 1%", { margin: 1 }],
    ["margin 100%", { margin: 100 }],
    ["referrals 95% (max)", { referralShare: 95 }],
    ["everything at max", { leads: 1_000_000, conversion: 100, avgCheck: 10_000_000, returnRate: 100, frequency: 365, margin: 100, referralShare: 95 }],
  ];
  for (const [name, patch] of cases) {
    it(name, () => {
      const p = ProfileSchema.parse({ ...base, ...patch });
      const x = computeXray(p);
      for (const v of [x.newClients, x.revenue, x.profit, x.totalGain, x.focusGain, ...x.levers.map((l) => l.gain)]) {
        expect(Number.isFinite(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
      }
    });
  }

  it("every niche has benchmarks and gives a result", () => {
    for (const n of NICHES) {
      const x = computeXray({ ...SAMPLE_PROFILE, niche: n.id });
      expect(x.levers).toHaveLength(5);
      expect(Number.isFinite(x.focusGain)).toBe(true);
    }
  });
});

describe("fallbackPlan", () => {
  it("is a valid plan with three actions for the top levers", () => {
    const x = computeXray(SAMPLE_PROFILE);
    const plan = fallbackPlan(x.levers);
    expect(PlanSchema.safeParse(plan).success).toBe(true);
    expect(plan.actions.map((a) => a.lever)).toEqual(["returnRate", "conversion", "frequency"]);
    expect(plan.actions[0].why).toContain("35%"); // no space before %
    expect(plan.actions[2].why).toContain("6 раз в год");
  });

  it("still returns actions when nothing can grow", () => {
    const x = computeXray({ ...SAMPLE_PROFILE, conversion: 100, returnRate: 100, frequency: 365, referralShare: 95 }, { checkUplift: 0 });
    expect(fallbackPlan(x.levers).actions.length).toBeGreaterThan(0);
  });
});

describe("ProfileSchema bounds", () => {
  it.each([
    ["conversion over 100", { conversion: 150 }],
    ["negative leads", { leads: -1 }],
    ["frequency below 1", { frequency: 0 }],
    ["margin 0", { margin: 0 }],
    ["referrals over 95", { referralShare: 96 }],
    ["unknown niche", { niche: "bank" }],
  ])("rejects %s", (_, patch) => {
    expect(ProfileSchema.safeParse({ ...SAMPLE_PROFILE, ...patch }).success).toBe(false);
  });
});

describe("formatRub", () => {
  it("formats with Russian thousands separators and ₽", () => {
    expect(nbsp(formatRub(65_610))).toBe("65 610 ₽");
    expect(nbsp(formatRub(1234.6))).toBe("1 235 ₽");
  });
});

describe("review findings stay fixed", () => {
  it("a higher referral target never gives less profit (no cliff at 95%)", () => {
    const gain = (t: number) => computeXray(SAMPLE_PROFILE, { referralShare: t }).levers.find((l) => l.id === "referrals")!.gain;
    expect(gain(95)).toBeGreaterThanOrEqual(gain(94));
    expect(gain(80)).toBeLessThan(1_000_000); // capped, not ×20
  });

  it("Russian plural for purchases per year", async () => {
    const { timesPerYear, formatLeverValue } = await import("@/lib/xray");
    expect(timesPerYear(1)).toBe("1 раз в год");
    expect(timesPerYear(3)).toBe("3 раза в год");
    expect(timesPerYear(6)).toBe("6 раз в год");
    expect(timesPerYear(12)).toBe("12 раз в год");
    expect(timesPerYear(22)).toBe("22 раза в год");
    expect(timesPerYear(1.5)).toBe("1,5 раза в год");
    expect(formatLeverValue(45.5, "%")).toBe("45,5%");
  });
});
