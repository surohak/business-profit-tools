import { expect, test } from "@playwright/test";
import { noHorizontalScroll, rub, stubTelegram, watchErrors, withSampleProfile } from "./helpers";
import xrayAi from "../fixtures/xray-ai.json";
import reviewsAi from "../fixtures/reviews-ai.json";
import bundlesAi from "../fixtures/bundles-ai.json";

test.beforeEach(async ({ page }) => {
  await stubTelegram(page);
});

test.describe("home and navigation", () => {
  test("home lists the three tools and every page opens without errors", async ({ page }, info) => {
    const errors = watchErrors(page);
    await page.goto("/");
    await expect(page).toHaveTitle(/пА-новому/);
    for (const name of ["Рентген прибыли", "Разбор отзывов", "Конструктор пакетов"]) {
      await expect(page.getByText(name).filter({ visible: true }).first()).toBeVisible();
    }
    for (const path of ["/", "/profile", "/xray", "/reviews", "/bundles", "/stats"]) {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      if (info.project.name === "phone") {
        await noHorizontalScroll(page);
        await expect(page.getByRole("link", { name: /Рентген/ }).filter({ visible: true }).last()).toBeVisible(); // bottom tabs
      }
    }
    expect(errors).toEqual([]);
  });

  test("favicon and home-screen icon are served", async ({ request }) => {
    for (const [path, type] of [["/icon.svg", "image/svg+xml"], ["/favicon.ico", "image/"], ["/apple-icon", "image/png"]]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      expect(res.headers()["content-type"]).toContain(type);
    }
  });
});

test.describe("profile", () => {
  test("sample salon fills the profile, opens the X-ray and survives a reload", async ({ page }) => {
    await page.route("**/api/xray", (r) => r.fulfill({ json: { plan: xrayAi.plan, source: "ai" } }));
    await page.goto("/profile");
    await page.getByRole("button", { name: "Посмотреть на примере салона" }).click();
    await page.waitForURL("**/xray");
    const title = page.getByRole("heading", { level: 1, name: "Студия красоты «Лаванда»" });
    await expect(title).toBeVisible();
    await page.reload();
    await expect(title).toBeVisible();
  });

  test("rejects impossible numbers and says which field is wrong", async ({ page }) => {
    await page.route("**/api/xray", (r) => r.fulfill({ json: { plan: xrayAi.plan, source: "ai" } }));
    await page.goto("/profile");
    await page.getByLabel("Обращений в месяц").fill("1abc00");
    await expect(page.getByLabel("Обращений в месяц")).toHaveValue("100"); // letters never get in
    await page.getByLabel("Из них покупают").fill("150");
    await page.getByLabel("Средний чек").fill("2000");
    await page.getByLabel("Покупок в год").fill("1,5");
    await expect(page.getByLabel("Покупок в год")).toHaveValue("1,5"); // decimals can be typed
    await page.getByRole("button", { name: "Сохранить и открыть рентген" }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText("Введите процент от 0 до 100")).toBeVisible();
    await expect(page.getByLabel("Из них покупают")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByLabel("Из них покупают")).toBeFocused();

    await page.getByLabel("Из них покупают").fill("40");
    await page.getByRole("button", { name: "Сохранить и открыть рентген" }).click();
    await page.waitForURL("**/xray");
  });
});

