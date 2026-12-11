"use client";

import { useEffect, useState } from "react";

// Minimal typing for the parts of Telegram WebApp we use.
interface TgButton {
  show(): void;
  hide(): void;
  onClick(cb: () => void): void;
  offClick(cb: () => void): void;
}

interface TgWebApp {
  initData: string;
  initDataUnsafe?: { user?: { first_name?: string } };
  colorScheme?: "light" | "dark";
  ready(): void;
  expand(): void;
  setHeaderColor?(color: string): void;
  setBackgroundColor?(color: string): void;
  BackButton: TgButton;
  HapticFeedback?: { notificationOccurred(type: "success" | "error" | "warning"): void };
  openLink?(url: string): void;
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TgWebApp };
  }
}

export function tg(): TgWebApp | null {
  if (typeof window === "undefined") return null;
  const app = window.Telegram?.WebApp;
  return app?.initData ? app : null;
}

/** Called once from the app shell. */
export function useTelegramSetup(): { inTelegram: boolean; firstName?: string } {
  const [state, setState] = useState<{ inTelegram: boolean; firstName?: string }>({ inTelegram: false });
  useEffect(() => {
    const app = tg();
    if (!app) return;
    app.ready();
    app.expand();
    app.setHeaderColor?.("#1A140F");
    app.setBackgroundColor?.("#1A140F");
    document.documentElement.dataset.telegram = "1";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading an external SDK once on mount
    setState({ inTelegram: true, firstName: app.initDataUnsafe?.user?.first_name });
  }, []);
  return state;
}

/** Shows Telegram's native back button on inner pages. */
export function useTelegramBack(onBack: () => void, enabled: boolean) {
  useEffect(() => {
    const app = tg();
    if (!app || !enabled) return;
    app.BackButton.show();
    app.BackButton.onClick(onBack);
    return () => {
      app.BackButton.offClick(onBack);
      app.BackButton.hide();
    };
  }, [onBack, enabled]);
}

export function haptic(type: "success" | "error" | "warning" = "success") {
  tg()?.HapticFeedback?.notificationOccurred(type);
}

/** External links must leave the Mini App through openLink. */
export function openExternal(url: string) {
  const app = tg();
  if (app?.openLink) app.openLink(url);
  else window.open(url, "_blank", "noopener");
}
