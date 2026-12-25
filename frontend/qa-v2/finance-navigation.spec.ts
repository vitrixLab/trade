import { expect, test } from "@playwright/test";

test("QA v2 exposes Finance Research+ alongside the paper journal", async ({ page }) => {
  await page.route("**/api/**", route => route.fulfill({ status: 503, json: {} }));
  await page.goto("/research");
  await expect(page.getByRole("heading", { name: "Paper Trade Journal" })).toBeVisible();
  await page.getByRole("link", { name: "Finance Research+", exact: true }).click();
  await expect(page).toHaveURL("/finance-research-plus");
  await expect(page.getByRole("heading", { name: "Macroeconomics Research" })).toBeVisible();
  for (const [path, title] of [["articles", "Financial Articles"], ["global-markets", "Global Markets"]]) {
    await page.getByRole("link", { name: title, exact: true }).first().click();
    await expect(page).toHaveURL("/finance-research-plus/" + path);
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  }
});
