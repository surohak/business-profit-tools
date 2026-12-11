import type { ServiceId } from "./services";

// Tool registry: the sidebar, the home page and the share page read this list.
// Adding a tool = one entry here + one folder under src/app/(tools).

export interface ToolMeta {
  id: "xray" | "reviews" | "bundles";
  href: string;
  title: string;
  short: string;
  promise: string;
  direction: string;
  icon: string;
  minutes: number;
  services: ServiceId[];
}

export const TOOLS: ToolMeta[] = [
  {
    id: "xray",
    href: "/xray",
    title: "Рентген прибыли",
    short: "Рентген",
    promise: "Покажет, сколько прибыли в месяц вы теряете на каждом рычаге, и даст план на неделю",
    direction: "Скрытая прибыль",
    icon: "◎",
    minutes: 3,
    services: ["journey", "comeback", "line"],
  },
  {
    id: "reviews",
    href: "/reviews",
    title: "Разбор отзывов",
    short: "Отзывы",
    promise: "Найдёт, что на самом деле раздражает клиентов, и напишет ответ на каждый отзыв",
    direction: "Клиентский опыт",
    icon: "❝",
    minutes: 2,
    services: ["recovery", "care"],
  },
  {
    id: "bundles",
    href: "/bundles",
    title: "Конструктор пакетов",
    short: "Пакеты",
    promise: "Сфотографируйте прайс — получите пакеты, тарифы и фразы для допродаж",
    direction: "Средний чек",
    icon: "◇",
    minutes: 2,
    services: ["line", "value"],
  },
];

export function getTool(id: string): ToolMeta | undefined {
  return TOOLS.find((t) => t.id === id);
}
