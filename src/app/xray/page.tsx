"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getNiche, type Benchmarks } from "@/lib/niches";
import { isProfileFilled, type Profile } from "@/lib/profile";
import { computeXray, formatRub } from "@/lib/xray";
import { fallbackPlan, type Plan, type XraySharePayload } from "@/lib/xray-plan";
import { loadLast, saveLast, track, useProfile } from "@/lib/client/store";
import { haptic } from "@/lib/client/telegram";
import { ProfileForm } from "@/components/ProfileForm";
import { LeverBars, PlanView, XrayHeadline } from "@/components/xray/XrayView";
import { SectionTitle, ShareButton, StudioCta } from "@/components/ui";

interface PlanState {
  key: string;
  plan: Plan;
  source: "ai" | "rules";
  note?: string;
}


export default function XrayPage() {
  const profile = useProfile();
  if (!isProfileFilled(profile)) {
    return (
      <div className="mx-auto max-w-2xl">
        <p className="text-sm uppercase tracking-[0.2em] text-accent">Рентген прибыли</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">Сколько прибыли вы недополучаете?</h1>
        <p className="mt-3 text-cream-dim">
          7 цифр о бизнесе — и вы увидите, на каком рычаге теряются деньги, сколько это в рублях и что сделать на этой неделе.
        </p>
        <div className="card mt-8 p-5 sm:p-7">
          <ProfileForm submitLabel="Показать рентген" />
        </div>
      </div>
    );
  }
  return <XrayResultScreen profile={profile} />;
}

function XrayResultScreen({ profile }: { profile: Profile }) {
  const niche = getNiche(profile.niche);
  const [targets, setTargets] = useState<Benchmarks>(niche.benchmarks);
  const xray = useMemo(() => computeXray(profile, targets), [profile, targets]);
  const key = JSON.stringify({ profile, targets });

  const [planState, setPlanState] = useState<PlanState | null>(() => {
    const last = loadLast<PlanState>("xray");
    return last?.key === key ? last : null;
  });
  const [loading, setLoading] = useState(false);
  const abort = useRef<AbortController | null>(null);

  const fetchPlan = useCallback(async () => {
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setLoading(true);
    track("tool_run", "xray");
    try {
      const res = await fetch("/api/xray", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ profile, targets }),
        signal: ctrl.signal,
      });
      const data = (await res.json().catch(() => null)) as { plan?: Plan; source?: "ai" | "rules"; note?: string } | null;
      if (!res.ok || !data?.plan || !data.source) throw new Error(`plan request failed: ${res.status}`);
      const next = { key, plan: data.plan, source: data.source, note: data.note };
      setPlanState(next);
      saveLast("xray", next);
      track(data.source === "ai" ? "result_shown" : "ai_failed", "xray");
      haptic("success");
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      track("ai_failed", "xray");
      // never leave the owner with an endless loader: show the rule plan and offer a retry
      setPlanState({ key, plan: fallbackPlan(xray.levers), source: "rules", note: "error" });
    } finally {
      if (abort.current === ctrl) setLoading(false);
    }
  }, [key, profile, targets, xray.levers]);

  // on opening the page with numbers that have no plan yet, ask for one automatically;
  // later edits of the targets only mark the plan stale (no AI call per keystroke)
  useEffect(() => {
    if (!planState || planState.key !== key) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount
      void fetchPlan();
    }
    // mount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stale = planState !== null && planState.key !== key;

  const sharePayload = (): XraySharePayload => ({
    name: profile.name,
    city: profile.city,
    niche: profile.niche,
    xray,
    plan: planState!.plan,
    source: planState!.source,
  });

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-accent">Рентген прибыли</p>
          <h1 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">{profile.name || niche.title}</h1>
          <p className="mt-1 text-sm text-cream-dim">
            {[profile.city, niche.title].filter(Boolean).join(" · ")} ·{" "}
            <Link href="/profile" className="inline-flex min-h-10 items-center text-accent hover:underline">
              изменить цифры
            </Link>
          </p>
        </div>
        <ShareButton
          tool="xray"
          getPayload={sharePayload}
          disabled={!planState || loading}
          text={`Проверка показала +${formatRub(xray.focusGain)} скрытой прибыли в месяц. Проверьте свой бизнес за 3 минуты:`}
        />
      </div>

      <XrayHeadline xray={xray} />

      <section>
        <SectionTitle sub="Сколько прибыли в месяц добавит каждый рычаг, если довести его до ориентира ниши">
          Где теряются деньги
        </SectionTitle>
        <LeverBars xray={xray} />
        <TargetsEditor targets={targets} onChange={setTargets} defaults={niche.benchmarks} />
      </section>

      <section>
        <SectionTitle sub="Три действия по самым денежным рычагам — с готовыми текстами">План на эту неделю</SectionTitle>
        {!stale && !loading && planState?.note === "error" && (
          <button className="btn btn-primary mb-4" onClick={() => void fetchPlan()}>
            Попробовать ещё раз с ИИ
          </button>
        )}
        {stale && !loading && (
          <button className="btn btn-primary mb-4" onClick={() => void fetchPlan()}>
            Обновить план под новые ориентиры
          </button>
        )}
        <PlanView plan={planState?.plan ?? null} source={planState?.source} note={planState?.note} loading={loading && !planState} />
        {loading && planState && <p className="mt-3 text-sm text-muted">Обновляю план…</p>}
      </section>

      <StudioCta
        tool="xray"
        title="Внедрить план вместе со студией"
        text="За 15 минут на бесплатной диагностике разберём ваши цифры и подберём инструменты, которые дадут рост быстрее всего."
      />

      <p className="text-xs text-muted">
        Как считаем: новые клиенты = обращения × конверсия; доход с клиента за год = чек × (1 + доля возвратов × (покупок в год − 1));
        прибыль = доход × маржа. Ориентиры ниши — экспертная оценка, их можно поменять выше.
      </p>
    </div>
  );
}

