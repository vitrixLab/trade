import { expect, test, type Locator } from "@playwright/test";

async function expectScallops(card: Locator, surface: "synthetic" | "paper") {
  await expect(card).toHaveCSS("background-color", surface === "synthetic" ? "rgb(41, 67, 56)" : "rgb(255, 254, 249)");
  await expect(card).toHaveCSS("background-image", /radial-gradient.*radial-gradient/);
}

test("review synthetic instruments and USD pairs on mobile", async ({ page }) => {
  await page.setViewportSize({width: 360, height: 800});
  for (const path of ["/", "/workspace"]) {
    await page.goto(path);
    await expectScallops(page.getByRole("region", { name: "Synthetic evidence" }), "synthetic");
    const link = page.getByRole("link", { name: "US spot gold", exact: true });
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/evidence/usgold");
    await expectScallops(page.getByRole("region", { name: "Paper replay" }), "paper");
    await expect(page.getByText("$3,500.990", {exact:true})).toBeVisible();
    await page.locator("summary").click();
    await expect(page.locator("pre")).toContainText("synthetic-paper");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  for (const symbol of ["MNQ","MGC"]) {
    await page.getByRole("link", { name: symbol, exact: true }).click();
    await expect(page).toHaveURL("/evidence/"+symbol.toLowerCase());
    await expect(page.getByText("Volume · contracts")).toBeVisible();
  }
  await page.route("**/api/market/prices", route => route.fulfill({json:{quotes:[
    {symbol:"BTCUSD", price:"12345", unit:"USD per coin", observedAt:"2026-12-01T00:00:00Z", source:"Binance.US", kind:"last trade"}
  ]}}));
  await page.getByRole("link",{name:"BTC / USD"}).click();
  await expect(page.getByRole("status",{name:"Pair quote"})).toContainText("12345");
  await expect(page.getByRole("status",{name:"Pair quote"})).toHaveCSS("background-image", "none");
  await page.locator("summary").click();
  await expect(page.locator("pre")).toContainText("BTCUSD");
  await page.getByRole("link",{name:"ETH / USD"}).click();
  await expect(page.getByRole("status",{name:"Pair quote"})).toContainText("unavailable");
});

test("gold replay shows its spread and keeps feedback local", async ({ page }) => {
  await page.goto("/evidence/usgold");
  const replay = page.getByRole("region", { name: "Paper replay" });
  await expect(replay.getByText("$0.02", { exact: true })).toBeVisible();
  await expect(replay.getByText("$3,501.00", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Review plan" })).toHaveAttribute("href", "/workspace?status=all&plan=spot-gold#plan-detail");
  const post = page.getByRole("article", { name: "US spot gold" });
  await post.getByRole("button", { name: "Like", exact: true }).click();
  await post.getByRole("button", { name: "Comment" }).click();
  await post.getByLabel("Private comment").fill("Check the spread");
  await post.getByRole("button", { name: "Add comment" }).click();
  await page.reload();
  await expect(post.getByRole("button", { name: "Liked" })).toHaveAttribute("aria-pressed", "true");
  await expect(post.getByText("Check the spread")).toBeVisible();
  await post.getByRole("button", { name: "Delete comment 1" }).click();
  await expect(post.getByText("Check the spread")).toHaveCount(0);
});

test("paper replay prices fit beside the rail on a narrow tablet", async ({ page }) => {
  await page.setViewportSize({width: 768, height: 1024});
  await page.goto("/evidence/usgold");
  const values = page.getByRole("region", {name: "Paper replay"}).locator("dd");
  await expect(values).toHaveCount(2);
  await page.evaluate(() => document.fonts.ready);
  const lines = await values.evaluateAll(nodes => nodes.map(node => {
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getClientRects().length;
  }));
  expect(lines).toEqual([1, 1]);
});

test("paper checks follow the pair and leave the market chart unpatterned", async ({ page }) => {
  await page.setViewportSize({width: 320, height: 720});
  await page.route("**/api/market/candles?*", route => {
    const { searchParams } = new URL(route.request().url());
    const bars = [{time: 1700000000, open: 100, high: 104, low: 98, close: 101, volume: 120}];
    return route.fulfill({json: {symbol: searchParams.get("symbol"), interval: searchParams.get("interval"),
      bars, capturedAt: 1700008000000}});
  });
  await page.goto("/evidence?pair=BTCUSD");
  const chart = page.getByRole("region", {name: "BTCUSD chart"});
  await expect(chart).toHaveCSS("background-image", "none");
  await expect(chart.getByRole("region", {name: "Paper check · BTCUSD · 1h"})).toBeVisible();
  await chart.getByRole("button", {name: "15m"}).click();
  const check = chart.getByRole("region", {name: "Paper check · BTCUSD · 15m"});
  await expectScallops(check, "paper");
  await chart.getByRole("button", {name: "Pause updates"}).click();
  await check.getByText("Compare and export").press("Enter");
  await expect(check.locator("time")).toHaveAttribute("datetime", "2023-11-15T00:26:40.000Z");
  await check.getByRole("button", {name: "Compare", exact: true}).click();
  const results = check.getByRole("region", {name: "Comparison results"});
  await expect(results.getByRole("columnheader", {name: "ETHUSD"})).toBeVisible();
  expect(await results.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await chart.getByRole("button", {name: "Resume updates"}).click();
  await expect(check.getByText("Compare and export")).toHaveCount(0);

  await page.route("https://www.tradingview-widget.com/**", route => route.abort());
  await page.goto("/evidence/eurusd");
  const forex = page.getByRole("region", {name: "Paper check · EURUSD"});
  await expectScallops(forex, "paper");
  await expect(forex.getByRole("link")).toHaveAttribute("href", "/market/source/eurusd");
});

test("overview pair labels point to their own quotes", async ({ page }) => {
  await page.goto("/");
  for (const [name, slug] of [["XAU / USD spot", "xauusd"], ["BTC / USD", "btcusd"], ["BNB / USD", "bnbusd"]]) {
    await expect(page.getByRole("link", {name, exact:true})).toHaveAttribute("href", "/evidence/" + slug);
  }
});
