"use client";

import type { ReactNode } from "react";
import { track } from "@/lib/client/store";
import { openExternal, tg } from "@/lib/client/telegram";

/** Link that leaves the app: tracked, and opened through Telegram when inside the Mini App. */
export function ExternalLink({
  href,
  children,
  className,
  event = "cta_click",
  tool,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  event?: string;
  tool?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className={className}
      onClick={(e) => {
        track(event, tool);
        if (tg()) {
          e.preventDefault();
          openExternal(href);
        }
      }}
    >
      {children}
    </a>
  );
}
