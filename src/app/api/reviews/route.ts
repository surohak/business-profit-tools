import { z } from "zod";
import { ReviewsResultSchema, MAX_REVIEWS_CHARS, splitReviews, MAX_REVIEWS } from "@/lib/reviews";
import { getNiche } from "@/lib/niches";
import { askStructured } from "@/lib/server/ai";
import { clientIp, takeAiQuota } from "@/lib/server/db";


export const maxDuration = 120;

const BodySchema = z.object({
  text: z.string().trim().min(10).max(MAX_REVIEWS_CHARS),
  name: z.string().max(120).optional(),
  city: z.string().max(120).optional(),
  niche: z.string().max(60).optional(),
});

const SYSTEM = `Ты — опытный управляющий сервисным бизнесом в России и редактор ответов на отзывы.
Тебе дают отзывы клиентов (Яндекс Карты, 2ГИС, Авито, ВК). Разбери их и верни результат.
Правила:
- summary: 1–2 предложения с главным выводом.
- counts: сколько отзывов положительных, нейтральных, отрицательных.
- themes: 3–6 повторяющихся тем. Негативные первыми, по убыванию count. quote — короткая дословная цитата из отзывов.
- fixes: ровно 3 конкретных исправления по негативным темам. how — 2–3 предложения, выполнимо за неделю с маленьким бюджетом.
- replies: по одному публичному ответу на каждый отзыв, в исходном порядке. excerpt — первые ~80 символов отзыва.
Правила ответов: тепло и конкретно, опирайся на то, что написал клиент; никаких шаблонов вроде «Спасибо за ваш отзыв, нам очень важно»; на негатив — извинись за конкретную вещь, скажи, что изменено, и пригласи вернуться с понятным поводом; если указано название бизнеса, подпиши им; 2–4 предложения.
Не выдумывай факты, которых нет в отзывах. Пиши по-русски.`;

export async function POST(req: Request) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const { text, name, city, niche } = parsed.data;

  const reviews = splitReviews(text).slice(0, MAX_REVIEWS);
  if (reviews.length === 0) return Response.json({ error: "bad_request" }, { status: 400 });

  if (!(await takeAiQuota(clientIp(req)))) {
    return Response.json({ source: "rules", note: "limit" });
  }

  const nicheTitle = niche ? getNiche(niche as Parameters<typeof getNiche>[0]).title : "";
  const context = `Бизнес: ${name || "название не указано"}${city ? `, ${city}` : ""}${nicheTitle ? `. Ниша: ${nicheTitle}` : ""}.`;
  const body = reviews.map((r, i) => `Отзыв ${i + 1}: ${r}`).join("\n\n");

  const ai = await askStructured({
    system: SYSTEM,
    schema: ReviewsResultSchema,
    content: [{ type: "text", text: `${context}\nОтзывов: ${reviews.length}.\n\n${body}` }],
    maxTokens: 8000,
  });

  if (!ai.ok) return Response.json({ source: "rules", note: ai.reason });
  return Response.json({
    source: "ai",
    result: { ...ai.data, fixes: ai.data.fixes.slice(0, 3), themes: ai.data.themes.slice(0, 6) },
  });
}
