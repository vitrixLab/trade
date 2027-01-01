import { expect, test } from "@playwright/test";
import { eurDefaultMinutes, quoteAgeMessage } from "../lib/quote-age";

for (const [holiday, fixing, nextPublication] of [
  ["Christmas", "2025-12-24", "2025-12-29T15:00:00Z"],
  ["Easter", "2026-04-02", "2026-04-07T14:00:00Z"],
]) {
  test(`EUR reference survives the ${holiday} TARGET gap`, () => {
    const check = (now: number) => quoteAgeMessage("EURUSD", fixing, now, eurDefaultMinutes);
    expect(check(Date.parse(nextPublication))).toBeNull();
    const expiry = Date.parse(fixing) + 144 * 3600000;
    expect(check(expiry - 1)).toBeNull();
    expect(check(expiry)).toContain("Stale quote");
    expect(quoteAgeMessage("EURUSD", fixing, Date.parse(nextPublication), 96 * 60)).toContain("Stale quote");
  });
}

test("gold distinguishes weekday breaks, a stale close and reopening", () => {
  const check = (now: string, quote = "2026-12-29T21:58:00Z") =>
    quoteAgeMessage("XAUUSD", quote, Date.parse(now), 15);
  expect(check("2026-12-29T21:58:59Z")).toBeNull();
  expect(check("2026-12-29T21:59:00Z")).toContain("Outside usual gold hours");
  expect(check("2026-12-29T23:04:59Z")).not.toContain("Stale");
  expect(check("2026-12-29T22:30:00Z", "2026-12-29T21:44:00Z")).toContain("Stale quote at close");
  expect(check("2026-12-29T23:05:00Z")).toContain("Stale quote");
  expect(check("2026-12-29T23:05:00Z", "2026-12-29T23:05:00Z")).toBeNull();
});

test("gold uses Friday's own offset across both New York DST weekends", () => {
  for (const [quote, reopen] of [
    ["2026-03-06T21:58:00Z", "2026-03-08T22:05:00Z"],
    ["2026-10-30T20:58:00Z", "2026-11-01T23:05:00Z"],
  ]) {
    const check = (now: number) => quoteAgeMessage("XAUUSD", quote, now, 15);
    expect(check(Date.parse(quote) + 3600000 * 24)).toContain("Outside usual gold hours");
    expect(check(Date.parse(reopen) - 1)).toContain("Outside usual gold hours");
    expect(check(Date.parse(reopen))).toContain("Stale quote");
  }
});

test("gold and daily EUR freshness follow observation time independently of retrieval", async ({ page }) => {
  const now = Date.parse("2026-12-29T00:00:00Z");
  await page.clock.install({ time: now });
  const row = (symbol: string, observedAt: string) => ({
    symbol, observedAt, unit: symbol === "XAUUSD" ? "USD per troy ounce" : "USD per EUR",
    provider: "Fixture", kind: "reference", observation: { value: "1.5", observedAt },
    lastAttempt: { status: "saved", retrievedAt: new Date(now).toISOString() },
  });
  const series = [row("XAUUSD", "2026-12-28T23:46:00Z"), row("EURUSD", "2026-12-23")];
  await page.route("**/api/market/collection", r => r.fulfill({ json: { currency:"USD", series } }));
  await page.route("**/api/market/activity", r => r.fulfill({ json: {} }));
  await page.goto("/market/collection");
  await expect(page.locator("#EURUSD")).toContainText("Stale quote · at least 144 h old");
  await expect(page.locator("#XAUUSD")).not.toContainText("Stale quote");
  await page.clock.fastForward(65_000);
  await expect(page.locator("#XAUUSD")).toContainText("Stale quote · at least 15 min old");
  series[0] = row("XAUUSD", "invalid");
  series[1] = row("EURUSD", "2026-12-28");
  await page.getByRole("button", {name:"Refresh"}).click();
  await expect(page.locator("#XAUUSD")).toContainText("Quote age unknown");
  await expect(page.locator("#EURUSD")).not.toContainText("Stale quote");
});
