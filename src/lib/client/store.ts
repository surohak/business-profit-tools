"use client";

import { useSyncExternalStore } from "react";
import { EMPTY_PROFILE, ProfileSchema, type Profile } from "../profile";
import { tg } from "./telegram";

// The shared business profile lives in localStorage. Every tool reads it
// through useProfile(), so the owner enters their numbers once.

const KEY = "pa-novomu:profile:v1";
const listeners = new Set<() => void>();
let cache: Profile | null = null;

function read(): Profile {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? ProfileSchema.safeParse(JSON.parse(raw)) : null;
    cache = parsed?.success ? parsed.data : EMPTY_PROFILE;
  } catch {
    cache = EMPTY_PROFILE;
  }
  return cache;
}

export function saveProfile(p: Profile) {
  cache = p;
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* private mode: keep it in memory */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useProfile(): Profile {
  return useSyncExternalStore(subscribe, read, () => EMPTY_PROFILE);
}

// ---------- per-tool last result ----------

export function saveLast(tool: string, value: unknown) {
  try {
    localStorage.setItem(`pa-novomu:last:${tool}`, JSON.stringify(value));
  } catch {}
}

export function loadLast<T>(tool: string): T | null {
  try {
    const raw = localStorage.getItem(`pa-novomu:last:${tool}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

// ---------- funnel events ----------

function visitorId(): string {
  const k = "pa-novomu:visitor";
  try {
    let v = localStorage.getItem(k);
    if (!v) {
      v = crypto.randomUUID();
      localStorage.setItem(k, v);
    }
    return v;
  } catch {
    return "anonymous-visitor";
  }
}

export function isTelegram(): boolean {
  return tg() !== null;
}

export function track(name: string, tool?: string) {
  if (typeof window === "undefined") return;
  const body = JSON.stringify({ visitor: visitorId(), name, tool, source: isTelegram() ? "telegram" : "web" });
  if (navigator.sendBeacon) {
    navigator.sendBeacon("/api/event", new Blob([body], { type: "application/json" }));
  } else {
    fetch("/api/event", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
  }
}
