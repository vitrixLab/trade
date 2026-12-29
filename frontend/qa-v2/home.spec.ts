import { expect, test } from "@playwright/test";

test("the gold bid and ask are identified as samples beside their values", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const card = page.getByRole("region", { name: "Synthetic evidence" });
  await expect(card.locator("dt")).toHaveText(["Sample bid · USD / oz", "Sample ask · USD / oz"]);
  await expect(card.locator("dd")).toHaveText(["$3,500.990", "$3,501.010"]);
  expect(await card.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});
