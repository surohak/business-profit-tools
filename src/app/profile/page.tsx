"use client";

import { useRouter } from "next/navigation";
import { ProfileForm } from "@/components/ProfileForm";

export default function ProfilePage() {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-serif text-4xl font-semibold sm:text-5xl">Ваш бизнес в цифрах</h1>
      <p className="mt-3 text-cream-dim">
        Заполните один раз — эти цифры используют все инструменты. Можно примерно: точность до 10–20% не меняет выводы.
      </p>
      <div className="card mt-8 p-5 sm:p-7">
        <ProfileForm submitLabel="Сохранить и открыть рентген" onSaved={() => router.push("/xray")} />
      </div>
    </div>
  );
}