function TargetsEditor({ targets, onChange, defaults }: { targets: Benchmarks; onChange: (t: Benchmarks) => void; defaults: Benchmarks }) {
  const rows: { k: keyof Benchmarks; label: string; suffix: string }[] = [
    { k: "conversion", label: "Конверсия", suffix: "%" },
    { k: "checkUplift", label: "Рост чека от пакетов", suffix: "%" },
    { k: "returnRate", label: "Возвращаются", suffix: "%" },
    { k: "frequency", label: "Покупок в год", suffix: "" },
    { k: "referralShare", label: "По рекомендации", suffix: "%" },
  ];
  return (
    <details className="card mt-4 p-5">
      <summary className="cursor-pointer text-sm text-cream-dim">Ориентиры ниши — это оценка. Поменять под себя</summary>
      <div className="mt-4 grid gap-4 sm:grid-cols-5">
        {rows.map((r) => (
          <label key={r.k} className="block">
            <span className="mb-1 block text-xs text-muted">{r.label}</span>
            <span className="relative block">
              <input
                className="field pr-8"
                inputMode="decimal"
                value={targets[r.k]}
                onChange={(e) => {
                  const v = Number.parseFloat(e.target.value.replace(",", "."));
                  const [min, max] = TARGET_BOUNDS[r.k];
                  onChange({ ...targets, [r.k]: Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : min });
                }}
              />
              {r.suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted">{r.suffix}</span>}
            </span>
          </label>
        ))}
      </div>
      <button className="mt-4 text-sm text-accent hover:underline" onClick={() => onChange(defaults)}>
        Вернуть ориентиры ниши
      </button>
    </details>
  );
}

/** Same bounds as the API accepts; the referral target stops at 80% (see the model's cap). */
const TARGET_BOUNDS: Record<keyof Benchmarks, [number, number]> = {
  conversion: [0, 100],
  checkUplift: [0, 200],
  returnRate: [0, 100],
  frequency: [1, 365],
  referralShare: [0, 80],
};
