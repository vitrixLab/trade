import { test, expect } from "@playwright/test";

test("the collection feed sorts by observation, remembers bookmarks and copies links", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read","clipboard-write"]);
  await page.setViewportSize({width: 360, height: 780});
  const series = ["BTCUSD","ETHUSD"].map((symbol,i) => ({
    symbol, provider:"Example", kind:"last trade", unit:`USD per ${symbol.slice(0,-3)}`, url:"https://example.org/",
    observation:{value:"100", observedAt:"2026-12-1"+i+"T10:00:00.000Z"}, lastAttempt:null
  }));
  await page.route("**/api/market/collection", route => route.fulfill({json:{currency:"USD",series}}));
  await page.goto("/market/collection");
  await expect(page.getByRole("article").first()).toHaveAttribute("id","ETHUSD");
  await page.getByRole("button",{name:"Save BTCUSD"}).click();
  await page.reload();
  await page.getByRole("button",{name:"Saved",exact:true}).click();
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("button",{name:"Copy link"}).click();
  await expect(page.getByText("Link copied")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(new URL("/market/collection#BTCUSD",page.url()).href);
  await page.getByRole("button",{name:"Saved BTCUSD"}).press("Enter");
  await expect(page.getByRole("button",{name:"Saved",exact:true})).toBeFocused();
  await expect(page.getByText(/Choose Save/)).toBeVisible();
});

test("scallops remain visible for flat, gain, loss and unavailable-baseline quotes", async ({ page }) => {
  const series = [
    {symbol:"BTCUSD", provider:"Example", kind:"last trade", unit:"USD per BTC", minuteBaseline:"100",
      observation:{value:"100",observedAt:"2026-01-01T00:00:00Z"}, lastAttempt:{status:"saved",retrievedAt:"2026-01-01T00:00:00Z"}},
    {symbol:"ETHUSD", provider:"Example", kind:"last trade", unit:"USD per ETH", minuteBaseline:"100",
      observation:{value:"101",observedAt:"2026-01-01T00:00:00Z"}, lastAttempt:{status:"saved",retrievedAt:"2026-01-01T00:00:00Z"}},
    {symbol:"SOLUSD", provider:"Example", kind:"last trade", unit:"USD per SOL", minuteBaseline:"100",
      observation:{value:"99",observedAt:"2026-01-01T00:00:00Z"}, lastAttempt:{status:"saved",retrievedAt:"2026-01-01T00:00:00Z"}},
    {symbol:"XRPUSD", provider:"Example", kind:"last trade", unit:"USD per XRP",
      observation:{value:"100",observedAt:"2026-01-01T00:00:00Z"}, lastAttempt:{status:"saved",retrievedAt:"2026-01-01T00:00:00Z"}},
  ];
  await page.route("**/api/market/collection", route => route.fulfill({json:{currency:"USD",series}}));
  await page.goto("/market/collection#BTCUSD");
  await expect(page.locator("#BTCUSD")).toBeFocused();
  await expect(page.locator("#BTCUSD")).toHaveClass(/trade-scallops/);
  await expect(page.locator("#BTCUSD")).not.toHaveAttribute("data-movement");
  expect(await page.locator("#BTCUSD").evaluate(element => getComputedStyle(element).backgroundImage)).toContain("radial-gradient");
  await expect(page.locator("#ETHUSD")).toHaveClass(/trade-scallops/);
  await expect(page.locator("#ETHUSD")).toHaveAttribute("data-movement","gain");
  expect(await page.locator("#ETHUSD").evaluate(element => getComputedStyle(element).backgroundImage)).toContain("radial-gradient");
  await expect(page.locator("#SOLUSD")).toHaveClass(/trade-scallops/);
  await expect(page.locator("#SOLUSD")).toHaveAttribute("data-movement","loss");
  expect(await page.locator("#SOLUSD").evaluate(element => getComputedStyle(element).backgroundImage)).toContain("radial-gradient");
  await expect(page.locator("#XRPUSD")).toHaveClass(/trade-scallops/);
  await expect(page.locator("#XRPUSD")).not.toHaveAttribute("data-movement");
  expect(await page.locator("#XRPUSD").evaluate(element => getComputedStyle(element).backgroundImage)).toContain("radial-gradient");
  for (const pair of ["BTCUSD","XRPUSD"]) {
    await expect(page.locator("#"+pair)).toHaveCSS("background-color","rgb(248, 250, 252)");
  }
  await expect(page.locator("#XRPUSD")).not.toContainText("1m P&L");
  await page.emulateMedia({forcedColors:"active"});
  for (const card of await page.locator("article.trade-scallops").all()) {
    await expect(card).toHaveCSS("background-image","none");
  }
});

test("a slow collection keeps static cards after the shimmer and respects reduced motion", async ({ page }) => {
  let release!: () => void;
  const delayed = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/market/collection", async route => {
    await delayed;
    await route.fulfill({ json: { currency: "USD", series: [] } });
  });
  try {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/market/collection");
    const feed = page.getByRole("region", { name: "Market updates" });
    const status = feed.getByRole("status");
    const placeholders = feed.locator(".feed-placeholder");
    await expect(status).toContainText("Reading storage");
    await expect(placeholders).toHaveCount(4);
    const avatar = placeholders.first().locator(".skeleton-avatar");
    await expect(avatar).toHaveCSS("animation-iteration-count", "2");
    await placeholders.evaluateAll(cards => {
      for (const card of cards) {
        for (const animation of card.getAnimations({ subtree: true })) animation.currentTime = 6000;
      }
    });
    await expect.poll(() => avatar.evaluate(node => node.getAnimations().length)).toBe(0);
    await expect(avatar).toBeVisible();
    await expect(status).toBeVisible();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(avatar).toHaveCSS("animation-name", "none");
    await expect(avatar).toHaveCSS("background-image", "none");
  } finally {
    release();
  }
  await expect(page.getByText("No observations collected yet.")).toBeVisible();
  await expect(page.locator(".feed-placeholder")).toHaveCount(0);
});

