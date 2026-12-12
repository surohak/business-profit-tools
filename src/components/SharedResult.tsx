"use client";

import Link from "next/link";
import { useEffect } from "react";
import { NICHES, getNiche } from "@/lib/niches";
import { getTool } from "@/lib/tools";
import { track } from "@/lib/client/store";
import { LeverBars, PlanView, XrayHeadline } from "@/components/xray/XrayView";
import { StudioCta } from "@/components/ui";
import type { XraySharePayload } from "@/lib/xray-plan";
import type { ReviewsSharePayload } from "@/lib/reviews";
import type { BundlesSharePayload } from "@/lib/bundles";
import { ReviewsResultView } from "@/components/reviews/ReviewsView";
import { BundlesResultView } from "@/components/bundles/BundlesView";

/** Read-only view of a shared result, with the way into the tool for the person who received it. */
export function SharedResult({ tool, payload }: { tool: string; payload: unknown }) {
  useEffect(() => track("share_opened", tool), [tool]);
  const meta = getTool(tool);
  const p = (payload ?? {}) as { name?: string; niche?: string; xray?: unknown; result?: unknown };
  // xray stores the niche id, reviews and bundles store its title
  const nicheTitle = NICHES.some((n) => n.id === p.niche) ? getNiche(p.niche).title : p.niche;
  const who = p.name || nicheTitle || "Сервисный бизнес";
  const complete = tool === "xray" ? Boolean(p.xray) : Boolean(p.result);
  if (!meta || !complete) {
    return (
      <div className="mx-auto max-w-xl text-center">
        <h1 className="font-serif text-4xl font-semibold">Результат недоступен</h1>
        <Link href="/" className="btn btn-primary mt-6">
          Открыть инструменты
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="card flex flex-col gap-4 border-accent/30 p-5 sm:flex-row sm:items-center">
        <p className="flex-1 text-sm text-cream-dim">
          С вами поделились результатом инструмента «{meta?.title}». Хотите такой же разбор для своего бизнеса? Это бесплатно и
          займёт пару минут.
        </p>
        <Link href={meta?.href ?? "/"} className="btn btn-primary shrink-0">
          Проверить свой бизнес
        </Link>
      </div>

      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-accent">{meta?.title}</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">{who}</h1>
      </div>

      {tool === "xray" && <XrayShared payload={payload as XraySharePayload} />}
      {tool === "reviews" && <ReviewsResultView result={(payload as ReviewsSharePayload).result} readOnly />}
      {tool === "bundles" && <BundlesResultView result={(payload as BundlesSharePayload).result} readOnly />}

      <StudioCta
        tool={`share-${tool}`}
        title="Нужна помощь с внедрением?"
        text="Студия «Бизнес пА-новому» проведёт бесплатную 15-минутную диагностику и подскажет, с чего начать."
      />
    </div>
  );
}

function XrayShared({ payload }: { payload: XraySharePayload }) {
  return (
    <div className="space-y-8">
      <XrayHeadline xray={payload.xray} />
      <LeverBars xray={payload.xray} />
      <PlanView plan={payload.plan} source={payload.source} />
    </div>
  );
}
