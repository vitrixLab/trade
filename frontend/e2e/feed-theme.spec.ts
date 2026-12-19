import { expect, test } from "@playwright/test";

test("the overview keeps its landing layout while interior feeds reflow", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".feed-layout")).toHaveCount(0);
  await expect(page.locator(".workspace-entry")).toBeVisible();
  for (const path of ["/market/collection", "/research", "/api-tester", "/workspace", "/login", "/evidence/usgold"]) {
    await page.goto(path);
    const layout = page.locator(".feed-layout");
    for (const width of [1200, 360]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(layout).toBeVisible();
      await expect.poll(() => layout.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(" ").length))
        .toBe(width === 1200 ? 2 : 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
    }
  }
});
