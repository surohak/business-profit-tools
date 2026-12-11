import { z } from "zod";

export const MAX_REVIEWS_CHARS = 15000;
export const MAX_REVIEWS = 30;

const Sentiment = z.enum(["positive", "neutral", "negative"]);

export const ReviewsResultSchema = z.object({
  summary: z.string().describe("1–2 предложения: главный вывод по отзывам, по-русски"),
  counts: z.object({
    positive: z.number().int().min(0),
    neutral: z.number().int().min(0),
    negative: z.number().int().min(0),
  }),
  themes: z
    .array(
      z.object({
        name: z.string().describe("Короткое название темы, 2–4 слова"),
        sentiment: z.enum(["positive", "negative", "mixed"]),
        count: z.number().int().min(1).describe("В скольких отзывах тема встречается"),
        quote: z.string().describe("Короткая настоящая цитата из отзывов, дословно"),
      }),
    )
    .describe("3–6 повторяющихся тем; сначала негативные, по убыванию count"),
  fixes: z
    .array(
      z.object({
        title: z.string().describe("Название исправления"),
        how: z.string().describe("2–3 предложения: что сделать за неделю с минимальным бюджетом"),
      }),
    )
    .describe("Ровно 3 конкретных исправления по негативным темам"),
  replies: z
    .array(
      z.object({
        excerpt: z.string().describe("Первые ~80 символов отзыва"),
        sentiment: Sentiment,
        reply: z.string().describe("Публичный ответ владельца, 2–4 предложения"),
      }),
    )
    .describe("По одному ответу на каждый отзыв, в исходном порядке"),
});

export type ReviewsResult = z.infer<typeof ReviewsResultSchema>;

export interface ReviewsSharePayload {
  name: string;
  niche: string;
  result: ReviewsResult;
}

/** Splits pasted text into reviews: by blank lines, or by lines when there are none. */
export function splitReviews(text: string): string[] {
  const t = text.replace(/\r\n?/g, "\n").trim();
  if (!t) return [];
  const parts = /\n\s*\n/.test(t) ? t.split(/\n\s*\n/) : t.split("\n");
  return parts.map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
}

export const SAMPLE_REVIEWS = `Хожу к Алине на маникюр уже второй год. Всегда аккуратно, быстро, подсказывает, как ухаживать за руками. Лучший мастер, которого я встречала!

Очень уютный салон, приятная музыка, пахнет кофе и свежестью. Пока делали стрижку, угостили бесплатным кофе — мелочь, а приятно. Вернусь.

Записалась на 14:00, а к мастеру села только в 14:50. Никто не предупредил и не извинился. Время потеряла, на встречу опоздала.

Администратор на ресепшене разговаривала грубо: на вопрос о цене ответила с раздражением и закатила глаза. Настроение испортилось ещё до процедуры.

Сделала гель-лак, через 4 дня на двух ногтях уже отлетело покрытие. Заплатила как за нормальную работу, а даже неделю маникюр не продержался.

Покрасилась у Марины, цвет получился ровно такой, как хотела. Спасибо за внимательность и за советы по уходу!

Нормальный салон. Стрижка хорошая, цена средняя, ничего особенного, но и претензий нет.

Пришла с подругой, обе остались довольны: чисто, мастера вежливые, записали без проблем в удобное время. Рекомендую!`;
