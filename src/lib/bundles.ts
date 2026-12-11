import { z } from "zod";

export const BundlesResultSchema = z.object({
  detected: z
    .array(
      z.object({
        name: z.string().describe("Название услуги или товара как в прайсе"),
        price: z.number().describe("Цена в рублях, число"),
      }),
    )
    .describe("Услуги, прочитанные из прайса. Если цена нечитаема — пропусти позицию"),
  bundles: z
    .array(
      z.object({
        name: z.string().describe("Яркое название пакета по-русски"),
        items: z.array(z.string()).describe("Названия услуг, входящих в пакет"),
        regularPrice: z.number().describe("Сумма цен услуг по отдельности, ₽"),
        bundlePrice: z.number().describe("Цена пакета, ₽. Скидка не больше половины маржи"),
        saving: z.number().describe("Выгода клиента в рублях = regularPrice − bundlePrice"),
        whoFor: z.string().describe("Для кого этот пакет, коротко"),
        pitch: z.string().describe("Одна фраза, которую говорит администратор"),
      }),
    )
    .describe("Ровно 3 пакета"),
  tiers: z
    .array(
      z.object({
        tier: z.enum(["Базовый", "Оптимальный", "Премиум"]),
        name: z.string(),
        price: z.number().describe("Цена, ₽"),
        includes: z.array(z.string()),
      }),
    )
    .describe("Три уровня (хорошо/лучше/лучшее) для самой популярной услуги. Оптимальный — тот, что должно выбирать большинство"),
  upsells: z
    .array(
      z.object({
        moment: z.string().describe("Когда сказать: при записи / во время услуги / на кассе / в сообщении после визита"),
        phrase: z.string().describe("Короткая фраза для сотрудника"),
      }),
    )
    .describe("Ровно 4 фразы"),
  expectedCheckGrowth: z.string().describe("Одно предложение: оценка роста среднего чека, явно помеченная как оценка"),
});

export type BundlesResult = z.infer<typeof BundlesResultSchema>;

export interface BundlesSharePayload {
  name: string;
  niche: string;
  result: BundlesResult;
}

export const SAMPLE_PRICE_LIST = `Маникюр с покрытием — 2000
Педикюр — 2500
Наращивание ресниц — 2800
Коррекция бровей — 900
Окрашивание бровей — 700
Стрижка женская — 1800
Окрашивание волос — 4500
Укладка — 1500
Уход для волос — 1200
SPA для рук — 800
Ламинирование ресниц — 2200
Массаж лица — 1600`;
