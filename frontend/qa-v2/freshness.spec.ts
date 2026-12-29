import { expect, test } from "@playwright/test";

test("gold and daily EUR freshness follow observation time independently of retrieval", async ({ page }) => {
  const now = Date.parse("2026-12-29T00:00:00Z");
  await page.clock.install({ time: now });
  const row = (symbol: string, observedAt: string) => ({
    symbol, observedAt, unit: symbol === "XAUUSD" ? "USD per troy ounce" : "USD per EUR",
    provider: "Fixture", kind: "reference", observation: { value: "1.5", observedAt },
    lastAttempt: { status: "saved", retrievedAt: new Date(now).toISOString() },
  });
  const series = [row("XAUUSD", "2026-12-28T23:46:00Z"), row("EURUSD", "2026-12-25")];
  await page.route("**/api/market/collection", r => r.fulfill({ json: { currency:"USD", series } }));
  await page.route("**/api/market/activity", r => r.fulfill({ json: {} }));
  await page.goto("/market/collection");
  await expect(page.locator("#EURUSD")).toContainText("Stale quote · at least 96 h old");
  await expect(page.locator("#XAUUSD")).not.toContainText("Stale quote");
  await page.clock.fastForward(65_000);
  await expect(page.locator("#XAUUSD")).toContainText("Stale quote · at least 15 min old");
  series[0] = row("XAUUSD", "invalid");
  series[1] = row("EURUSD", "2026-12-28");
  await page.getByRole("button", {name:"Refresh"}).click();
  await expect(page.locator("#XAUUSD")).toContainText("Quote age unknown");
  await expect(page.locator("#EURUSD")).not.toContainText("Stale quote");
});
