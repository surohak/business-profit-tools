"use client";

import { useState, type ReactNode } from "react";
import { SERVICES, serviceUrl, type ServiceId, BOOKING_URL } from "@/lib/services";
import { ExternalLink } from "./ExternalLink";
import { haptic } from "@/lib/client/telegram";

export function CopyButton({ text, label = "Скопировать" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="shrink-0 rounded-md border border-line px-3 py-1 text-xs text-cream-dim transition hover:border-accent hover:text-cream"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          haptic("success");
          setTimeout(() => setDone(false), 1600);
        } catch {
          /* clipboard blocked: the text is still selectable */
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
