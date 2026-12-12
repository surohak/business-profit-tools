import { z } from "zod";
import { ProfileSchema } from "@/lib/profile";
import { getNiche } from "@/lib/niches";
import { computeXray, formatRub } from "@/lib/xray";
import { PlanSchema, fallbackPlan } from "@/lib/xray-plan";
import { askStructured } from "@/lib/server/ai";
import { clientIp, takeAiQuota } from "@/lib/server/db";


export const maxDuration = 120;

const BodySchema = z.object({
  profile: ProfileSchema,
  targets: z
    .object({
      conversion: z.number().min(0).max(100),
      returnRate: z.number().min(0).max(100),
      frequency: z.number().min(1).max(365),
      referralShare: z.number().min(0).max(95),
      checkUplift: z.number().min(0).max(200),
    })
    .partial()
    .optional(),
});

const SYSTEM = `Ты — консультант по росту прибыли сервисного бизнеса в России (салоны, клиники, фитнес, детские центры, сервисы).
Тебе дают цифры бизнеса и расчёт: сколько прибыли в месяц теряется на каждом рычаге по сравнению с ориентиром ниши.
Задача: план на эту неделю для владельца — 3 действия по трём самым денежным рычагам.
Правила:
- Пиши по-русски, просто и конкретно, как опытный практик, без воды и без слов «оптимизировать», «синергия».
- Опирайся на цифры: упоминай текущие значения и ориентиры.
- Каждое действие должно быть выполнимо без бюджета или с минимальным бюджетом за 1–2 недели.
- В поле script дай готовый текст, который можно скопировать: фразу администратора или сообщение клиенту, с учётом ниши.
- Не обещай точных результатов — это оценка.`;

export async function POST(req: Request) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });

  const { profile, targets } = parsed.data;
  const xray = computeXray(profile, targets);
  const niche = getNiche(profile.niche);

  const allowed = await takeAiQuota(clientIp(req));
  if (!allowed) {
    return Response.json({ xray, plan: fallbackPlan(xray.levers), source: "rules", note: "limit" });
  }

  const facts = [
    `Бизнес: ${profile.name || "без названия"}, ${profile.city || "город не указан"}. Ниша: ${niche.title}. Единица покупки: ${niche.unit}.`,
    `Обращений в месяц: ${profile.leads}. Конверсия в покупку: ${profile.conversion}%. Новых клиентов в месяц: ${xray.newClients}.`,
    `Средний чек: ${formatRub(profile.avgCheck)}. Возвращаются: ${profile.returnRate}%. Покупок в год у постоянного клиента: ${profile.frequency}.`,
    `Маржа: ${profile.margin}%. По рекомендации приходит: ${profile.referralShare}%.`,
    `Выручка ≈ ${formatRub(xray.revenue)}/мес, прибыль ≈ ${formatRub(xray.profit)}/мес.`,
    `Потери по рычагам (рост прибыли в месяц при достижении ориентира):`,
    ...xray.levers.map((l) => `- ${l.id} «${l.title}»: сейчас ${l.current} ${l.unit}, ориентир ${l.target} ${l.unit}, +${formatRub(l.gain)}/мес`),
  ].join("\n");

  const ai = await askStructured({
    system: SYSTEM,
    schema: PlanSchema,
    content: [{ type: "text", text: facts }],
  });

  if (!ai.ok) {
    return Response.json({ xray, plan: fallbackPlan(xray.levers), source: "rules", note: ai.reason });
  }
  return Response.json({ xray, plan: { ...ai.data, actions: ai.data.actions.slice(0, 3) }, source: "ai" });
}
