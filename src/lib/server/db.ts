import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

// Neon Postgres for three small jobs: shared results, the AI rate limit, and
// funnel events. Without DATABASE_URL (local runs) every function degrades:
// shares live in memory, no rate limit, events are dropped.

let sql: NeonQueryFunction<false, false> | null = null;
let ready: Promise<void> | null = null;

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  sql ??= neon(url);
  ready ??= (async () => {
    await sql!`CREATE TABLE IF NOT EXISTS shares (
      id text PRIMARY KEY,
      tool text NOT NULL,
      payload jsonb NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    )`;
    await sql!`CREATE TABLE IF NOT EXISTS ai_calls (
      ip text NOT NULL,
      at timestamptz NOT NULL DEFAULT now()
    )`;
    await sql!`CREATE INDEX IF NOT EXISTS ai_calls_ip_at ON ai_calls (ip, at)`;
    await sql!`CREATE TABLE IF NOT EXISTS events (
      id bigserial PRIMARY KEY,
      visitor text NOT NULL,
      name text NOT NULL,
      tool text,
      source text,
      at timestamptz NOT NULL DEFAULT now()
    )`;
  })();
  return sql;
}

async function withDb() {
  const q = db();
  if (!q) return null;
  try {
    await ready;
  } catch (e) {
    ready = null; // a failed setup (cold start, Neon waking up) is retried on the next call
    throw e;
  }
  return q;
}

// ---------- shares ----------

// route handlers and pages are bundled apart, so the local fallback store lives on globalThis
const g = globalThis as { __memoryShares?: Map<string, { tool: string; payload: unknown }> };
const memoryShares = (g.__memoryShares ??= new Map());

export async function saveShare(tool: string, payload: unknown): Promise<string> {
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 10);
  const q = await withDb();
  if (!q) {
    memoryShares.set(id, { tool, payload });
    return id;
  }
  await q`INSERT INTO shares (id, tool, payload) VALUES (${id}, ${tool}, ${JSON.stringify(payload)}::jsonb)`;
  return id;
}

export async function loadShare(id: string): Promise<{ tool: string; payload: unknown } | null> {
  if (!/^[a-f0-9]{10}$/.test(id)) return null;
  const q = await withDb();
  if (!q) return memoryShares.get(id) ?? null;
  const rows = await q`SELECT tool, payload FROM shares WHERE id = ${id}`;
  return rows[0] ? { tool: rows[0].tool as string, payload: rows[0].payload } : null;
}

// ---------- rate limit ----------

const LIMIT_PER_HOUR = 10;

/**
 * Records one AI call for this IP; returns false when the hourly limit is used up.
 * Count and insert are one statement, so parallel requests cannot all slip under the limit.
 * If the database is down, AI still works (fail open) rather than breaking the tools.
 */
export async function takeAiQuota(ip: string, limit = LIMIT_PER_HOUR): Promise<boolean> {
  try {
    const q = await withDb();
    if (!q) return true;
    const rows = await q`
      INSERT INTO ai_calls (ip)
      SELECT ${ip}
      WHERE pg_try_advisory_xact_lock(hashtext(${ip}))
        AND (SELECT count(*) FROM ai_calls WHERE ip = ${ip} AND at > now() - interval '1 hour') < ${limit}
      RETURNING 1`;
    // keep the table small
    if (Math.random() < 0.05) await q`DELETE FROM ai_calls WHERE at < now() - interval '1 day'`;
    return rows.length > 0;
  } catch (e) {
    console.warn("ai quota check failed, allowing the call", e);
    return true;
  }
}

// ---------- funnel events ----------

export const EVENT_NAMES = [
  "open",
  "profile_saved",
  "sample_used",
  "tool_run",
  "result_shown",
  "ai_failed",
  "share_created",
  "share_opened",
  "cta_click",
] as const;
export type EventName = (typeof EVENT_NAMES)[number];

export async function recordEvent(e: { visitor: string; name: EventName; tool?: string; source?: string }) {
  const q = await withDb();
  if (!q) return;
  await q`INSERT INTO events (visitor, name, tool, source) VALUES (${e.visitor}, ${e.name}, ${e.tool ?? null}, ${e.source ?? null})`;
}

export interface FunnelRow {
  tool: string;
  name: string;
  visitors: number;
}

export async function funnel(days = 30): Promise<FunnelRow[] | null> {
  const q = await withDb();
  if (!q) return null;
  const rows = await q`
    SELECT coalesce(tool, '-') AS tool, name, count(DISTINCT visitor)::int AS visitors
    FROM events WHERE at > now() - make_interval(days => ${days})
    GROUP BY 1, 2 ORDER BY 1, 3 DESC`;
  return rows as FunnelRow[];
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}
