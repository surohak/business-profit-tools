"use client";

import { tg } from "./telegram";
import { track } from "./store";

/** Saves a result, then opens the best share route for the platform. */
export async function shareResult(tool: "xray" | "reviews" | "bundles", payload: unknown, text: string): Promise<string | null> {
  const res = await fetch("/api/share", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ tool, payload }),
  });
  if (!res.ok) return null;
  const { id } = (await res.json()) as { id: string };
  const url = `${window.location.origin}/r/${id}`;
  track("share_created", tool);

  const app = tg() as (ReturnType<typeof tg> & { openTelegramLink?: (u: string) => void }) | null;
  if (app?.openTelegramLink) {
    app.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`);
  } else if (navigator.share) {
    await navigator.share({ url, text }).catch(() => {});
  } else {
    await navigator.clipboard.writeText(`${text}\n${url}`).catch(() => {});
  }
  return url;
}
