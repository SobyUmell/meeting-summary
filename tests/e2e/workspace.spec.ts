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
  await expect(page.getByRole("textbox")).toBeEditable();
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
  await page.getByRole("button", { name: "Копировать" }).click();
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
  await expect(
    page.getByRole("heading", { name: "Не удалось создать резюме" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Повторить" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Резюме встречи" }),
  ).toBeFocused();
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
  await page.getByRole("button", { name: "Копировать" }).click();
  await expect(page.getByText(/Нет доступа/)).toBeVisible();
  const manual = page.getByRole("textbox", {
    name: "Резюме и задачи для копирования",
  });
  const expected =
    "Резюме встречи\n" +
    results.unassigned.summary +
    "\n\nЗадачи\n- Обновить инструкцию — до среды";
  await expect(manual).toHaveValue(expected);
  await expect(manual).toBeFocused();
  expect(
    await manual.evaluate((el: HTMLTextAreaElement) =>
      el.value.slice(el.selectionStart, el.selectionEnd),
    ),
  ).toBe(expected);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Копировать" })).toBeFocused();
});
test("Мобильная вёрстка и встреча без поручений", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await page.getByRole("textbox").fill(examples.empty);
  await page.getByRole("button", { name: "Создать резюме" }).press("Enter");
  await expect(
    page.getByText("По итогам встречи нет открытых задач.", { exact: true }),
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
  await page.clock.install();
  await page.getByRole("textbox").fill("Текст");
  await page.getByRole("button", { name: "Создать резюме" }).click();
  await expect(page.getByText(/через 3[67] с/)).toBeVisible();
  const submit = page.getByRole("button", { name: "Создать резюме" });
  await expect(submit).toBeDisabled();
  await expect(page.getByRole("button", { name: "Повторить" })).toBeDisabled();
  await page.getByRole("textbox").fill("Изменённый текст");
  await expect(submit).toBeDisabled();
  await page.clock.fastForward(38000);
  await expect(submit).toBeEnabled();
  await page.getByRole("button", { name: "Повторить" }).click();
  await expect(page.getByText(/Сервис временно недоступен/)).toBeVisible();
});

test("Уведомление, контраст и размер кнопок на телефоне", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  const input = page.getByRole("textbox");
  await expect(input).toHaveAccessibleDescription(/DeepSeek через BotHub/);
  await expect(page.locator("#privacy")).toBeInViewport({ ratio: 1 });
  const contrast = await input.evaluate((el) => {
    function light(rgb: string) {
      const linear = rgb
        .match(/\d+/g)!
        .map((x) => Number(x) / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    }
    return (
      (light(getComputedStyle(el).backgroundColor) + 0.05) /
      (light(getComputedStyle(el, "::placeholder").color) + 0.05)
    );
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
  await input.fill(examples.tasks);
  await page.getByRole("button", { name: "Создать резюме" }).click();
  await expect(page.getByRole("button", { name: "Копировать" })).toBeVisible();
  for (const button of await page.getByRole("button").all()) {
    const box = await button.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.width).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});
test("15 задач не растягивают редактор, одинаковые имена получают одинаковый цвет", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const tasks = Array.from({ length: 15 }, (_, i) => ({
    title: "Проверить форму " + i,
    assignee: i % 2 ? "анна" : "Анна",
    deadline: null,
  }));
  await page.route("**/api/summarize", (route) =>
    route.fulfill({ json: { summary: "Релиз в пятницу.", tasks } }),
  );
  const submit = page.getByRole("button", { name: "Создать резюме" });
  await page.getByRole("textbox").fill("Тест");
  const initial = await submit.boundingBox();
  await submit.press("Enter");
  await expect(page.getByRole("listitem")).toHaveCount(15);
  await expect(
    page.getByRole("status").filter({ hasText: "Задач: 15" }),
  ).toBeAttached();
  expect((await submit.boundingBox())?.y).toBe(initial?.y);
  await expect(submit).toBeInViewport({ ratio: 1 });
  const colors = await page
    .locator("li b")
    .evaluateAll((nodes) =>
      nodes.map((el) => getComputedStyle(el).backgroundColor),
    );
  expect(colors).toHaveLength(15);
  expect(new Set(colors).size).toBe(1);
});
test("Суточный лимит и запрет повтора", async ({ page }) => {
  await page.route("**/api/summarize", (route) =>
    route.fulfill({ status: 429, headers: { "Retry-After": "86400" } }),
  );
  await page.getByRole("textbox").fill(examples.empty);
  await page.getByRole("button", { name: "Создать резюме" }).click();
  await expect(page.getByText(/через 24 ч/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Повторить" })).toBeDisabled();
});
test("Отменённое поручение — одинаковый текст на экране и в буфере", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const summary = "Проверку отменили.";
  await page.route("**/api/summarize", (r) =>
    r.fulfill({ json: { summary, tasks: [] } }),
  );
  await page
    .getByRole("textbox")
    .fill("Саша проверит форму. Проверку отменили.");
  await page.getByRole("button", { name: "Создать резюме" }).click();
  const empty = "По итогам встречи нет открытых задач.";
  await expect(page.getByText(empty, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Копировать" }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe("Резюме встречи\n" + summary + "\n\nЗадачи\n" + empty);
});