test("one-minute unit P&L tints the entire card only for directional moves", async ({page}) => {
  const series = ["BTCUSD","ETHUSD","SOLUSD","LINKUSD"].map((symbol, i) => ({
    symbol, provider:"Example", kind:"last trade", unit:`USD per ${symbol.slice(0,-3)}`,
    minuteBaseline:["100","102","101",undefined][i],
    observation:{value:"101",observedAt:"2026-01-01T00:00:00Z"},
    lastAttempt:{status:"saved",retrievedAt:"2026-01-01T00:00:00Z"}
  }));
  await page.route("**/api/market/collection", route => route.fulfill({json:{currency:"USD",series}}));
  await page.goto("/market/collection");
  for (const [id, amount, color] of [
    ["BTCUSD","+$1.00","rgb(230, 248, 236)"], ["ETHUSD","-$1.00","rgb(255, 235, 235)"]
  ]) {
    const card = page.locator("#"+id);
    await expect(card).toContainText("1m P&L / unit");
    await expect(card).toContainText(amount);
    await expect(card).toHaveCSS("background-color",color);
  }
  await expect(page.locator("#SOLUSD")).toContainText("$0.00");
  await expect(page.locator("#LINKUSD")).not.toContainText("1m P&L");
  await expect(page.locator("article[data-movement]")).toHaveCount(2);
});

test("pagination keeps shared pairs and bookmarks accessible", async ({page}) => {
  await page.setViewportSize({width:320,height:760});
  const series = ["BTCUSD","ETHUSD","SOLUSD","LINKUSD","HBARUSD"].map(symbol => ({
    symbol, provider:"Example", kind:"last trade", unit:`USD per ${symbol.slice(0,-3)}`, minuteBaseline:"100",
    observation:{value:"101",observedAt:"2026-01-01T00:00:00Z"}, lastAttempt:{status:"saved",retrievedAt:"2026-01-01T00:00:00Z"}
  }));
  await page.route("**/api/market/collection", route => route.fulfill({json:{currency:"USD",series}}));
  await page.goto("/market/collection");
  await expect(page.getByRole("article")).toHaveCount(4);
  await page.getByRole("button",{name:"Next",exact:true}).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.locator("#HBARUSD")).toContainText("1.00%");
  await page.getByRole("button",{name:"Save HBARUSD"}).click();
  await page.getByRole("button",{name:"Saved",exact:true}).click();
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.getByRole("navigation",{name:"Pagination"})).toHaveCount(0);
  await page.goto("/market/collection#HBARUSD");
  await expect(page.locator("#HBARUSD")).toBeVisible();
  await expect(page.getByRole("button",{name:"Previous"})).toBeEnabled();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test("Hot ranks USD volume, search accepts rapid typing and losers use 24h change", async ({page}) => {
  const series = ["BTCUSD","ETHUSD","SOLUSD","DOGEUSD","XRPUSD","ADAUSD"].map(symbol => ({
    symbol, provider:"Binance.US", kind:"last trade", unit:`USD per ${symbol.slice(0,-3)}`, minuteBaseline:"100",
    observation:{value:"101",observedAt:"2026-01-01T00:00:00Z"}, lastAttempt:{status:"saved",retrievedAt:"2026-01-01T00:00:00Z"}
  }));
  const activity = Object.fromEntries(series.map(({symbol},i)=>[symbol,{volume:10-i,change:i===1 ? -2 : 3}]));
  await page.route("**/api/market/activity", route=>route.fulfill({json:activity}));
  await page.route("**/api/market/collection", route=>route.fulfill({json:{currency:"USD",series}}));
  await page.goto("/market/collection");
  await page.getByRole("button",{name:"Hot",exact:true}).click();
  await expect(page.getByText(/5 pairs/)).toBeVisible();
  await expect(page.locator("article").first()).toHaveAttribute("id","BTCUSD");
  await page.getByRole("button",{name:"Next",exact:true}).click();
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.locator("article")).toHaveAttribute("id","XRPUSD");
  await page.getByRole("searchbox").pressSequentially("bitcoin");
  await expect(page.getByRole("searchbox")).toHaveValue("bitcoin");
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.locator("article")).toHaveAttribute("id","BTCUSD");
  await page.getByRole("button",{name:"Reset"}).click();
  await page.getByRole("button",{name:"Losers",exact:true}).click();
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.locator("article")).toHaveAttribute("id","ETHUSD");
  await expect(page.locator("#ETHUSD")).toHaveAttribute("data-movement","gain");
  await page.getByRole("button",{name:"All",exact:true}).click();
  await page.getByLabel("Sort pairs").selectOption("name");
  await expect(page.locator("article").first()).toHaveAttribute("id","ADAUSD");
});
