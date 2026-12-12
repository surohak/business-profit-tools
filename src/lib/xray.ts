import { getNiche, type Benchmarks } from "./niches";
import type { Profile } from "./profile";
import type { ServiceId } from "./services";

// Profit X-ray model.
//
// New clients per month:      N = leads × conversion
// Revenue per new client/yr:  V = check × (1 + returnRate × (frequency − 1))
// Steady-state monthly revenue (12 overlapping monthly cohorts) = N × V
// Monthly profit = revenue × margin
//
// Referrals: if a share s of new clients comes by recommendation, raising it to
// s* at the same non-referral flow gives N × (1 − s) / (1 − s*) new clients.

export type LeverId = "conversion" | "check" | "returnRate" | "frequency" | "referrals";

export interface Lever {
  id: LeverId;
  title: string;
  current: number;
  target: number;
  unit: string;
  /** extra profit per month if only this lever reaches the target, ₽ */
  gain: number;
  services: ServiceId[];
}

export interface XrayResult {
  newClients: number;
  revenue: number;
  profit: number;
  levers: Lever[];
  /** extra profit per month if all levers reach their targets together, ₽ */
  totalGain: number;
  /** extra profit per month from the two biggest levers together, ₽ (the headline) */
  focusGain: number;
}

interface State {
  leads: number;
  conversion: number; // 0..1
  check: number;
  returnRate: number; // 0..1
  frequency: number;
  referralShare: number; // 0..1
  margin: number; // 0..1
}

/** Above this share the referral formula explodes (÷ (1 − s)); treat higher values as this. */
const REFERRAL_CAP = 0.8;

function monthlyProfit(s: State, baseReferral: number): number {
  const baseNew = s.leads * s.conversion;
  // keep the non-referral flow fixed, scale total new clients by referral share
  const from = Math.min(baseReferral, REFERRAL_CAP);
  const to = Math.max(from, Math.min(s.referralShare, REFERRAL_CAP));
  const newClients = (baseNew * (1 - from)) / (1 - to);
  const perClient = s.check * (1 + s.returnRate * (s.frequency - 1));
  return newClients * perClient * s.margin;
}

export function toState(p: Profile): State {
  return {
    leads: p.leads,
    conversion: p.conversion / 100,
    check: p.avgCheck,
    returnRate: p.returnRate / 100,
    frequency: Math.max(1, p.frequency),
    referralShare: p.referralShare / 100,
    margin: p.margin / 100,
  };
}

export function computeXray(p: Profile, targets?: Partial<Benchmarks>): XrayResult {
  const b: Benchmarks = { ...getNiche(p.niche).benchmarks, ...targets };
  const base = toState(p);
  const baseRef = base.referralShare;
  const baseProfit = monthlyProfit(base, baseRef);

  const improved: Record<LeverId, State> = {
    conversion: { ...base, conversion: Math.max(base.conversion, b.conversion / 100) },
    check: { ...base, check: base.check * (1 + b.checkUplift / 100) },
    returnRate: { ...base, returnRate: Math.max(base.returnRate, b.returnRate / 100) },
    frequency: { ...base, frequency: Math.max(base.frequency, b.frequency) },
    referrals: { ...base, referralShare: Math.max(base.referralShare, b.referralShare / 100) },
  };

  const meta: Record<LeverId, Omit<Lever, "id" | "gain">> = {
    conversion: {
      title: "Конверсия обращений в покупку",
      current: p.conversion,
      target: Math.max(p.conversion, b.conversion),
      unit: "%",
      services: ["journey", "waiting"],
    },
    check: {
      title: "Средний чек",
      current: p.avgCheck,
      target: Math.round(p.avgCheck * (1 + b.checkUplift / 100)),
      unit: "₽",
      services: ["line", "value"],
    },
    returnRate: {
      title: "Доля клиентов, которые возвращаются",
      current: p.returnRate,
      target: Math.max(p.returnRate, b.returnRate),
      unit: "%",
      services: ["welcome", "thanks", "comeback"],
    },
    frequency: {
      title: "Частота покупок постоянного клиента",
      current: p.frequency,
      target: Math.max(p.frequency, b.frequency),
      unit: "раз в год",
      services: ["comeback", "ritual"],
    },
    referrals: {
      title: "Клиенты по рекомендации",
      current: p.referralShare,
      target: Math.max(p.referralShare, b.referralShare),
      unit: "%",
      services: ["sarafan", "partners"],
    },
  };

  const levers: Lever[] = (Object.keys(improved) as LeverId[])
    .map((id) => ({
      id,
      ...meta[id],
      gain: Math.max(0, Math.round(monthlyProfit(improved[id], baseRef) - baseProfit)),
    }))
    .sort((a, b2) => b2.gain - a.gain);

  const combine = (ids: LeverId[]): State => {
    const s = { ...base };
    if (ids.includes("conversion")) s.conversion = improved.conversion.conversion;
    if (ids.includes("check")) s.check = improved.check.check;
    if (ids.includes("returnRate")) s.returnRate = improved.returnRate.returnRate;
    if (ids.includes("frequency")) s.frequency = improved.frequency.frequency;
    if (ids.includes("referrals")) s.referralShare = improved.referrals.referralShare;
    return s;
  };
  const all = combine(levers.map((l) => l.id));
  const focus = combine(levers.slice(0, 2).map((l) => l.id));

  return {
    newClients: Math.round(base.leads * base.conversion),
    revenue: base.margin > 0 ? Math.round(baseProfit / base.margin) : 0,
    profit: Math.round(baseProfit),
    levers,
    totalGain: Math.max(0, Math.round(monthlyProfit(all, baseRef) - baseProfit)),
    focusGain: Math.max(0, Math.round(monthlyProfit(focus, baseRef) - baseProfit)),
  };
}

export function formatRub(n: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(n) + " ₽";
}

/** "раз в год" with the right Russian form: 1 раз, 2 раза, 5 раз. */
export function timesPerYear(v: number): string {
  const n = Math.abs(v);
  const word = !Number.isInteger(n) ? "раза" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "раза" : "раз";
  return `${num(v)} ${word} в год`;
}

const num = (v: number) => v.toLocaleString("ru-RU", { maximumFractionDigits: 1 });

/** A lever value as people write it: 35%, 2 400 ₽, 6 раз в год. */
export function formatLeverValue(v: number, unit: string): string {
  if (unit === "₽") return formatRub(v);
  if (unit === "%") return `${num(v)}%`;
  if (unit === "раз в год") return timesPerYear(v);
  return `${num(v)} ${unit}`;
}
