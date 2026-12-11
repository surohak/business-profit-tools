import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { loadShare } from "@/lib/server/db";
import { shareHeadline } from "@/lib/share-text";
import { SharedResult } from "@/components/SharedResult";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const share = await loadShare(id);
  const h = shareHeadline(share);
  return {
    title: `${h.eyebrow}: ${h.big}`,
    description: h.line,
    openGraph: { title: `${h.eyebrow}: ${h.big}`, description: h.line, type: "website" },
  };
}

export default function SharePage({ params }: Props) {
  return (
    <Suspense fallback={<div className="skeleton mx-auto h-64 max-w-4xl" />}>
      <Shared params={params} />
    </Suspense>
  );
}

async function Shared({ params }: Props) {
  const { id } = await params;
  const share = await loadShare(id);
  if (!share) {
    return (
      <div className="mx-auto max-w-xl text-center">
        <h1 className="font-serif text-4xl font-semibold">Ссылка не найдена</h1>
        <p className="mt-3 text-cream-dim">Возможно, в ней опечатка. Но свой бизнес можно проверить прямо сейчас.</p>
        <Link href="/" className="btn btn-primary mt-6">
          Открыть инструменты
        </Link>
      </div>
    );
  }
  return <SharedResult tool={share.tool} payload={share.payload} />;
}
