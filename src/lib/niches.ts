// Niche benchmarks ("ориентиры"). These are rough targets for a well-run
// service business in the niche, not market statistics. The UI labels them
// as estimates and lets the owner edit every target.

export type NicheId =
  | "beauty"
  | "barber"
  | "fitness"
  | "kids"
  | "clinic"
  | "leisure"
  | "repair"
  | "other";

export interface Benchmarks {
  /** % of leads that become paying clients */
  conversion: number;
  /** % of new clients who come back at least once */
  returnRate: number;
  /** purchases per year by a returning client */
  frequency: number;
  /** % of new clients who come by recommendation */
  referralShare: number;
  /** realistic average-check growth from bundles and upsell, % */
  checkUplift: number;
}

export interface Niche {
  id: NicheId;
  title: string;
  /** what one "purchase" means in this niche, for the form labels */
  unit: string;
  benchmarks: Benchmarks;
}

export const NICHES: Niche[] = [
  {
    id: "beauty",
    title: "Салон красоты / ногти / брови",
    unit: "визит",
    benchmarks: { conversion: 60, returnRate: 55, frequency: 8, referralShare: 30, checkUplift: 15 },
  },
  {
    id: "barber",
    title: "Барбершоп",
    unit: "стрижка",
    benchmarks: { conversion: 70, returnRate: 60, frequency: 10, referralShare: 30, checkUplift: 12 },
  },
  {
    id: "fitness",
    title: "Фитнес / йога / танцы",
    unit: "оплата абонемента",
    benchmarks: { conversion: 35, returnRate: 50, frequency: 8, referralShare: 25, checkUplift: 15 },
  },
  {
    id: "kids",
    title: "Детский центр / школа / курсы",
    unit: "оплата месяца",
    benchmarks: { conversion: 45, returnRate: 65, frequency: 9, referralShare: 35, checkUplift: 10 },
  },
  {
    id: "clinic",
    title: "Клиника / стоматология / массаж",
    unit: "приём",
    benchmarks: { conversion: 55, returnRate: 45, frequency: 3, referralShare: 35, checkUplift: 15 },
  },
  {
    id: "leisure",
    title: "Досуг: квесты, студии, праздники",
    unit: "посещение",
    benchmarks: { conversion: 50, returnRate: 25, frequency: 2, referralShare: 30, checkUplift: 20 },
  },
  {
    id: "repair",
    title: "Ремонт / автосервис / бытовые услуги",
    unit: "заказ",
    benchmarks: { conversion: 50, returnRate: 50, frequency: 3, referralShare: 30, checkUplift: 15 },
  },
  {
    id: "other",
    title: "Другие услуги",
    unit: "покупка",
    benchmarks: { conversion: 50, returnRate: 40, frequency: 4, referralShare: 25, checkUplift: 15 },
  },
];

export function getNiche(id: NicheId | string | undefined): Niche {
  return NICHES.find((n) => n.id === id) ?? NICHES[NICHES.length - 1];
}
