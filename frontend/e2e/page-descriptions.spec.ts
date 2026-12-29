import { expect, test } from "@playwright/test";

test("public pages have distinct descriptions", async ({ page }) => {
  const descriptions = new Set<string>();
  for (const path of [
    "/", "/login", "/workspace?status=pending", "/research", "/api-tester",
    "/market/collection", "/evidence/usgold", "/privacy", "/accessibility",
  ]) {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(path);
    const meta = page.locator('meta[name="description"]');
    await expect(meta).toHaveAttribute("content", /\S/);
    const description = (await meta.getAttribute("content"))?.trim() ?? "";
    expect(descriptions.has(description), path).toBe(false);
    descriptions.add(description);
  }
});
