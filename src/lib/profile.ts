import { z } from "zod";
import type { NicheId } from "./niches";

// One business profile, filled once and read by every tool.
// Stored on the device (localStorage); sent to the server only with a tool request.

export const ProfileSchema = z.object({
  name: z.string().max(80),
  city: z.string().max(60),
  niche: z.enum(["beauty", "barber", "fitness", "kids", "clinic", "leisure", "repair", "other"]),
  /** leads (calls, messages, requests) per month */
  leads: z.number().min(0).max(1_000_000),
  /** % of leads that buy */
  conversion: z.number().min(0).max(100),
  /** average check, ₽ */
  avgCheck: z.number().min(0).max(10_000_000),
  /** % of new clients who come back */
  returnRate: z.number().min(0).max(100),
  /** purchases per year by a returning client */
  frequency: z.number().min(1).max(365),
  /** gross margin, % */
  margin: z.number().min(1).max(100),
  /** % of new clients from recommendations */
  referralShare: z.number().min(0).max(95),
});

export type Profile = z.infer<typeof ProfileSchema>;

export const EMPTY_PROFILE: Profile = {
  name: "",
  city: "",
  niche: "beauty" satisfies NicheId,
  leads: 0,
  conversion: 0,
  avgCheck: 0,
  returnRate: 0,
  frequency: 1,
  margin: 50,
  referralShare: 0,
};

/** A realistic sample, so a visitor sees a result in one click. */
export const SAMPLE_PROFILE: Profile = {
  name: "Студия красоты «Лаванда»",
  city: "Екатеринбург",
  niche: "beauty",
  leads: 180,
  conversion: 45,
  avgCheck: 2400,
  returnRate: 35,
  frequency: 6,
  margin: 45,
  referralShare: 15,
};

export function isProfileFilled(p: Profile): boolean {
  return p.leads > 0 && p.conversion > 0 && p.avgCheck > 0;
}
