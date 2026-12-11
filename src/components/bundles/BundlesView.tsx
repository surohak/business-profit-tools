"use client";

import type { BundlesResult } from "@/lib/bundles";
import { formatRub } from "@/lib/xray";
import { CopyButton, SectionTitle } from "@/components/ui";

export function BundlesResultView({ result }: { result: BundlesResult; readOnly?: boolean }) {
  return (
    <div className="space-y-10">
      <section>
        <SectionTitle sub="Что нашлось в прайсе">Прочитанные услуги</SectionTitle>
        <div className="flex flex-wrap gap-2">
          {result.detected.map((d, i) => (
            <span key={`${d.name}-${i}`} className="rounded-full bg-ink-3 px-3 py-1 text-xs text-cream-dim">
              {d.name} · {formatRub(d.price)}
            </span>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle sub="Выгода для клиента, прибыль для вас">Три пакета</SectionTitle>
        <div className="space-y-4">
          {result.bundles.map((b, i) => (
            <div key={`${b.name}-${i}`} className="card space-y-3 p-5">
              <div className="font-serif text-2xl font-semibold">{b.name}</div>
              <ul className="space-y-1 text-sm text-cream-dim">
                {b.items.map((it, j) => (
                  <li key={`${it}-${j}`}>• {it}</li>
                ))}
              </ul>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-sm text-muted line-through">{formatRub(b.regularPrice)}</span>
                <span className="font-serif text-3xl font-semibold text-accent">{formatRub(b.bundlePrice)}</span>
                <span className="text-sm text-good">выгода {formatRub(b.saving)}</span>
              </div>
              <p className="text-sm text-cream-dim">Для кого: {b.whoFor}</p>
              <div className="flex items-start justify-between gap-3 rounded-xl bg-ink-3 p-3">
                <p className="text-sm">«{b.pitch}»</p>
                <CopyButton text={b.pitch} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle sub="Три уровня для самой популярной услуги">Хорошо, лучше, лучшее</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-3">
          {result.tiers.map((t, i) => {
            const mid = t.tier === "Оптимальный";
            return (
              <div key={`${t.tier}-${i}`} className={`card space-y-2 p-5 ${mid ? "border-accent/60" : ""}`}>
                {mid && <div className="text-xs uppercase tracking-wider text-accent">чаще всего выбирают</div>}
                <div className="text-xs uppercase tracking-wider text-muted">{t.tier}</div>
                <div className="font-serif text-xl font-semibold">{t.name}</div>
                <div className={`font-serif text-2xl font-semibold ${mid ? "text-accent" : ""}`}>{formatRub(t.price)}</div>
                <ul className="space-y-1 text-sm text-cream-dim">
                  {t.includes.map((it, j) => (
                    <li key={`${it}-${j}`}>• {it}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <SectionTitle sub="Короткие фразы для сотрудников">Допродажи</SectionTitle>
        <div className="space-y-3">
          {result.upsells.map((u, i) => (
            <div key={i} className="card flex items-start justify-between gap-3 p-4">
              <div>
                <div className="text-xs uppercase tracking-wider text-accent">{u.moment}</div>
                <p className="mt-1 text-sm">«{u.phrase}»</p>
              </div>
              <CopyButton text={u.phrase} />
            </div>
          ))}
        </div>
      </section>

      <p className="text-sm text-cream-dim">{result.expectedCheckGrowth}</p>
    </div>
  );
}
