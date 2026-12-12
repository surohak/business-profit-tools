import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { BetaContentBlockParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import type { z } from "zod";

export const AI_MODEL = "claude-sonnet-5-5";

let client: Anthropic | null = null;

export function aiConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

function getClient(): Anthropic {
  // one long try fits inside the routes' 120 s limit; overloads are handled by server-side fallbacks
  client ??= new Anthropic({ timeout: 100_000, maxRetries: 0 });
  return client;
}

export type AiOutcome<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "not_configured" | "refused" | "invalid" | "rate_limited" | "error" };

/**
 * One structured call: the answer is validated against `schema`.
 * Never throws; the caller decides what to show when it fails.
 */
export async function askStructured<S extends z.ZodType>(opts: {
  system: string;
  content: BetaContentBlockParam[];
  schema: S;
  maxTokens?: number;
  effort?: "low" | "medium" | "high";
}): Promise<AiOutcome<z.infer<S>>> {
  if (!aiConfigured()) return { ok: false, reason: "not_configured" };
  try {
    const response = await getClient().beta.messages.parse({
      model: AI_MODEL,
      max_tokens: opts.maxTokens ?? 8000,
      betas: ["server-side-fallback-2026-07-01"],
      // if a safety classifier declines, the API retries on a fallback model in the same call
      fallbacks: "default",
      system: opts.system,
      output_config: {
        effort: opts.effort ?? "medium",
        format: betaZodOutputFormat(opts.schema),
      },
      messages: [{ role: "user", content: opts.content }],
    });
    if (response.stop_reason === "refusal") return { ok: false, reason: "refused" };
    if (!response.parsed_output) return { ok: false, reason: "invalid" };
    return { ok: true, data: response.parsed_output as z.infer<S> };
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return { ok: false, reason: "rate_limited" };
    if (error instanceof Anthropic.APIError) {
      console.error(`AI error ${error.status}:`, error.message);
      return { ok: false, reason: "error" };
    }
    console.error("AI call failed:", error);
    return { ok: false, reason: "error" };
  }
}
