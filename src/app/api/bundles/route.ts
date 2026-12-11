import { z } from "zod";
import { getNiche } from "@/lib/niches";
import { formatRub } from "@/lib/xray";
import { BundlesResultSchema } from "@/lib/bundles";
import { askStructured } from "@/lib/server/ai";
import { clientIp, takeAiQuota } from "@/lib/server/db";

export const maxDuration = 120;

const BodySchema = z.object({
  text: z.string().max(8000).optional(),
  image: z.string().max(5_500_000).optional(),
  profile: z
    .object({
      name: z.string().max(80).optional(),
      niche: z.string().max(30).optional(),
      avgCheck: z.number().min(0).max(10_000_000).optional(),
      margin: z.number().min(0).max(100).optional(),
    })
    .partial()
    .optional(),
});

const SYSTEM = `Ты — консультант по повышению среднего чека в сервисном бизнесе в России.
Тебе дают прайс-лист (текстом и/или фото). Прочитай его и собери предложения без скидок для всех.
Правила:
- Пиши по-русски, просто и конкретно.
- detected: все услуги с читаемой ценой в рублях; если цена нечитаема — пропусти позицию.
- bundles: ровно 3 пакета из услуг прайса с цепкими названиями. regularPrice — сумма цен по отдельности, saving = regularPrice − bundlePrice.
- ВАЖНО: скидка пакета не больше половины маржи бизнеса (скидка % ≤ маржа % / 2), чтобы пакет оставался прибыльным. Маржа указана в данных.
- tiers: три уровня (Базовый, Оптимальный, Премиум) для самой популярной услуги; Оптимальный — тот, что должно выбирать большинство (эффект якоря), Премиум заметно дороже.
- upsells: ровно 4 короткие фразы для сотрудников, по одной на момент: при записи, во время услуги, на кассе, в сообщении после визита.
- expectedCheckGrowth: одно предложение с оценкой роста среднего чека, явно назови её оценкой, не обещай точных результатов.
- Не придумывай услуги, которых нет в прайсе.`;

export async function POST(req: Request) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const { text, image, profile } = parsed.data;
  const cleanText = text?.trim();
  if (!cleanText && !image) return Response.json({ error: "bad_request" }, { status: 400 });

  const allowed = await takeAiQuota(clientIp(req));
  if (!allowed) return Response.json({ source: "rules", note: "limit" });

  const margin = profile?.margin && profile.margin > 0 ? profile.margin : 45;
  const facts = [
    profile?.name ? `Бизнес: ${profile.name}.` : "",
    profile?.niche ? `Ниша: ${getNiche(profile.niche as Parameters<typeof getNiche>[0]).title}.` : "",
    profile?.avgCheck ? `Текущий средний чек: ${formatRub(profile.avgCheck)}.` : "",
    `Маржа: ${margin}%. Максимальная скидка пакета: ${Math.floor(margin / 2)}%.`,
    cleanText ? `Прайс текстом:\n${cleanText}` : "Прайс на фото выше.",
  ]
    .filter(Boolean)
    .join("\n");

  const content: Parameters<typeof askStructured>[0]["content"] = [];
  if (image) {
    content.push({
      type: "image",
      source: { type: "base64", media_type: "image/jpeg", data: image.replace(/^data:[^,]*,/, "") },
    });
  }
  content.push({ type: "text", text: facts });

  const ai = await askStructured({ system: SYSTEM, schema: BundlesResultSchema, content, maxTokens: 8000 });
  if (!ai.ok) return Response.json({ source: "rules", note: ai.reason });
  return Response.json({
    source: "ai",
    result: { ...ai.data, bundles: ai.data.bundles.slice(0, 3).map((b) => guardDiscount(b, margin)), tiers: ai.data.tiers.slice(0, 3), upsells: ai.data.upsells.slice(0, 4) },
  });
}

/** The model is told the cap; this enforces it, so a bundle never sells below the profitable price. */
function guardDiscount<B extends { regularPrice: number; bundlePrice: number; saving: number }>(b: B, margin: number): B {
  const regular = Math.max(0, Math.round(b.regularPrice));
  const floor = Math.ceil((regular * (1 - margin / 200)) / 10) * 10; // max discount = half the margin, rounded to 10 ₽
  const price = Math.min(regular, Math.max(Math.round(b.bundlePrice), floor));
  return { ...b, regularPrice: regular, bundlePrice: price, saving: regular - price };
}
