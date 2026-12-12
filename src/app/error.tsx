"use client";

import Link from "next/link";

/** Last-resort screen: something broke while rendering a page. */
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <h1 className="font-serif text-4xl font-semibold">Что-то пошло не так</h1>
      <p className="mt-3 text-cream-dim">Попробуйте ещё раз — ваши цифры сохранены на устройстве.</p>
      <div className="mt-6 flex justify-center gap-3">
        <button className="btn btn-primary" onClick={reset}>
          Повторить
        </button>
        <Link href="/" className="btn btn-ghost">
          На главную
        </Link>
      </div>
    </div>
  );
}
