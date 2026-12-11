"use client";

import { useRef, useState } from "react";
import { getNiche } from "@/lib/niches";
import { isProfileFilled } from "@/lib/profile";
import { SAMPLE_PRICE_LIST, type BundlesResult, type BundlesSharePayload } from "@/lib/bundles";
import { loadLast, saveLast, track, useProfile } from "@/lib/client/store";
import { shareResult } from "@/lib/client/share";
import { haptic } from "@/lib/client/telegram";
import { BundlesResultView } from "@/components/bundles/BundlesView";
import { ServiceChips, StudioCta, ThinkingCard } from "@/components/ui";

const MAX_SIDE = 1600;
const MAX_BYTES = 4 * 1024 * 1024;

async function compressImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("load"));
      el.src = url;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("ctx");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85).replace(/^data:[^,]*,/, "");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function BundlesPage() {
  const profile = useProfile();
  const [text, setText] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [imgError, setImgError] = useState<string | null>(null);
  const [result, setResult] = useState<BundlesResult | null>(() => loadLast<BundlesResult>("bundles"));
  const [loading, setLoading] = useState(false);
  const [unavailable, setUnavailable] = useState<string | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setImgError(null);
    try {
      const b64 = await compressImage(file);
      if (b64.length * 0.75 > MAX_BYTES) {
        setImgError("Фото слишком большое, попробуйте снять ближе или обрезать");
        return;
      }
      setImage(b64);
    } catch {
      setImgError("Не удалось прочитать фото, попробуйте другое");
    }
  };

  const canRun = (text.trim().length > 0 || image !== null) && !loading;

  const run = async () => {
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setLoading(true);
    setUnavailable(null);
    setShareMsg(null);
    track("tool_run", "bundles");
    try {
      const filled = isProfileFilled(profile);
      const res = await fetch("/api/bundles", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: text.trim() || undefined,
          image: image ?? undefined,
          profile: filled
            ? { name: profile.name, niche: profile.niche, avgCheck: profile.avgCheck, margin: profile.margin }
            : undefined,
        }),
        signal: ctrl.signal,
      });
      const data = (await res.json()) as { source?: "ai" | "rules"; result?: BundlesResult; note?: string };
      if (data.source === "ai" && data.result) {
        setResult(data.result);
        saveLast("bundles", data.result);
        track("result_shown", "bundles");
        haptic("success");
      } else {
        setUnavailable(data.note === "limit" ? "Лимит запросов на этот час исчерпан, попробуйте позже" : "ИИ сейчас недоступен, попробуйте через минуту");
        track("ai_failed", "bundles");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        setUnavailable("ИИ сейчас недоступен, попробуйте через минуту");
        track("ai_failed", "bundles");
      }
    } finally {
      if (abort.current === ctrl) setLoading(false);
    }
  };

  const onShare = async () => {
    if (!result) return;
    const payload: BundlesSharePayload = {
      name: profile.name,
      niche: isProfileFilled(profile) ? getNiche(profile.niche).title : "",
      result,
    };
    const url = await shareResult("bundles", payload, "Собрал пакеты услуг, чтобы поднять средний чек без скидок для всех:");
    setShareMsg(url ? "Ссылка готова — её можно отправить коллеге" : "Не удалось создать ссылку, попробуйте ещё раз");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-accent">Конструктор пакетов</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">Поднимите средний чек без скидок для всех</h1>
        <p className="mt-3 text-cream-dim">Сфотографируйте прайс или вставьте текстом — ИИ соберёт выгодные пакеты, уровни и фразы для допродаж.</p>
      </div>

      <div className="card space-y-4 p-5">
        {image ? (
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`data:image/jpeg;base64,${image}`} alt="Фото прайса" className="h-24 w-24 rounded-xl object-cover" />
            <button type="button" className="btn btn-ghost" onClick={() => setImage(null)}>
              Убрать фото
            </button>
          </div>
        ) : (
          <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-accent/40 p-6 text-center text-lg transition hover:bg-accent/5">
            📷 Сфотографировать прайс
            <span className="mt-1 text-xs text-muted">или выберите фото из галереи</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                void onFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
        )}
        {imgError && <p className="text-sm text-red-400">{imgError}</p>}

        <label className="block">
          <span className="mb-1 block text-sm text-cream-dim">или вставьте текстом</span>
          <textarea
            className="field min-h-40 w-full"
            maxLength={8000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Маникюр — 2000&#10;Педикюр — 2500"
          />
        </label>
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-primary" onClick={() => void run()} disabled={!canRun}>
            Собрать пакеты
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setText(SAMPLE_PRICE_LIST)}>
            Вставить пример
          </button>
        </div>
      </div>

      {unavailable && <p className="card p-4 text-sm text-cream-dim">{unavailable}</p>}
      {loading && <ThinkingCard lines={["Читаю прайс…", "Собираю пакеты и уровни"]} />}

      {result && !loading && (
        <div className="rise space-y-8">
          <BundlesResultView result={result} />
          <ServiceChips ids={["line", "value"]} tool="bundles" />
          <div>
            <button className="btn btn-ghost" onClick={() => void onShare()}>
              Поделиться результатом ↗
            </button>
            {shareMsg && <p className="mt-2 text-sm text-good">{shareMsg}</p>}
          </div>
          <StudioCta
            tool="bundles"
            title="Внедрить пакеты вместе со студией"
            text="За 15 минут на бесплатной диагностике разберём ваш прайс и подберём, что даст рост чека быстрее всего."
          />
        </div>
      )}
    </div>
  );
}
