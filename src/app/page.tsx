"use client";

import Link from "next/link";
import { TOOLS } from "@/lib/tools";
import { isProfileFilled } from "@/lib/profile";
import { useProfile } from "@/lib/client/store";
import { useTelegramSetup } from "@/lib/client/telegram";

export default function Home() {
  const profile = useProfile();
  const filled = isProfileFilled(profile);
  const { firstName } = useTelegramSetup();

  return (
    <div className="mx-auto max-w-4xl">
      <p className="rise text-sm uppercase tracking-[0.2em] text-accent">Без регистрации · 3 минуты</p>
      <h1 className="rise mt-3 font-serif text-[2.6rem] font-semibold leading-[1.05] sm:text-6xl">
        {firstName ? `${firstName}, где` : "Где"} ваш бизнес
        <br />
        теряет прибыль?
      </h1>
      <p className="rise mt-5 max-w-2xl text-lg text-cream-dim">
        Три инструмента для владельца сервисного бизнеса. Введите цифры один раз — и каждый инструмент покажет, сколько
        денег можно вернуть и что сделать на этой неделе.
      </p>

      <div className="rise mt-8 flex flex-wrap gap-3">
        <Link href={filled ? "/xray" : "/profile"} className="btn btn-primary text-base">
          {filled ? "Открыть рентген прибыли" : "Начать с цифр бизнеса"}
        </Link>
        <Link href="/bundles" className="btn btn-ghost text-base">
          Сфотографировать прайс
        </Link>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-3">
        {TOOLS.map((t, i) => (
          <Link
            key={t.id}
            href={t.href}
            className="card rise group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-accent/50"
            style={{ animationDelay: `${120 + i * 80}ms` }}
          >
            <span className="grid size-11 place-items-center rounded-xl bg-ink-3 text-xl text-accent">{t.icon}</span>
            <span className="mt-4 text-xs uppercase tracking-wider text-muted">{t.direction}</span>
            <span className="mt-1 font-serif text-2xl font-semibold">{t.title}</span>
            <span className="mt-2 flex-1 text-sm text-cream-dim">{t.promise}</span>
            <span className="mt-4 text-sm text-accent transition group-hover:translate-x-0.5">≈ {t.minutes} мин →</span>
          </Link>
        ))}
      </div>

      <div className="mt-12 grid gap-6 border-t border-cream/8 pt-8 text-sm text-cream-dim sm:grid-cols-3">
        <p>
          <span className="block font-medium text-cream">Один профиль на всё</span>
          Цифры бизнеса вводятся один раз и подставляются в каждый инструмент.
        </p>
        <p>
          <span className="block font-medium text-cream">Расчёт + ИИ</span>
          Деньги считает прозрачная формула, план и тексты пишет нейросеть под вашу нишу.
        </p>
        <p>
          <span className="block font-medium text-cream">Можно переслать</span>
          Результатом можно поделиться ссылкой — коллега откроет его и проверит свой бизнес.
        </p>
      </div>
    </div>
  );
}
