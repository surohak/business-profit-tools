import { z } from "zod";
import { EVENT_NAMES, recordEvent } from "@/lib/server/db";

const BodySchema = z.object({
  visitor: z.string().min(6).max(40),
  name: z.enum(EVENT_NAMES),
  tool: z.string().max(20).optional(),
  source: z.enum(["web", "telegram"]).optional(),
});

export async function POST(req: Request) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 204 });
  await recordEvent(parsed.data).catch((e) => console.error("event", e));
  return new Response(null, { status: 204 });
}
