import { expect, test } from "@playwright/test";

test("local paper runs and comments stay in the tab and separate from the paid API", async ({ page }) => {
  const calls: string[] = [];
  await page.route("**/api/paper-trades**", route => {
    calls.push(route.request().url());
    return route.abort();
  });
  await page.goto("/research");
  const journal = page.getByRole("region", { name: "Paper Trade Journal" });
  await expect(journal.getByText("Local demo")).toBeVisible();
  await journal.getByRole("button", { name: "Run or reuse" }).click();
  const result = page.getByRole("dialog");
  await expect(result.getByText("+$0.099", { exact: true })).toBeVisible();
  await result.getByRole("button", { name: "Comment" }).click();
  await result.getByLabel("Private comment").fill("Check fee assumptions");
  await result.getByRole("button", { name: "Add comment" }).click();
  await expect(result.getByText("Check fee assumptions")).toBeVisible();
  await page.keyboard.press("Escape");
  page.once("dialog", prompt => prompt.accept());
  await journal.getByRole("button", { name: "Generate fresh" }).click();
  await expect(result).toBeVisible();
  await expect(result.getByText("Check fee assumptions")).toHaveCount(0);
  await result.getByRole("button", { name: "Close analysis" }).click();
  await page.reload();
  await journal.getByRole("button", { name: "Saved runs" }).click();
  await journal.getByRole("button", { name: /BTC\/USD closes/ }).click();
  await expect(result.getByText("Check fee assumptions")).toBeVisible();
  await result.getByRole("button", { name: "Delete comment 1" }).click();
  await expect(result.getByText("Check fee assumptions")).toHaveCount(0);
  expect(calls).toEqual([]);
});

test("switching pairs keeps journal examples separate and updates chart links", async ({ page }) => {
  await page.goto("/research");
  const journal = page.getByRole("region", { name: "Paper Trade Journal" });
  await expect(journal.getByText("Local demo")).toBeVisible();
  const picker = journal.getByLabel("Trading pair");
  await expect(picker.locator("option")).toHaveCount(16);
  for (const symbol of ["EURUSD", "HBARUSD", "EURUSD"]) {
    await picker.selectOption(symbol);
    await journal.getByRole("button", { name: "Run or reuse" }).click();
    const result = page.getByRole("dialog");
    await expect(result).toContainText(symbol.slice(0, -3) + "/USD");
    await expect(result.locator("a").filter({ hasText: "chart" }).first()).toHaveAttribute("href", "/evidence/" + symbol.toLowerCase());
    await page.keyboard.press("Escape");
    await expect(result).toBeHidden();
  }
});

test("the research line follows incoming trades, supports inspection and isolates pairs", async ({ page }) => {
  const requests: string[] = [];
  let tick = 0;
  const now = Date.now();
  await page.route("**/api/pair-analysis?*", route => {
    const symbol = new URL(route.request().url()).searchParams.get("symbol");
    requests.push(route.request().method() + " " + symbol);
    const price = symbol === "BTCUSD" ? (tick++ ? 95 : 105) : 21;
    return route.fulfill({ json: { symbol, price, source: "Fixture", observedAt: new Date(now + tick * 10000).toISOString(),
      history: [{ time: now - 7200000, price: 100 }, { time: now - 120000, price: 102 }] } });
  });
  await page.goto("/research");
  const chart = page.getByRole("region", { name: "BTC/USD market chart" });
  await expect(chart).toHaveAttribute("data-direction", "up");
  const slider = chart.getByRole("slider");
  const line = slider.locator('path[data-motion=""]');
  const initial = await line.getAttribute("d");
  await slider.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", /\$100 at/);
  await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", /\$102 at/);
  await chart.getByRole("button", { name: "Check BTC/USD quote" }).click();
  await expect(chart).toHaveAttribute("data-direction", "down");
  await expect(line).not.toHaveAttribute("d", initial!);
  await chart.getByRole("button", { name: "1H", exact: true }).click();
  await expect(slider).toHaveAttribute("aria-valuemax", "2");
  await page.getByLabel("Trading pair").selectOption("SOLUSD");
  await expect(chart).toHaveCount(0);
  await expect(page.getByRole("region", { name: "SOL/USD market chart" }).getByText("$21", { exact: true })).toBeVisible();
  expect(requests).toContain("GET SOLUSD");
  expect(requests.every(r => r.startsWith("GET "))).toBe(true);
});

