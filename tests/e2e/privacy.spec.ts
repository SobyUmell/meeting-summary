import { test, expect } from "@playwright/test";
test.use({ javaScriptEnabled: false });
test("Без JavaScript расшифровка не попадает в URL", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/включите JavaScript/)).toBeVisible();
  await expect(page.getByRole("textbox")).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Создать резюме" }),
  ).toBeDisabled();
  await expect(page.locator("main form")).toHaveAttribute("method", "post");
  const request = page.waitForRequest((r) => r.isNavigationRequest());
  await page.route("**/*", (route) => route.abort());
  await page.locator("main form").evaluate((form: HTMLFormElement) => {
    const field = form.querySelector("textarea")!;
    field.value = "AUDIT123";
    form.requestSubmit();
  });
  const intercepted = await request;
  expect(intercepted.method()).toBe("POST");
  expect(intercepted.url()).not.toContain("AUDIT123");
  expect(intercepted.postData() ?? "").not.toContain("AUDIT123");
});
