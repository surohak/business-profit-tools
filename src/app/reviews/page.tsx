"use client";

import { useEffect, useRef, useState } from "react";
import { getNiche } from "@/lib/niches";
import { isProfileFilled } from "@/lib/profile";
import { MAX_REVIEWS, MAX_REVIEWS_CHARS, SAMPLE_REVIEWS, splitReviews, type ReviewsResult, type ReviewsSharePayload } from "@/lib/reviews";
import { loadLast, saveLast, track, useProfile } from "@/lib/client/store";
import { haptic } from "@/lib/client/telegram";
import { ReviewsResultView } from "@/components/reviews/ReviewsView";
import { ShareButton, StudioCta, ThinkingCard } from "@/components/ui";

interface Saved {
  text: string;
  result: ReviewsResult;
}

function plural(n: number) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return "отзыв";
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "отзыва";
  return "отзывов";
}

export default function ReviewsPage() {
  const profile = useProfile();
  const filled = isProfileFilled(profile);
  const niche = getNiche(profile.niche);

  const [text, setText] = useState("");
  const [result, setResult] = useState<ReviewsResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  // the last result comes back after hydration, so server and client render the same first frame
  useEffect(() => {
    const saved = loadLast<Saved>("reviews");
    if (saved) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring from localStorage once
      setText(saved.text);
      setResult(saved.result);
    }
  }, []);

  const reviews = splitReviews(text);
  const tooLong = text.length > MAX_REVIEWS_CHARS;

  const run = async () => {
    setError(null);
    setNotice(null);
    setUnavailable(null);
    let list = reviews;
    if (list.length === 0) {
      setError("Вставьте хотя бы один отзыв");
      return;
    }
    if (text.trim().length < 10) {
      setError("Слишком короткий текст — вставьте отзыв целиком");
      return;
    }
    let body = text;
    if (list.length > MAX_REVIEWS) {
      list = list.slice(0, MAX_REVIEWS);
      body = list.join("\n\n");
      setNotice(`Взяли первые ${MAX_REVIEWS} отзывов — остальные отброшены.`);
    }
    if (body.length > MAX_REVIEWS_CHARS) {
      body = body.slice(0, MAX_REVIEWS_CHARS);
      setNotice(`Текст длиннее ${MAX_REVIEWS_CHARS} символов — разбираем только начало.`);
    }
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setLoading(true);
    track("tool_run", "reviews");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: body, name: profile.name, city: profile.city, niche: filled ? profile.niche : undefined }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        setError("Не удалось разобрать текст. Проверьте, что отзывов не больше 30, а текст не длиннее 15 000 символов.");
        return;
      }
      const data = (await res.json()) as { source: "ai" | "rules"; result?: ReviewsResult; note?: string };
      if (data.source === "ai" && data.result) {
        setResult(data.result);
        saveLast("reviews", { text, result: data.result } satisfies Saved);
        track("result_shown", "reviews");
        haptic("success");
      } else {
        track("ai_failed", "reviews");
        setUnavailable(data.note === "limit" ? "Лимит запросов на этот час исчерпан, попробуйте позже." : "ИИ сейчас недоступен, попробуйте через минуту.");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        track("ai_failed", "reviews");
        setUnavailable("ИИ сейчас недоступен, попробуйте через минуту.");
      }
    } finally {
      if (abort.current === ctrl) setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-accent">Разбор отзывов</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">Что на самом деле думают клиенты</h1>
        <p className="mt-3 text-cream-dim">
          Вставьте отзывы с Яндекс Карт, 2ГИС, Авито или ВК — найдём, что раздражает клиентов, и напишем ответ на каждый отзыв.
        </p>
      </div>

      <div className="card space-y-3 p-4 sm:p-6">
        <textarea
          className="field w-full"
          rows={10}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Вставьте отзывы: каждый с новой строки или через пустую строку"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <span className={tooLong || reviews.length > MAX_REVIEWS ? "text-bad" : ""}>
            {reviews.length} {plural(reviews.length)} · {text.length}/{MAX_REVIEWS_CHARS}
          </span>
          <button type="button" className="inline-flex min-h-10 items-center text-accent hover:underline" onClick={() => setText(SAMPLE_REVIEWS)}>
            Вставить пример
          </button>
        </div>
        {(tooLong || reviews.length > MAX_REVIEWS) && (
          <p className="text-xs text-muted">Максимум {MAX_REVIEWS} отзывов и {MAX_REVIEWS_CHARS} символов — лишнее будет отброшено.</p>
        )}
        <button className="btn btn-primary w-full sm:w-auto" onClick={() => void run()} disabled={loading || reviews.length === 0}>
          Разобрать отзывы
        </button>
        {error && <p className="text-sm text-bad">{error}</p>}
        {notice && <p className="text-sm text-cream-dim">{notice}</p>}
        {unavailable && <p className="card p-4 text-sm text-cream-dim">{unavailable}</p>}
      </div>

      {loading && <ThinkingCard lines={["Читаю отзывы…", "Ищу повторяющиеся темы и пишу ответы"]} />}

      {result && !loading && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <ShareButton
              tool="reviews"
              getPayload={(): ReviewsSharePayload => ({ name: profile.name, niche: filled ? niche.title : "", result: result! })}
              text="Разбор отзывов клиентов с готовыми ответами:"
            />
          </div>
          <ReviewsResultView result={result} />
        </>
      )}

      <StudioCta
        tool="reviews"
        title="Навести порядок в сервисе вместе со студией"
        text="На бесплатной диагностике разберём ваши отзывы и подберём, что исправить в первую очередь."
      />
    </div>
  );
}
