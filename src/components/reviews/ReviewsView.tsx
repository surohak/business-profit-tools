"use client";

import type { ReviewsResult } from "@/lib/reviews";
import { CopyButton, SectionTitle, ServiceChips } from "@/components/ui";

const SENT_LABEL = { positive: "Положительный", neutral: "Нейтральный", negative: "Негативный", mixed: "Смешанный" } as const;
const SENT_COLOR = { positive: "text-good", neutral: "text-cream-dim", negative: "text-bad", mixed: "text-accent" } as const;
const BAR_COLOR = { positive: "bg-good", negative: "bg-bad", mixed: "bg-accent" } as const;

export function ReviewsResultView({ result, readOnly }: { result: ReviewsResult; readOnly?: boolean }) {
  const { counts, themes, fixes, replies } = result;
  const maxCount = Math.max(1, ...themes.map((t) => t.count));
  const allReplies = replies.map((r) => r.reply).join("\n\n");

  return (
    <div className="space-y-10">
      <section className="card rise p-5">
        <p className="font-serif text-xl leading-snug sm:text-2xl">{result.summary}</p>
        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-ink-3 p-3">
            <div className="text-3xl font-semibold text-good">{counts.positive}</div>
            <div className="text-xs text-muted">хороших</div>
          </div>
          <div className="rounded-xl bg-ink-3 p-3">
            <div className="text-3xl font-semibold text-cream-dim">{counts.neutral}</div>
            <div className="text-xs text-muted">нейтральных</div>
          </div>
          <div className="rounded-xl bg-ink-3 p-3">
            <div className="text-3xl font-semibold text-bad">{counts.negative}</div>
            <div className="text-xs text-muted">плохих</div>
          </div>
        </div>
      </section>

      <section>
        <SectionTitle sub="О чём клиенты пишут чаще всего">Темы</SectionTitle>
        <div className="space-y-3">
          {themes.map((t, i) => (
            <div key={i} className="card p-4">
              <div className="flex items-baseline justify-between gap-3">
                <div className="font-semibold">{t.name}</div>
                <div className={`shrink-0 text-xs ${t.sentiment === "positive" ? "text-good" : t.sentiment === "negative" ? "text-bad" : "text-accent"}`}>
                  {SENT_LABEL[t.sentiment]} · {t.count}
                </div>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-3">
                <div className={`h-full rounded-full ${BAR_COLOR[t.sentiment]}`} style={{ width: `${(t.count / maxCount) * 100}%` }} />
              </div>
              <p className="mt-3 text-sm italic text-cream-dim">«{t.quote}»</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle sub="Что исправить в первую очередь — за неделю и без большого бюджета">Три исправления</SectionTitle>
        <div className="space-y-3">
          {fixes.map((f, i) => (
            <div key={i} className="card flex gap-4 p-4">
              <div className="font-serif text-3xl text-accent">{i + 1}</div>
              <div>
                <div className="font-semibold">{f.title}</div>
                <p className="mt-1 text-sm text-cream-dim">{f.how}</p>
              </div>
            </div>
          ))}
        </div>
        {!readOnly && (
          <div className="mt-4">
            <ServiceChips ids={["recovery", "care"]} tool="reviews" />
          </div>
        )}
      </section>

      <section>
        <SectionTitle sub="Готовые публичные ответы — скопируйте и опубликуйте">Ответы на отзывы</SectionTitle>
        {!readOnly && replies.length > 0 && (
          <div className="mb-4">
            <CopyButton text={allReplies} label="Скопировать все ответы" />
          </div>
        )}
        <div className="space-y-3">
          {replies.map((r, i) => (
            <div key={i} className="card p-4">
              <p className="text-xs text-muted">
                <span className={SENT_COLOR[r.sentiment]}>●</span> {r.excerpt}
              </p>
              <p className="mt-2 text-sm">{r.reply}</p>
              {!readOnly && (
                <div className="mt-3">
                  <CopyButton text={r.reply} />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
