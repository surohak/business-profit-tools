import { z } from "zod";
import { saveShare } from "@/lib/server/db";

const BodySchema = z.object({
  tool: z.enum(["xray", "reviews", "bundles"]),
  payload: z.unknown(),
});

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 100_000) return Response.json({ error: "too_large" }, { status: 413 });
  const parsed = BodySchema.safeParse(JSON.parse(raw || "null"));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const id = await saveShare(parsed.data.tool, parsed.data.payload);
  return Response.json({ id });
}
