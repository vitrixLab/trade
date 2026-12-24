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
test("feed edges follow the homepage and related reading avoids self links", async ({page}) => {
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({width, height:900});
    await page.goto("/");
    const home = await page.locator("main.frame").boundingBox();
    for (const path of ["/workspace", "/research", "/market/collection", "/blog/reading-gold"]) {
      await page.goto(path);
      for (const node of [page.locator(".masthead-inner"), page.locator(".feed-layout").first(), page.locator("body > footer .frame")]) {
        const box = await node.boundingBox();
        expect(box?.x, path).toBeCloseTo(home!.x);
        expect(box?.width, path).toBeCloseTo(home!.width);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
    }
    const related = page.getByRole("complementary", {name:"Related reading"});
    await expect(related.locator("img")).toHaveCount(3);
    await expect(related.locator('a[href="/blog/reading-gold"]')).toHaveCount(0);
  }
});
