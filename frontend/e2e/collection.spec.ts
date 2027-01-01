import { expect, test } from "@playwright/test";

test("collection distinguishes empty storage, saved quotes and failed refreshes", async ({ page }) => {
  await page.setViewportSize({width: 360, height: 800});
  await page.clock.setFixedTime(new Date("2026-12-29T00:00:00Z"));
  let count = 0;
  await page.route("**/api/market/collection", route => {
    count++;
    if (count === 1) return route.fulfill({json:{currency:"USD", series:[]}});
    if (count > 2) return route.fulfill({status:503, json:{error:"Unavailable"}});
    return route.fulfill({json:{currency:"USD", series:[{
      symbol:"EURUSD", provider:"ECB", unit:"USD per EUR", kind:"daily reference",
      url:"https://example.org/", observation:{value:"1.12345", observedAt:"2026-12-15"},
      lastAttempt:{status:"error", retrievedAt:"2026-12-16T10:00:00.000Z"}
    }]}});
  });
  await page.goto("/market/collection");
  await expect(page.getByRole("region",{name:"Market updates"}).getByRole("status")).toContainText("No observations");
  const refresh = page.getByRole("button", {name:"Refresh"});
  await refresh.click();
  await expect(page.getByText(/Latest retrieval failed/)).toBeVisible();
  await expect(page.getByText("$1.12345")).toBeVisible();
  await refresh.click();
  await expect(page.getByRole("status").filter({hasText: "Storage unavailable"})).toContainText("previous snapshot");
  await expect(page.locator("#EURUSD").getByRole("status")).toContainText("Stale quote");
  await expect(page.getByText("$1.12345")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
