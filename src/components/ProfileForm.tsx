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

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<NumKey, string>>>({});

  // what the owner typed, kept as text so "1," can become "1,5"
  const [raw, setRaw] = useState<Record<NumKey, string>>(() => toRaw(initial));

  const num = (k: NumKey) => (e: React.ChangeEvent<HTMLInputElement>) => {
    // digits and one decimal separator only: letters never reach the number
    const typed = e.target.value.replace(/[^\d.,]/g, "").replace(/([.,].*)[.,]/g, "$1");
    const n = typed === "" ? 0 : Number.parseFloat(typed.replace(",", "."));
    setRaw({ ...raw, [k]: typed });
    setP({ ...p, [k]: Number.isFinite(n) ? n : 0 });
    if (fieldErrors[k]) setFieldErrors({ ...fieldErrors, [k]: undefined });
  };

  const submit = (profile: Profile, sample = false) => {
    const errs = validate(profile);
    const parsed = ProfileSchema.safeParse(profile);
    if (Object.keys(errs).length > 0 || !parsed.success) {
      setFieldErrors(errs);
      setError("Проверьте отмеченные поля — примерные значения подойдут.");
      haptic("error");
      const first = FIELD_ORDER.find((k) => errs[k]);
      if (first) {
        const el = document.getElementById(`f-${first}`);
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
        el?.focus({ preventScroll: true });
      }
      return;
    }
    setFieldErrors({});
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
                id={`f-${f.k}`}
                className={`field pr-10 ${fieldErrors[f.k] ? "border-bad!" : ""}`}
                inputMode="decimal"
                value={raw[f.k]}
                placeholder="0"
                aria-invalid={fieldErrors[f.k] ? true : undefined}
                aria-describedby={`h-${f.k}`}
                onChange={num(f.k)}
              />
              {f.suffix && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted">{f.suffix}</span>}
            </span>
            <span id={`h-${f.k}`} className={`mt-1 block text-xs ${fieldErrors[f.k] ? "text-bad" : "text-muted"}`}>
              {fieldErrors[f.k] ?? f.hint}
            </span>
          </label>
        ))}
      </div>

      {error && <p className="rounded-md bg-bad/10 px-4 py-3 text-sm text-bad">{error}</p>}

      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn btn-primary">
          {submitLabel}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setP(SAMPLE_PROFILE);
            setRaw(toRaw(SAMPLE_PROFILE));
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

function toRaw(p: Profile): Record<NumKey, string> {
  const out = {} as Record<NumKey, string>;
  for (const k of FIELD_ORDER) out[k] = p[k] === 0 && k !== "returnRate" && k !== "referralShare" ? "" : String(p[k]).replace(".", ",");
  return out;
}

const FIELD_ORDER: NumKey[] = ["leads", "conversion", "avgCheck", "returnRate", "frequency", "margin", "referralShare"];

/** Plain-language message per field; empty object when the profile is usable. */
function validate(p: Profile): Partial<Record<NumKey, string>> {
  const e: Partial<Record<NumKey, string>> = {};
  const pct = (k: NumKey, max = 100) => {
    if (p[k] < 0 || p[k] > max) e[k] = `Введите процент от 0 до ${max}`;
  };
  if (p.leads <= 0) e.leads = "Сколько обращений в месяц — хотя бы примерно";
  else if (p.leads > 1_000_000) e.leads = "Слишком большое число";
  if (p.conversion <= 0) e.conversion = "Какой процент обращений покупает — хотя бы примерно";
  else pct("conversion");
  if (p.avgCheck <= 0) e.avgCheck = "Средний чек в рублях — хотя бы примерно";
  else if (p.avgCheck > 10_000_000) e.avgCheck = "Слишком большое число";
  pct("returnRate");
  if (p.frequency < 1 || p.frequency > 365) e.frequency = "От 1 до 365 раз в год";
  if (p.margin < 1 || p.margin > 100) e.margin = "Введите процент от 1 до 100";
  pct("referralShare", 95);
  return e;
}
