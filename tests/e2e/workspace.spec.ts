import { test, expect } from "@playwright/test";
import { examples, results } from "../fixtures/meetings/browser";
test.beforeEach(async ({ page }) => {
  await page.route("**/api/summarize", async (route) => {
    const { transcript } = route.request().postDataJSON();
    const key = (Object.keys(examples) as (keyof typeof examples)[]).find(
      (k) => examples[k] === transcript,
    );
    await new Promise((resolve) => setTimeout(resolve, 450));
    await route.fulfill({ json: key ? results[key] : null });
  });
  await page.goto("/");
  await expect(page.getByRole("textbox")).toBeVisible();
});
test("Пробелы, длинный текст и отмена замены", async ({ page }) => {
  const t = page.getByRole("textbox");
  await t.fill("  \n ");
  await page.getByRole("button", { name: "Создать резюме" }).click();
  await expect(page.getByText("Введите текст встречи")).toBeVisible();
  await t.fill("я".repeat(50001));
  await page.getByRole("button", { name: "Создать резюме" }).click();
  await expect(page.getByText(/Сократите/)).toBeVisible();
  page.once("dialog", (d) => d.dismiss());
  await page.getByRole("button", { name: "Вставить пример" }).click();
  await expect(t).toHaveValue("я".repeat(50001));
});
test("Пример, блокировка, копирование и сброс", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Вставить пример" }).click();
  await expect(page.getByText("Здесь появятся итоги")).toBeVisible();
  await page.getByRole("button", { name: "Создать резюме" }).click();
  await expect(page.getByRole("textbox")).not.toBeEditable();
  await expect(page.getByRole("button", { name: "Обработка…" })).toBeDisabled();
  await expect(page.getByRole("listitem")).toHaveCount(3);
  await page.getByText("Копировать").click();
  await expect(page.getByText("Резюме и задачи скопированы")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "Ира — до четверга",
  );
  await page.getByRole("textbox").fill("Изменения");
  await expect(page.getByText("Здесь появятся итоги")).toBeVisible();
});
test("Ошибка и повтор без потери текста", async ({ page }) => {
  await page.route(
    "**/api/summarize",
    (route) =>
      route.fulfill({
        status: 503,
        json: { code: "PROVIDER_UNAVAILABLE", message: "Сервис недоступен" },
      }),
    { times: 1 },
  );
  await page.getByRole("button", { name: "Вставить пример" }).click();
  const field = page.getByRole("textbox");
  const text = await field.inputValue();
  await page.getByRole("button", { name: "Создать резюме" }).click();
  await page.getByText("Повторить").click();
  await expect(page.getByRole("listitem")).toHaveCount(3);
  await expect(field).toHaveValue(text);
});
test("Без ответственного и отказ в доступе к буферу", async ({ page }) => {
  await page.getByRole("textbox").fill(examples.unassigned);
  await page.getByRole("button", { name: "Создать резюме" }).click();
  await expect(page.getByRole("listitem")).toHaveText(
    "Обновить инструкциюдо среды",
  );
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await page.getByText("Копировать").click();
  await expect(page.getByText(/Нет доступа/)).toBeVisible();
  expect(await page.evaluate(() => getSelection()?.toString())).toContain(
    "Обновить инструкцию",
  );
});
test("Мобильная вёрстка и встреча без поручений", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await page.getByRole("textbox").fill(examples.empty);
  await page.getByRole("button", { name: "Создать резюме" }).press("Enter");
  await expect(
    page.getByText("На встрече задач не обсуждали."),
  ).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});
test("Длинное имя без пробелов не расширяет страницу", async ({ page }) => {
  await page.getByRole("button", { name: "Вставить пример" }).click();
  await page.getByRole("button", { name: "Создать резюме" }).click();
  const name = page.getByRole("listitem").first().locator("span").first();
  await name.evaluate((node) => {
    node.append("А".repeat(180));
  });
  for (const width of [1440, 1024, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 820 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
});
test("Один вызов на двойную отправку и отмена", async ({ page }) => {
  let calls = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/summarize")) calls++;
  });
  await page.getByRole("textbox").fill("Договорились созвониться");
  await page
    .locator("form")
    .filter({ has: page.getByRole("textbox") })
    .evaluate((el) => {
      const form = el as HTMLFormElement;
      form.requestSubmit();
      form.requestSubmit();
    });
  await page.getByRole("button", { name: "Отменить" }).click();
  await expect(page.getByText(/Обработка отменена/)).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveValue(
    "Договорились созвониться",
  );
  expect(calls).toBe(1);
});
test("Лимит, затем ответ платформы без JSON", async ({ page }) => {
  await page.route(
    "**/api/summarize",
    (route) => route.fulfill({ status: 502, body: "Bad gateway" }),
    { times: 1 },
  );
  await page.route(
    "**/api/summarize",
    (route) => route.fulfill({ status: 429, headers: { "Retry-After": "37" } }),
    { times: 1 },
  );
  await page.getByRole("textbox").fill("Текст");
  await page.getByRole("button", { name: "Создать резюме" }).click();
  await expect(page.getByText(/через 37 с/)).toBeVisible();
  await page.getByText("Повторить").click();
  await expect(page.getByText(/Сервис временно недоступен/)).toBeVisible();
});
