"use client";

import { formatLeverValue, formatRub, type XrayResult } from "@/lib/xray";
import type { Plan } from "@/lib/xray-plan";
import { CopyButton, ServiceChips, SourceBadge, ThinkingCard } from "@/components/ui";

const LEVER_LABEL: Record<string, string> = {
  conversion: "Конверсия",
  check: "Средний чек",
  returnRate: "Возвраты",
  frequency: "Частота",
  referrals: "Рекомендации",
};

const fmt = formatLeverValue;

export function XrayHeadline({ xray }: { xray: XrayResult }) {
  return (
    <div className="card rise relative overflow-hidden p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-md bg-accent/15 blur-3xl" />
      <div className="text-sm uppercase tracking-wider text-muted">Скрытая прибыль</div>
      <div className="mt-2 font-serif text-5xl font-bold text-accent sm:text-6xl">+{formatRub(xray.focusGain)}</div>
      <div className="mt-1 text-cream-dim">в месяц, если подтянуть два главных рычага до ориентира ниши</div>
      <div className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5 text-sm sm:grid-cols-3">
        <Stat label="Прибыль сейчас" value={`${formatRub(xray.profit)}/мес`} />
        <Stat label="Новых клиентов" value={`${xray.newClients} в месяц`} />
        <Stat label="Потенциал по всем рычагам" value={`+${formatRub(xray.totalGain)}/мес`} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-0.5 font-medium">{value}</div>
    </div>
  );
}

export function LeverBars({ xray }: { xray: XrayResult }) {
  const max = Math.max(1, ...xray.levers.map((l) => l.gain));
  return (
    <div className="card divide-y divide-line">
      {xray.levers.map((l, i) => (
        <div key={l.id} className="rise p-5" style={{ animationDelay: `${i * 70}ms` }}>
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <div className="font-medium">{l.title}</div>
              <div className="mt-0.5 text-sm text-cream-dim">
                сейчас {fmt(l.current, l.unit)} → ориентир {fmt(l.target, l.unit)}
              </div>
            </div>
            {l.gain > 0 ? (
              <div className="shrink-0 text-right font-semibold text-accent">+{formatRub(l.gain)}</div>
            ) : l.current >= l.target ? (
              <div className="shrink-0 text-right font-semibold text-good">в норме ✓</div>
            ) : (
              <div className="shrink-0 text-right text-sm text-muted">даст рост вместе
                <br />с другими рычагами</div>
            )}
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-md bg-ink-3">
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent/70 to-accent transition-[width] duration-700"
              style={{ width: `${(l.gain / max) * 100}%` }}
            />
          </div>
          {l.gain > 0 && (
            <div className="mt-3">
              <ServiceChips ids={l.services} tool="xray" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function PlanView({ plan, source, note, loading }: { plan: Plan | null; source?: "ai" | "rules"; note?: string; loading?: boolean }) {
  if (loading || !plan) {
    return <ThinkingCard lines={["Нейросеть составляет план под ваши цифры…", "Обычно это 10–20 секунд."]} />;
  }
  return (
    <div className="space-y-4">
      <div className="card rise p-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-xs uppercase tracking-wider text-muted">Диагноз</span>
          {source && <SourceBadge source={source} note={note} />}
        </div>
        <p className="font-serif text-2xl leading-snug">{plan.diagnosis}</p>
      </div>

      {plan.actions.map((a, i) => (
        <div key={i} className="card rise p-6" style={{ animationDelay: `${80 + i * 90}ms` }}>
          <div className="flex items-start gap-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent font-semibold text-accent-ink">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <div className="text-xs uppercase tracking-wider text-muted">
                {LEVER_LABEL[a.lever]} · результат {a.firstResultIn}
              </div>
              <h3 className="mt-1 text-xl font-semibold">{a.title}</h3>
              <p className="mt-2 text-sm text-cream-dim">{a.why}</p>
              <ol className="mt-4 space-y-2 text-sm">
                {a.steps.map((s, j) => (
                  <li key={j} className="flex gap-3">
                    <span className="text-accent">{j + 1}.</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-4 rounded-md border border-line bg-ink p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs uppercase tracking-wider text-muted">Готовый текст</span>
                  <CopyButton text={a.script} />
                </div>
                <p className="whitespace-pre-line text-sm italic text-cream">«{a.script}»</p>
              </div>
            </div>
          </div>
        </div>
      ))}

      <div className="card rise flex gap-4 border-good/20 p-5">
        <span className="text-2xl">⚡</span>
        <div>
          <div className="text-xs uppercase tracking-wider text-good">Сделайте сегодня, 15 минут</div>
          <p className="mt-1">{plan.todayQuickWin}</p>
        </div>
      </div>
    </div>
  );
}
