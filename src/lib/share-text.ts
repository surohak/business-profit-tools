import { formatRub, type XrayResult } from "./xray";

// Short texts for a shared result: used by the share page title and its preview image.

interface Shared {
  tool: string;
  payload: unknown;
}

export function shareHeadline(share: Shared | null): { eyebrow: string; big: string; line: string } {
  if (!share) {
    return { eyebrow: "Инструменты роста прибыли", big: "3 минуты", line: "Узнайте, где ваш бизнес теряет прибыль" };
  }
  const p = (share.payload ?? {}) as Record<string, unknown>;
  const name = typeof p.name === "string" && p.name ? p.name : "Сервисный бизнес";
  if (share.tool === "xray") {
    const x = p.xray as XrayResult | undefined;
    return {
      eyebrow: "Рентген прибыли",
      big: `+${formatRub(x?.focusGain ?? 0)}`,
      line: `${name}: столько прибыли в месяц можно вернуть, подтянув два рычага`,
    };
  }
  if (share.tool === "reviews") {
    return { eyebrow: "Разбор отзывов", big: "Что думают клиенты", line: `${name}: темы отзывов и готовые ответы` };
  }
  return { eyebrow: "Конструктор пакетов", big: "Выше средний чек", line: `${name}: пакеты, тарифы и фразы для допродаж` };
}
