"use client";

import { useState, type ReactNode } from "react";
import { SERVICES, serviceUrl, type ServiceId, BOOKING_URL } from "@/lib/services";
import { ExternalLink } from "./ExternalLink";
import { haptic } from "@/lib/client/telegram";
import { shareResult, type ShareOutcome } from "@/lib/client/share";

export function CopyButton({ text, label = "Скопировать" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex min-h-9 shrink-0 items-center rounded-md border border-line px-3 text-xs text-cream-dim transition hover:border-accent hover:text-cream"
      onClick={async () => {
        const ok = await copyText(text);
        setDone(ok);
        if (ok) {
          haptic("success");
          setTimeout(() => setDone(false), 1600);
        }
      }}
    >
      {done ? "Скопировано ✓" : label}
    </button>
  );
}

export function ServiceChips({ ids, tool }: { ids: ServiceId[]; tool: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {ids.map((id) => (
        <ExternalLink
          key={id}
          href={serviceUrl(id)}
          tool={tool}
          className="rounded-md border border-line-2 px-3 py-1 text-xs font-medium text-accent-2 transition hover:border-accent hover:bg-accent/10"
        >
          {SERVICES[id].title} ↗
        </ExternalLink>
      ))}
    </div>
  );
}

export function SourceBadge({ source, note }: { source: "ai" | "rules"; note?: string }) {
  if (source === "ai") {
    return <span className="rounded-md bg-good/10 px-3 py-1 text-xs text-good">Составлено ИИ под ваши цифры</span>;
  }
  const why = note === "limit" ? "лимит запросов на этот час исчерпан" : "ИИ сейчас недоступен";
  return <span className="rounded-md bg-cream/8 px-3 py-1 text-xs text-cream-dim">Базовый план: {why}</span>;
}

export function StudioCta({ tool, title, text }: { tool: string; title: string; text: string }) {
  return (
    <div className="card flex flex-col gap-4 border-accent/25 bg-gradient-to-br from-accent/10 to-transparent p-6 sm:flex-row sm:items-center">
      <div className="flex-1">
        <div className="font-serif text-2xl font-semibold">{title}</div>
        <p className="mt-1 text-sm text-cream-dim">{text}</p>
      </div>
      <ExternalLink href={BOOKING_URL} tool={tool} className="btn btn-primary shrink-0">
        Бесплатная диагностика
      </ExternalLink>
    </div>
  );
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-4">
      <h2 className="font-serif text-3xl font-semibold">{children}</h2>
      {sub && <p className="mt-1 text-sm text-cream-dim">{sub}</p>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

export function ThinkingCard({ lines }: { lines: string[] }) {
  return (
    <div className="card space-y-3 p-6">
      <div className="flex items-center gap-3 text-sm text-cream-dim">
        <span className="inline-block size-2 animate-pulse rounded-full bg-accent" />
        {lines[0]}
      </div>
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-20 w-full" />
      {lines.slice(1).map((l) => (
        <p key={l} className="text-xs text-muted">
          {l}
        </p>
      ))}
    </div>
  );
}

/** Clipboard API first; the old execCommand route for browsers and webviews that block it. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

/** Share button that saves the result and then keeps the link on screen, whatever the share route did. */
export function ShareButton({
  tool,
  getPayload,
  text,
  disabled,
}: {
  tool: "xray" | "reviews" | "bundles";
  getPayload: () => unknown;
  text: string;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<ShareOutcome | null>(null);
  const msg =
    !out ? null
    : "error" in out ? (out.error === "limit" ? "Слишком много ссылок за час, попробуйте позже" : "Не удалось создать ссылку, попробуйте ещё раз")
    : out.how === "copied" ? "Ссылка скопирована — отправьте её коллеге"
    : out.how === "telegram" ? "Выберите чат в Telegram"
    : "Ссылка готова — отправьте её коллеге";
  return (
    <div className="space-y-2">
      <button
        className="btn btn-ghost"
        disabled={disabled || busy}
        onClick={async () => {
          setBusy(true);
          setOut(await shareResult(tool, getPayload(), text));
          setBusy(false);
        }}
      >
        {busy ? "Создаю ссылку…" : "Поделиться результатом ↗"}
      </button>
      {msg && <p className={`text-sm ${out && "error" in out ? "text-bad" : "text-good"}`}>{msg}</p>}
      {out && "url" in out && (
        <div className="flex max-w-md items-center gap-2">
          <input className="field min-w-0 flex-1 text-sm" readOnly value={out.url} onFocus={(e) => e.target.select()} aria-label="Ссылка на результат" />
          <CopyButton text={out.url} />
        </div>
      )}
    </div>
  );
}