test("loading reserves the chart and a failed refresh preserves the last quote", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let attempts = 0;
  await page.route("**/api/pair-analysis?*", async route => {
    attempts++;
    if (attempts === 2) return route.fulfill({ status: 503, json: { error: "quote" } });
    await gate;
    const now = Date.now();
    return route.fulfill({ json: { symbol: "BTCUSD", price: 123, source: "Fixture",
      observedAt: new Date(now).toISOString(), history: [{ time: now - 60000, price: 110 }] } });
  });
  await page.goto("/research", { waitUntil: "domcontentloaded" });
  const chart = page.getByRole("region", { name: "BTC/USD market chart" });
  const refresh = chart.getByRole("button", { name: "Check BTC/USD quote" });
  await expect(chart.getByText(/Loading BTC/)).toBeVisible();
  await expect(refresh).toBeDisabled();
  await expect(chart.getByText(/Still waiting for BTC/)).toBeVisible({ timeout: 8000 });
  const height = (await chart.boundingBox())!.height;
  release();
  await expect(chart.getByRole("slider")).toBeVisible();
  expect(Math.abs((await chart.boundingBox())!.height - height)).toBeLessThan(28);
  await refresh.click();
  await expect(chart.getByText(/Update failed/)).toBeVisible();
  await expect(chart.getByRole("slider")).toBeVisible();
  await expect(chart.getByText("$123", { exact: true })).toBeVisible();
  await refresh.click();
  await expect(chart.getByText(/Update failed/)).toHaveCount(0);
});

test("a late gold quote cannot replace tab history or reverse the next move", async ({ page }) => {
  const now = Date.now();
  let tick = { price: 105, time: now - 20000 };
  await page.route("**/api/pair-analysis?*", route => {
    const symbol = new URL(route.request().url()).searchParams.get("symbol");
    return route.fulfill({ json: { symbol, source: "Fixture", price: tick.price,
      observedAt: new Date(tick.time).toISOString() } });
  });
  await page.goto("/research");
  const picker = page.getByLabel("Trading pair");
  const chart = page.getByRole("region", { name: "XAU/USD market chart" });
  const refresh = chart.getByRole("button", { name: "Check XAU/USD quote" });
  await expect(page.getByRole("region", { name: "BTC/USD market chart" })
    .getByText("$105", { exact: true })).toBeVisible();
  await picker.selectOption("XAUUSD");
  await expect(chart.getByText("$105", { exact: true })).toBeVisible();
  tick = { price: 95, time: now - 10000 };
  await refresh.click();
  await expect(chart).toHaveAttribute("data-direction", "down");

  tick = { price: 999, time: now - 30000 };
  const late = page.waitForResponse("**/api/pair-analysis?*symbol=XAUUSD");
  await refresh.click();
  await late;
  await expect(refresh).toBeEnabled();
  await expect(chart.getByText("$95", { exact: true })).toBeVisible();
  await picker.selectOption("BTCUSD");
  await expect(chart).toHaveCount(0);
  await picker.selectOption("XAUUSD");
  await expect(chart.getByText("$95", { exact: true })).toBeVisible();
  await expect(chart.getByRole("slider")).toHaveAttribute("aria-valuemax", "1");

  tick = { price: 109, time: now };
  await refresh.click();
  await expect(chart).toHaveAttribute("data-direction", "up");
  await expect(chart.getByText(/Low \$95 .* High \$109/)).toBeVisible();
  await expect(chart.getByRole("slider")).toHaveAttribute("aria-valuemax", "2");
});

