import { expect, type Page } from "@playwright/test";
import { SAMPLE_PROFILE } from "../../src/lib/profile";

/** Blocks the Telegram SDK (or replaces it with a stub) so runs are deterministic and offline. */
export async function stubTelegram(page: Page, webApp?: string) {
  await page.route("https://telegram.org/**", (r) =>
    r.fulfill({ contentType: "application/javascript", body: webApp ? `window.Telegram={WebApp:${webApp}};` : "" }),
  );
}

/** Starts the page with the sample salon saved, as if the owner filled the profile earlier. */
export async function withSampleProfile(page: Page) {
  await page.addInitScript((p) => {
    if (!localStorage.getItem("pa-novomu:profile:v1")) localStorage.setItem("pa-novomu:profile:v1", JSON.stringify(p));
  }, SAMPLE_PROFILE);
}

/** Collects console errors and uncaught exceptions; assert it is empty at the end of a test. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  return errors;
}

export async function noHorizontalScroll(page: Page) {
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(sw, "page must not scroll sideways").toBeLessThanOrEqual(cw + 1);
}

export const rub = (s: string) => s.replace(/ | /g, " ");
