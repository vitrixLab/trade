import { expect, test } from "@playwright/test";

test("Next.js forwards the API health response and preserves authentication", async ({ request }) => {
  const health = await request.get("/api/v1/health");
  expect(health.status()).toBe(200);
  expect(await health.json()).toMatchObject({
    status: "ok", research_only: true, autonomous_execution: false,
  });
  expect((await request.get("/api/v1/positions")).status()).toBe(401);
});

test("the research page renders the published observation and remembers a review", async ({ page }) => {
  await page.goto("/research");
  const observations = page.getByRole("complementary", { name: "Saved market observations" });
  await expect(observations.getByText("$2,600.25 / troy oz", { exact: true })).toBeVisible();
  await expect(observations.locator("time").first()).toHaveAttribute("datetime", "2025-01-02T12:00:00.000Z");
  await page.getByRole("button", { name: "Mark as reviewed" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Reviewed", exact: true })).toHaveAttribute("aria-pressed", "true");
  await observations.getByRole("link", { name: "Collection data" }).click();
  await expect(page).toHaveURL("/market/collection");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Market data collection");
  await expect(page.getByText("$2,600.25", {exact:true})).toBeVisible();
  const raw = page.getByRole("button", { name: "Raw JSON" });
  const downloads: string[] = [];
  page.on("download", file => downloads.push(file.suggestedFilename()));
  page.once("dialog", dialog => dialog.dismiss());
  await raw.click();
  await expect(page).toHaveURL("/market/collection");
  expect(downloads).toEqual([]);

  page.once("dialog", async dialog => {
    expect(dialog.type()).toBe("confirm");
    expect(dialog.message()).toContain("market-collection.json");
    await dialog.accept();
  });
  const download = page.waitForEvent("download");
  await raw.focus();
  await page.keyboard.press("Enter");
  expect((await download).url()).toMatch(/\/api\/market\/collection$/);
  expect(downloads).toEqual(["market-collection.json"]);
  const collection = await page.request.get("/api/market/collection");
  expect(collection.status()).toBe(200);
  expect((await collection.json()).series).toContainEqual(expect.objectContaining({
    symbol: "XAUUSD",
    observation: expect.objectContaining({ value: "2600.25" }),
  }));
});

test("foreign amounts cannot be presented as dollars", async ({ page }) => {
  for (const [currency, unit] of [["EUR", "EUR per BTC"], ["USD", "EUR per BTC"]]) {
    await page.route("**/api/market/collection", route => route.fulfill({
      json: { currency, series: [{ symbol: "BTCUSD", unit, observation: { value: "1234.56" } }] },
    }));
    await page.goto("/research");
    const panel = page.getByRole("complementary", { name: "Saved market observations" });
    await expect(panel.getByRole("status")).toBeVisible();
    await expect(panel).not.toContainText("$1,234.56");
    await page.unroute("**/api/market/collection");
  }
});
