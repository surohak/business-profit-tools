"use client";

import { tg } from "./telegram";
import { track } from "./store";

export type ShareOutcome = { url: string; how: "telegram" | "sheet" | "copied" | "shown" } | { error: "limit" | "failed" };

/**
 * Saves a result and opens the best share route for the platform. The link is
 * always returned, so the page can show it even if the share sheet is cancelled.
 */
export async function shareResult(tool: "xray" | "reviews" | "bundles", payload: unknown, text: string): Promise<ShareOutcome> {
  let url: string;
  try {
    const res = await fetch("/api/share", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tool, payload }),
    });
    if (!res.ok) return { error: res.status === 429 ? "limit" : "failed" };
    const { id } = (await res.json()) as { id: string };
    url = `${window.location.origin}/r/${id}`;
  } catch {
    return { error: "failed" };
  }
  track("share_created", tool);

  const app = tg() as (ReturnType<typeof tg> & { openTelegramLink?: (u: string) => void }) | null;
  if (app?.openTelegramLink && app.initData) {
    app.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`);
    return { url, how: "telegram" };
  }
  // the native sheet suits phones; on a computer copying the link is what people expect
  const touch = window.matchMedia?.("(pointer: coarse)").matches;
  if (touch && navigator.share) {
    void navigator.share({ url, text }).catch(() => {});
    return { url, how: "sheet" };
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return { url, how: "copied" };
  } catch {
    return { url, how: "shown" };
  }
}
