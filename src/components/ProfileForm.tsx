"use client";

import { useState } from "react";
import { NICHES, getNiche } from "@/lib/niches";
import { ProfileSchema, SAMPLE_PROFILE, type Profile } from "@/lib/profile";
import { saveProfile, track, useProfile } from "@/lib/client/store";
import { haptic } from "@/lib/client/telegram";

type NumKey = "leads" | "conversion" | "avgCheck" | "returnRate" | "frequency" | "margin" | "referralShare";

/** The one business profile every tool reads. */
export function ProfileForm({ onSaved, submitLabel = "Сохранить" }: { onSaved?: (p: Profile) => void; submitLabel?: string }) {
  const saved = useProfile();
  // the profile loads from localStorage after hydration; key the inner form on it
  return <Inner key={JSON.stringify(saved)} initial={saved} onSaved={onSaved} submitLabel={submitLabel} />;
}

function Inner({ initial, onSaved, submitLabel }: { initial: Profile; onSaved?: (p: Profile) => void; submitLabel: string }) {
  const [p, setP] = useState<Profile>(initial);
  const [error, setError] = useState<string | null>(null);
  const niche = getNiche(p.niche);

  const num = (k: NumKey) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value.replace(/\s/g, "").replace(",", ".");
    setP({ ...p, [k]: v === "" ? 0 : Number(v) });
  };

  const submit = (profile: Profile, sample = false) => {
    const parsed = ProfileSchema.safeParse(profile);
    if (!parsed.success || profile.leads <= 0 || profile.avgCheck <= 0 || profile.conversion <= 0) {
      setError("Заполните хотя бы обращения, конверсию и средний чек — остальное можно примерно.");
      haptic("error");
      return;
    }
    setError(null);
    saveProfile(parsed.data);
    track(sample ? "sample_used" : "profile_saved");
    haptic("success");
    onSaved?.(parsed.data);
  };

  const fields: { k: NumKey; label: string; hint: string; suffix?: string }[] = [
    { k: "leads", label: "Обращений в месяц", hint: "Звонки, сообщения, заявки — все, кто спросил о записи" },
    { k: "conversion", label: "Из них покупают", hint: "Сколько процентов обращений становятся клиентами", suffix: "%" },
    { k: "avgCheck", label: "Средний чек", hint: `Сколько в среднем стоит один ${niche.unit}`, suffix: "₽" },
    { k: "returnRate", label: "Возвращаются", hint: "Сколько новых клиентов приходят повторно", suffix: "%" },
    { k: "frequency", label: "Покупок в год", hint: `Сколько раз в год постоянный клиент делает «${niche.unit}»` },
    { k: "margin", label: "Маржа", hint: "Какая доля чека остаётся после материалов и зарплаты мастеров", suffix: "%" },
    { k: "referralShare", label: "По рекомендации", hint: "Сколько новых клиентов пришли по совету знакомых", suffix: "%" },
  ];

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit(p);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm text-cream-dim">Название</span>
          <input className="field" value={p.name} maxLength={80} placeholder="Студия «Лаванда»" onChange={(e) => setP({ ...p, name: e.target.value })} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm text-cream-dim">Город</span>
          <input className="field" value={p.city} maxLength={60} placeholder="Екатеринбург" onChange={(e) => setP({ ...p, city: e.target.value })} />
        </label>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-sm text-cream-dim">Ниша</span>
        <select className="field" value={p.niche} onChange={(e) => setP({ ...p, niche: e.target.value as Profile["niche"] })}>
          {NICHES.map((n) => (
            <option key={n.id} value={n.id}>
              {n.title}
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((f) => (
          <label key={f.k} className="block">
            <span className="mb-1.5 block text-sm text-cream-dim">{f.label}</span>
            <span className="relative block">
              <input
                className="field pr-10"
                inputMode="decimal"
                value={p[f.k] === 0 ? "" : String(p[f.k])}
                placeholder="0"
                onChange={num(f.k)}
              />
              {f.suffix && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted">{f.suffix}</span>}
            </span>
            <span className="mt-1 block text-xs text-muted">{f.hint}</span>
          </label>
        ))}
      </div>

      {error && <p className="rounded-xl bg-bad/10 px-4 py-3 text-sm text-bad">{error}</p>}

      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn btn-primary">
          {submitLabel}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setP(SAMPLE_PROFILE);
            submit(SAMPLE_PROFILE, true);
          }}
        >
          Посмотреть на примере салона
        </button>
      </div>
      <p className="text-xs text-muted">Цифры хранятся только на вашем устройстве. Примерные значения — тоже нормально.</p>
    </form>
  );
}
