"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, type ReactNode } from "react";
import { TOOLS } from "@/lib/tools";
import { getNiche } from "@/lib/niches";
import { isProfileFilled } from "@/lib/profile";
import { track, useProfile } from "@/lib/client/store";
import { useTelegramBack, useTelegramSetup } from "@/lib/client/telegram";
import { BOOKING_URL } from "@/lib/services";
import { ExternalLink } from "./ExternalLink";

// usePathname() is runtime data under Cache Components, so everything that reads it
// sits in its own <Suspense> with a static fallback; the frame itself prerenders.
export function AppShell({ children }: { children: ReactNode }) {
  const profile = useProfile();
  const filled = isProfileFilled(profile);

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1280px]">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-dvh w-[290px] shrink-0 flex-col gap-6 border-r border-line px-6 py-8 lg:flex">
        <Logo />

        <Link
          href="/profile"
          className="card block p-4 transition hover:border-accent/50"
        >
          <div className="text-xs uppercase tracking-wider text-muted">Ваш бизнес</div>
          {filled ? (
            <>
              <div className="mt-1 truncate font-medium">{profile.name || getNiche(profile.niche).title}</div>
              <div className="mt-0.5 truncate text-sm text-cream-dim">
                {[profile.city, getNiche(profile.niche).title].filter(Boolean).join(" · ")}
              </div>
              <div className="mt-2 text-xs text-accent">Изменить цифры →</div>
            </>
          ) : (
            <>
              <div className="mt-1 font-medium">Профиль не заполнен</div>
              <div className="mt-2 text-xs text-accent">Заполнить за 1 минуту →</div>
            </>
          )}
        </Link>

        <Suspense fallback={<SidebarNav pathname="" />}>
          <LiveSidebarNav />
        </Suspense>

        <div className="mt-auto space-y-3 text-sm">
          <p className="text-cream-dim">
            Хотите, чтобы это внедрили за вас?
          </p>
          <ExternalLink href={BOOKING_URL} event="cta_click" tool="sidebar" className="btn btn-ghost w-full text-sm">
            Бесплатная диагностика
          </ExternalLink>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-ink/85 px-4 py-3 backdrop-blur lg:hidden">
          <Logo compact />
          <Link href="/profile" className="inline-flex min-h-10 items-center rounded-md border border-line px-3 text-xs text-cream-dim">
            {filled ? "Мой бизнес" : "Заполнить профиль"}
          </Link>
        </header>

        <main className="flex-1 px-4 pb-28 pt-6 sm:px-8 lg:px-12 lg:pb-16 lg:pt-10">{children}</main>

        {/* Bottom tabs (mobile, Telegram) */}
        <Suspense fallback={<BottomTabs pathname="" />}>
          <LiveBottomTabs />
        </Suspense>
        <Suspense>
          <ShellEffects />
        </Suspense>
      </div>
    </div>
  );
}

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="block leading-none">
      <span className={`font-serif font-bold tracking-wide ${compact ? "text-lg" : "text-xl"}`}>
        БИЗНЕС <span className="text-accent">ПА/НОВОМУ</span>
      </span>
      {!compact && <span className="mt-1 block text-xs tracking-wider text-muted">ИНСТРУМЕНТЫ РОСТА ПРИБЫЛИ</span>}
    </Link>
  );
}

function TabLink({ href, active, icon, label }: { href: string; active: boolean; icon: string; label: string }) {
  return (
    <Link href={href} className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] ${active ? "text-accent" : "text-muted"}`}>
      <span className="text-lg leading-none">{icon}</span>
      {label}
    </Link>
  );
}

function ShellEffects() {
  const pathname = usePathname();
  const router = useRouter();
  const { inTelegram } = useTelegramSetup();

  // one "open" per page view, client-side navigation included, so the funnel starts where people do
  useEffect(() => {
    track("open", pathname.split("/")[1] || "home");
  }, [pathname]);

  const goHome = useCallback(() => router.push("/"), [router]);
  useTelegramBack(goHome, inTelegram && pathname !== "/");
  return null;
}

function LiveSidebarNav() {
  return <SidebarNav pathname={usePathname()} />;
}

function LiveBottomTabs() {
  return <BottomTabs pathname={usePathname()} />;
}

function SidebarNav({ pathname }: { pathname: string }) {
  return (
    <nav className="flex flex-col gap-1">
      <div className="mb-1 text-xs uppercase tracking-wider text-muted">Инструменты</div>
      {TOOLS.map((t) => {
        const active = pathname.startsWith(t.href);
        return (
          <Link
            key={t.id}
            href={t.href}
            className={`group flex items-center gap-3 rounded-md px-3 py-2.5 transition ${
              active ? "bg-accent/12 text-cream" : "text-cream-dim hover:bg-cream/5 hover:text-cream"
            }`}
          >
            <span
              className={`grid size-9 shrink-0 place-items-center rounded-lg text-lg ${
                active ? "bg-accent text-accent-ink" : "bg-ink-3 text-accent"
              }`}
            >
              {t.icon}
            </span>
            <span className="min-w-0">
              <span className="block font-medium">{t.title}</span>
              <span className="block truncate text-xs text-muted">{t.direction}</span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

function BottomTabs({ pathname }: { pathname: string }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-line bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <TabLink href="/" active={pathname === "/"} icon="⌂" label="Главная" />
      {TOOLS.map((t) => (
        <TabLink key={t.id} href={t.href} active={pathname.startsWith(t.href)} icon={t.icon} label={t.short} />
      ))}
    </nav>
  );
}
