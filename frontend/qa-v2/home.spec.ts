import { expect, test } from "@playwright/test";

test("the gold bid and ask are identified as samples beside their values", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const card = page.getByRole("region", { name: "Synthetic evidence" });
  await expect(card.locator("dt")).toHaveText(["Sample bid · USD / oz", "Sample ask · USD / oz"]);
  await expect(card.locator("dd")).toHaveText(["$3,500.990", "$3,501.010"]);
  await page.evaluate(() => document.fonts.ready);
  expect(await card.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test("the guest brief reflects review progress in this browser", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#brief-title")).toHaveText("Start your review");
  await page.goto("/research", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Mark as reviewed", exact: true }).click();
  await expect(page.getByRole("button", { name: "Reviewed", exact: true })).toBeVisible();
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#brief-title")).toHaveText("Your review summary");
});
