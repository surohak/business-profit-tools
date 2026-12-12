import { z } from "zod";
import { saveShare, takeAiQuota, clientIp } from "@/lib/server/db";
import { PlanSchema } from "@/lib/xray-plan";
import { ReviewsResultSchema } from "@/lib/reviews";
import { BundlesResultSchema } from "@/lib/bundles";

// Only real tool results can be stored: each tool has its own shape, so the share
// page can never be used to host arbitrary text under the studio's name.
const Name = z.string().max(80).default("");
const Niche = z.string().max(60).default("");

const XrayShape = z.object({
  name: Name,
  city: z.string().max(60).default(""),
  niche: Niche,
  xray: z.object({
    newClients: z.number(),
    revenue: z.number(),
    profit: z.number(),
    totalGain: z.number(),
    focusGain: z.number(),
    levers: z
      .array(
        z.object({
          id: z.enum(["conversion", "check", "returnRate", "frequency", "referrals"]),
          title: z.string().max(80),
          current: z.number(),
          target: z.number(),
          unit: z.string().max(20),
          gain: z.number(),
          services: z.array(z.string().max(30)).max(5),
        }),
      )
      .max(5),
  }),
  plan: PlanSchema,
  source: z.enum(["ai", "rules"]),
});

const BodySchema = z.discriminatedUnion("tool", [
  z.object({ tool: z.literal("xray"), payload: XrayShape }),
  z.object({ tool: z.literal("reviews"), payload: z.object({ name: Name, niche: Niche, result: ReviewsResultSchema }) }),
  z.object({ tool: z.literal("bundles"), payload: z.object({ name: Name, niche: Niche, result: BundlesResultSchema }) }),
]);

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 100_000) return Response.json({ error: "too_large" }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(raw || "null");
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  // shares are cheap but not free: they share the per-IP hourly budget's table, with a looser limit
  if (!(await takeAiQuota(`share:${clientIp(req)}`, 30))) return Response.json({ error: "limit" }, { status: 429 });
  const id = await saveShare(parsed.data.tool, parsed.data.payload);
  return Response.json({ id });
}