test("gold never joins a new provider's quote to another provider's stored ticks", async ({ page }) => {
  const now = Date.now();
  let quote = { source: "Previous provider", price: 999, observedAt: new Date(now - 10000).toISOString() };
  await page.route("**/api/pair-analysis?*", route => {
    const symbol = new URL(route.request().url()).searchParams.get("symbol");
    return route.fulfill({ json: { symbol, ...quote } });
  });
  await page.goto("/research");
  const picker = page.getByLabel("Trading pair");
  const chart = page.getByRole("region", { name: "XAU/USD market chart" });
  await expect(page.getByRole("region", { name: "BTC/USD market chart" })
    .getByText("$999", { exact: true })).toBeVisible();
  await picker.selectOption("XAUUSD");
  await expect(chart.getByText("$999", { exact: true })).toBeVisible();
  await picker.selectOption("BTCUSD");
  await expect(chart).toHaveCount(0);
  quote = { source: "New provider", price: 105, observedAt: new Date(now).toISOString() };
  await picker.selectOption("XAUUSD");
  await expect(chart.getByText("$105", { exact: true })).toBeVisible();
  await expect(chart).toHaveAttribute("data-direction", "flat");
  await expect(chart).not.toContainText("$999");
});

test("a future gold cache entry cannot block fresh quotes", async ({ page }) => {
  const now = Date.now();
  let price = 105;
  await page.route("**/api/pair-analysis?*", route => {
    const symbol = new URL(route.request().url()).searchParams.get("symbol");
    return route.fulfill({ json: { symbol, source: "Fixture", price,
      observedAt: new Date(price === 105 ? now - 10000 : now).toISOString() } });
  });
  await page.goto("/research");
  await expect(page.getByRole("region", { name: "BTC/USD market chart" })
    .getByText("$105", { exact: true })).toBeVisible();
  await page.evaluate(() => {
    sessionStorage.setItem("trade:gold-spot:1h", JSON.stringify({
      source: "Fixture", points: [{ time: Date.now() + 86400000, price: 999 }],
    }));
  });
  await page.getByLabel("Trading pair").selectOption("XAUUSD");
  const chart = page.getByRole("region", { name: "XAU/USD market chart" });
  await expect(chart.getByText("$105", { exact: true })).toBeVisible();
  price = 109;
  await chart.getByRole("button", { name: "Check XAU/USD quote" }).click();
  await expect(chart.getByText("$109", { exact: true })).toBeVisible();
  await expect(chart).toHaveAttribute("data-direction", "up");
});

test("journal charts share updated quotes without changing saved performance", async ({ page }) => {
  let count = 0;
  const now = Date.now();
  await page.route("**/api/pair-analysis?*", route => {
    const price = ++count === 1 ? 105 : 95;
    return route.fulfill({ json: { symbol: "BTCUSD", source: "Fixture", price,
      observedAt: new Date(now + count * 1000).toISOString(),
      history: [{ time: now - 600000, price: 100 }, { time: now - 300000, price: 101 }] } });
  });
  await page.goto("/research");
  await expect(page.getByRole("slider", { name: /BTC/ })).toBeVisible();
  await page.getByRole("button", { name: "Run or reuse" }).click();
  const result = page.getByRole("dialog");
  const chart = result.getByRole("region", { name: "BTC/USD market chart" });
  await expect(chart).toHaveAttribute("data-direction", "up");
  const paths = result.locator("summary svg path:first-child");
  await expect(paths).toHaveCount(3);
  const initial = await paths.evaluateAll(items => items.map(item => item.getAttribute("d")));
  const levels = result.locator("summary b");
  await expect(levels.nth(1)).toHaveText("$105");
  expect(count).toBe(1);
  await chart.getByRole("button", { name: "Check BTC/USD quote" }).click();
  await expect(chart).toHaveAttribute("data-direction", "down");
  await expect(levels.nth(1)).toHaveText("$95");
  for (const [i, path] of initial.entries()) await expect(paths.nth(i)).not.toHaveAttribute("d", path!);
  await expect(result.getByText("+$0.099", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("region", { name: "BTC/USD market chart" })).toHaveAttribute("data-direction", "down");
  expect(count).toBe(2);
});
