import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { funnel } from "@/lib/server/db";
import { TOOLS } from "@/lib/tools";

export const metadata: Metadata = { title: "Воронка", robots: { index: false } };

// Where people drop off: unique visitors per step, per tool, last 30 days.
// This is the answer to "people open the tool and leave without a result" — measured, not guessed.

const STEPS: { name: string; label: string }[] = [
  { name: "open", label: "Открыли" },
  { name: "tool_run", label: "Запустили" },
  { name: "result_shown", label: "Получили результат" },
  { name: "ai_failed", label: "ИИ не ответил" },
  { name: "share_created", label: "Поделились" },
  { name: "cta_click", label: "Нажали «диагностика» / услугу" },
];

export default function StatsPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-serif text-4xl font-semibold">Воронка за 30 дней</h1>
      <p className="mt-2 text-sm text-cream-dim">Уникальные посетители на каждом шаге. Без личных данных — только счётчики.</p>
      <Suspense fallback={<div className="skeleton mt-8 h-64" />}>
        <Funnel />
      </Suspense>
    </div>
  );
}

async function Funnel() {
  await connection(); // live counts on every request, never prerendered
  const rows = await funnel(30);
  if (!rows) return <p className="mt-8 text-cream-dim">База данных не подключена — счётчики появятся после деплоя.</p>;
  const get = (tool: string, name: string) => rows.find((r) => r.tool === tool && r.name === name)?.visitors ?? 0;

  return (
    <div className="mt-8 space-y-6">
      {TOOLS.map((t) => {
        const opened = Math.max(1, get(t.id, "open") + get("home", "open"));
        return (
          <div key={t.id} className="card p-5">
            <div className="font-serif text-2xl font-semibold">{t.title}</div>
            <div className="mt-4 space-y-2">
              {STEPS.map((s) => {
                const n = s.name === "open" ? get(t.id, "open") : get(t.id, s.name);
                return (
                  <div key={s.name} className="grid grid-cols-[1fr_auto] items-center gap-3 text-sm sm:grid-cols-[220px_1fr_auto]">
                    <span className="text-cream-dim">{s.label}</span>
                    <span className="hidden h-2 overflow-hidden rounded-full bg-ink-3 sm:block">
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (n / opened) * 100)}%` }} />
                    </span>
                    <span className="tabular-nums">{n}</span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      <p className="text-xs text-muted">
        Главная страница: {get("home", "open")} · профиль заполнили: {get("-", "profile_saved")} · пример: {get("-", "sample_used")} ·
        открыли чужую ссылку: {rows.filter((r) => r.name === "share_opened").reduce((a, r) => a + r.visitors, 0)}
      </p>
    </div>
  );
}