test.describe("Рентген прибыли", () => {
  test("shows the math at once and a rule plan when AI is off", async ({ page }) => {
    test.skip(!!process.env.E2E_BASE_URL, "needs AI switched off (local run)");
    await withSampleProfile(page);
    const errors = watchErrors(page);
    await page.goto("/xray");
    await expect(page.getByText("+196 830 ₽", { exact: false }).first()).toBeVisible();
    await expect(page.getByText(/Базовый план/)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Запишите клиента на следующий визит до ухода").first()).toBeVisible();
    await expect(page.getByText("6 раз в год").first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("renders an AI plan and asks to refresh after a target change", async ({ page }) => {
    await withSampleProfile(page);
    let calls = 0;
    await page.route("**/api/xray", async (r) => {
      calls++;
      await r.fulfill({ json: { plan: xrayAi.plan, source: "ai" } });
    });
    await page.goto("/xray");
    await expect(page.getByText("Составлено ИИ под ваши цифры")).toBeVisible();
    await expect(page.getByText(xrayAi.plan.actions[0].title)).toBeVisible();
    expect(calls).toBe(1);

    await page.getByText("Ориентиры ниши — это оценка").click();
    const conv = page.getByLabel("Конверсия");
    await conv.fill("70");
    await expect(page.getByRole("button", { name: "Обновить план под новые ориентиры" })).toBeVisible();
    expect(calls, "typing a target must not call the AI").toBe(1);
    await page.getByRole("button", { name: "Обновить план под новые ориентиры" }).click();
    await expect.poll(() => calls).toBe(2);
  });

  for (const [name, fail] of [
    ["server error", (r: import("@playwright/test").Route) => r.fulfill({ status: 500, body: "oops" })],
    ["network down", (r: import("@playwright/test").Route) => r.abort()],
  ] as const) {
    test(`never hangs on a loader when the plan request fails (${name})`, async ({ page }) => {
      await withSampleProfile(page);
      let calls = 0;
      await page.route("**/api/xray", async (r) => {
        calls++;
        if (calls === 1) await fail(r);
        else await r.fulfill({ json: { plan: xrayAi.plan, source: "ai" } });
      });
      await page.goto("/xray");
      await expect(page.getByText(/Базовый план: ИИ сейчас недоступен/)).toBeVisible();
      await page.getByRole("button", { name: "Попробовать ещё раз с ИИ" }).click();
      await expect(page.getByText("Составлено ИИ под ваши цифры")).toBeVisible();
    });
  }

  test("an empty target is clamped, never sent as an invalid request", async ({ page }) => {
    await withSampleProfile(page);
    const bodies: { targets?: { frequency?: number } }[] = [];
    await page.route("**/api/xray", async (r) => {
      bodies.push(r.request().postDataJSON());
      await r.fulfill({ json: { plan: xrayAi.plan, source: "ai" } });
    });
    await page.goto("/xray");
    await expect(page.getByText("Составлено ИИ под ваши цифры")).toBeVisible();
    await page.getByText("Ориентиры ниши — это оценка").click();
    await page.getByLabel("Покупок в год").fill("");
    await page.getByRole("button", { name: "Обновить план под новые ориентиры" }).click();
    await expect.poll(() => bodies.length).toBe(2);
    expect(bodies[1].targets?.frequency).toBe(1);
  });

  test("share creates a working short link with a preview image", async ({ page, request }) => {
    await withSampleProfile(page);
    await page.route("**/api/xray", (r) => r.fulfill({ json: { plan: xrayAi.plan, source: "ai" } }));
    await page.addInitScript(() => {
      // make the share deterministic: no native share sheet, capture the clipboard text
      Object.defineProperty(navigator, "share", { value: undefined });
      Object.defineProperty(navigator, "clipboard", { value: { writeText: (t: string) => ((window as unknown as { __copied: string }).__copied = t, Promise.resolve()) } });
    });
    await page.goto("/xray");
    await expect(page.getByText("Составлено ИИ под ваши цифры")).toBeVisible();
    await page.getByRole("button", { name: /Поделиться результатом/ }).click();
    await expect(page.getByText("Ссылка скопирована")).toBeVisible();
    const url = await page.getByLabel("Ссылка на результат").inputValue();
    expect(url).toMatch(/\/r\/[a-f0-9]{10}$/);
    const copied = await page.evaluate(() => (window as unknown as { __copied: string }).__copied);
    expect(copied).toContain(url);
    const path = new URL(url!).pathname;

    await page.goto(path);
    await expect(page).toHaveTitle(/Рентген прибыли: \+196/);
    await expect(page.getByRole("link", { name: "Проверить свой бизнес" })).toHaveAttribute("href", "/xray");
    await expect(page.getByText(xrayAi.plan.actions[0].title)).toBeVisible();
    const og = await request.get(`${path}/opengraph-image`);
    expect(og.status()).toBe(200);
    expect(og.headers()["content-type"]).toContain("image/png");
  });
});

test.describe("Разбор отзывов", () => {
  test("counts pasted reviews and renders an AI result", async ({ page }) => {
    await page.route("**/api/reviews", (r) => r.fulfill({ json: reviewsAi }));
    await page.goto("/reviews");
    const run = page.getByRole("button", { name: "Разобрать отзывы" });
    await expect(run).toBeDisabled();
    await page.locator("textarea").fill("Отлично!\n\nДолго ждала.\n\nДорого, но качественно.");
    await expect(page.getByText(/^3 отзыва/)).toBeVisible();
    await run.click();
    await expect(page.getByText(reviewsAi.result.summary)).toBeVisible();
    await expect(page.getByText(reviewsAi.result.themes[0].name).first()).toBeVisible();
    await expect(page.getByText(reviewsAi.result.replies[0].reply)).toBeVisible();
  });

  test("a saved result comes back after reload without hydration errors", async ({ page }) => {
    await page.route("**/api/reviews", (r) => r.fulfill({ json: reviewsAi }));
    await page.goto("/reviews");
    await page.getByRole("button", { name: "Вставить пример" }).click();
    await page.getByRole("button", { name: "Разобрать отзывы" }).click();
    await expect(page.getByText(reviewsAi.result.summary)).toBeVisible();
    const errors = watchErrors(page);
    await page.reload();
    await expect(page.getByText(reviewsAi.result.summary)).toBeVisible();
    expect(errors.filter((e) => /hydrat/i.test(e))).toEqual([]);
  });

  test("a too-short review gets a clear message", async ({ page }) => {
    await page.goto("/reviews");
    await page.locator("textarea").fill("Ужасно");
    await page.getByRole("button", { name: "Разобрать отзывы" }).click();
    await expect(page.getByText("Слишком короткий текст")).toBeVisible();
  });

  test("explains when AI is unavailable (real local fallback)", async ({ page }) => {
    test.skip(!!process.env.E2E_BASE_URL, "needs AI switched off (local run)");
    await page.goto("/reviews");
    await page.getByRole("button", { name: "Вставить пример" }).click();
    await page.getByRole("button", { name: "Разобрать отзывы" }).click();
    await expect(page.getByText("ИИ сейчас недоступен", { exact: false })).toBeVisible({ timeout: 15_000 });
  });

  test("says when the hourly limit is reached", async ({ page }) => {
    await page.route("**/api/reviews", (r) => r.fulfill({ json: { source: "rules", note: "limit" } }));
    await page.goto("/reviews");
    await page.getByRole("button", { name: "Вставить пример" }).click();
    await page.getByRole("button", { name: "Разобрать отзывы" }).click();
    await expect(page.getByText("Лимит запросов на этот час исчерпан", { exact: false })).toBeVisible();
  });
});

test.describe("Конструктор пакетов", () => {
  test("text price list → three bundles, tiers and upsell phrases", async ({ page }) => {
    await withSampleProfile(page);
    await page.route("**/api/bundles", (r) => r.fulfill({ json: bundlesAi }));
    await page.goto("/bundles");
    const run = page.getByRole("button", { name: "Собрать пакеты" });
    await expect(run).toBeDisabled();
    await page.getByRole("button", { name: "Вставить пример" }).click();
    await run.click();
    for (const b of bundlesAi.result.bundles) await expect(page.getByText(b.name).first()).toBeVisible();
    await expect(page.getByText(bundlesAi.result.upsells[0].phrase)).toBeVisible();
    const body = rub((await page.locator("main").innerText()) ?? "");
    expect(body).toContain("2 240 ₽");
  });

  test("a photo of the price list is shrunk and sent as JPEG", async ({ page }) => {
    let sent: { image?: string; text?: string } = {};
    await page.route("**/api/bundles", async (r) => {
      sent = r.request().postDataJSON();
      await r.fulfill({ json: bundlesAi });
    });
    await page.goto("/bundles");
    await expect(page.locator('input[type="file"]')).not.toHaveAttribute("capture", /.*/); // gallery and screenshots allowed
    // a 2400×1800 PNG made in the page, so the downscale path really runs
    const png = await page.evaluate(async () => {
      const c = document.createElement("canvas");
      c.width = 2400;
      c.height = 1800;
      const g = c.getContext("2d")!;
      g.fillStyle = "#fff";
      g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = "#000";
      g.font = "120px sans-serif";
      g.fillText("Маникюр — 1800", 100, 300);
      return c.toDataURL("image/png").split(",")[1];
    });
    await page.locator('input[type="file"]').setInputFiles({ name: "price.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
    await expect(page.getByAltText("Фото прайса")).toBeVisible();
    await page.getByRole("button", { name: "Собрать пакеты" }).click();
    await expect(page.getByText(bundlesAi.result.bundles[0].name).first()).toBeVisible();
    expect(sent.image, "image is sent").toBeTruthy();
    const dims = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/jpeg;base64,${b64}`;
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    }, sent.image!.replace(/^data:[^,]*,/, ""));
    expect(Math.max(...dims)).toBeLessThanOrEqual(1600);
  });
});

test.describe("Telegram Mini App", () => {
  test("share inside Telegram opens the Telegram share sheet", async ({ page }) => {
    await page.unroute("https://telegram.org/**");
    await stubTelegram(
      page,
      `{initData:"x",platform:"ios",ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},
        BackButton:{show(){},hide(){},onClick(){},offClick(){}},HapticFeedback:{notificationOccurred(){},impactOccurred(){}},
        openLink(u){window.__opened=u},openTelegramLink(u){window.__tg=u}}`,
    );
    await withSampleProfile(page);
    await page.route("**/api/xray", (r) => r.fulfill({ json: { plan: xrayAi.plan, source: "ai" } }));
    const errors = watchErrors(page);
    await page.goto("/xray");
    await expect(page.getByText("Составлено ИИ под ваши цифры")).toBeVisible();
    await page.getByRole("button", { name: /Поделиться результатом/ }).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __tg?: string }).__tg ?? "")).toContain("https://t.me/share/url?url=");
    expect(errors).toEqual([]);
  });
});
