import { expect, test } from "@playwright/test";
import { SAMPLE_PROFILE } from "../../src/lib/profile";
import reviewsAi from "../fixtures/reviews-ai.json";

// API contract checks. The phone project ignores this file (see playwright.config.ts).

test("xray: valid profile gives levers and a plan; bad input is a 400", async ({ request }) => {
  const ok = await request.post("/api/xray", { data: { profile: SAMPLE_PROFILE } });
  expect(ok.status()).toBe(200);
  const body = await ok.json();
  expect(body.xray.focusGain).toBe(196_830);
  expect(["ai", "rules"]).toContain(body.source);
  expect(body.plan.actions.length).toBeGreaterThan(0);

  const bad = await request.post("/api/xray", { data: { profile: { ...SAMPLE_PROFILE, conversion: 150 } } });
  expect(bad.status()).toBe(400);
  const junk = await request.post("/api/xray", { data: "not json", headers: { "content-type": "application/json" } });
  expect(junk.status()).toBe(400);
});

test("reviews and bundles reject empty input", async ({ request }) => {
  expect((await request.post("/api/reviews", { data: { text: "" } })).status()).toBe(400);
  expect((await request.post("/api/bundles", { data: { text: "   " } })).status()).toBe(400);
});

test("share: stores real results only, rejects junk, unknown ids show a friendly page", async ({ request, page }) => {
  const res = await request.post("/api/share", { data: { tool: "reviews", payload: { name: "Тест", niche: "Салон", result: reviewsAi.result } } });
  expect(res.status()).toBe(200);
  const { id } = await res.json();
  expect(id).toMatch(/^[a-f0-9]{10}$/);
  await page.goto(`/r/${id}`);
  await expect(page.getByText(reviewsAi.result.summary)).toBeVisible();

  for (const data of [{ tool: "xray", payload: null }, { tool: "xray", payload: {} }, { tool: "reviews", payload: { result: { hacked: true } } }, { tool: "bank", payload: {} }]) {
    expect((await request.post("/api/share", { data })).status(), JSON.stringify(data)).toBe(400);
  }
  const junk = await request.post("/api/share", { data: "{not json", headers: { "content-type": "application/json" } });
  expect(junk.status()).toBe(400);
  const big = await request.post("/api/share", { data: { tool: "xray", payload: { pad: "x".repeat(120_000) } } });
  expect(big.status()).toBe(413);

  await page.goto("/r/0000000000");
  await expect(page.getByRole("heading", { name: "Ссылка не найдена" })).toBeVisible();
  // path tricks: the friendly page locally; Vercel's edge already answers 400
  const trick = await page.goto("/r/..%2f..%2fetc");
  if (trick?.status() === 200) await expect(page.getByRole("heading", { name: "Ссылка не найдена" })).toBeVisible();
  else expect(trick?.status()).toBeGreaterThanOrEqual(400);
});

test("events never fail the client", async ({ request }) => {
  expect((await request.post("/api/event", { data: { name: "tool_open", tool: "xray", visitor: "e2e" } })).status()).toBe(204);
  expect((await request.post("/api/event", { data: { name: "nonsense" } })).status()).toBe(204);
});
