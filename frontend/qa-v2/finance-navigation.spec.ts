import { expect, test } from "@playwright/test";

test("QA v2 hides Finance Research+ for guests alongside the paper journal", async ({ page }) => {
  await page.route("**/api/**", route => route.fulfill({ status: 503, json: {} }));
  await page.goto("/research");
  await expect(page.getByRole("heading", { name: "Paper Trade Journal" })).toBeVisible();
  await expect(page.locator('a[href^="/finance-research-plus"]')).toHaveCount(0);
  expect((await page.request.get("/api/market/indexes")).status()).toBe(401);
  for (const path of ["", "/articles", "/global-markets", "/articles/fomc-20240918"]) {
    await page.goto("/finance-research-plus" + path);
    await expect(page).toHaveURL(/\/login\?next=%2Ffinance-research-plus/);
  }
});
