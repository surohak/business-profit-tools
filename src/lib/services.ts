// The studio's own services (instrumenty-world.svpanov.ru), so every tool
// result can point the owner to the service that fixes what it found.

export type ServiceId =
  | "journey"
  | "radar"
  | "partners"
  | "sarafan"
  | "line"
  | "value"
  | "welcome"
  | "comeback"
  | "thanks"
  | "care"
  | "ritual"
  | "waiting"
  | "recovery";

export interface StudioService {
  id: ServiceId;
  title: string;
  promise: string;
}

export const SERVICES: Record<ServiceId, StudioService> = {
  journey: { id: "journey", title: "Анализ клиентского пути", promise: "Найдём, где по пути клиента теряются деньги" },
  radar: { id: "radar", title: "Радар-сервис", promise: "Клиенты из чатов Telegram, MAX и VK" },
  partners: { id: "partners", title: "Сервис рекомендаций", promise: "Сеть партнёров для кросс-маркетинга" },
  sarafan: { id: "sarafan", title: "Тот самый сарафан", promise: "Поводы, чтобы о вас рассказывали" },
  line: { id: "line", title: "Сильная продуктовая линейка", promise: "Линейка, которая поднимает средний чек" },
  value: { id: "value", title: "Больше ценности", promise: "Чтобы выбирали за ценность, а не за цену" },
  welcome: { id: "welcome", title: "Welcome Pack", promise: "Первая покупка, после которой возвращаются" },
  comeback: { id: "comeback", title: "Comeback Service", promise: "Веб-приложение лояльности для повторных покупок" },
  thanks: { id: "thanks", title: "Пакет благодарности", promise: "Благодарность, которая возвращает клиента" },
  care: { id: "care", title: "Забота в деталях", promise: "Мелочи, за которые любят" },
  ritual: { id: "ritual", title: "Фирменный ритуал", promise: "Ритуал, который запоминают" },
  waiting: { id: "waiting", title: "WOW-ожидание", promise: "Ожидание превращается в приятный момент" },
  recovery: { id: "recovery", title: "Реакция на ошибку", promise: "Недовольный клиент становится рекомендателем" },
};

export const SERVICE_BASE_URL = "https://instrumenty-world.svpanov.ru/#/tool/";
export const BOOKING_URL = "https://world.svpanov.ru/";

export function serviceUrl(id: ServiceId): string {
  return SERVICE_BASE_URL + id;
}
