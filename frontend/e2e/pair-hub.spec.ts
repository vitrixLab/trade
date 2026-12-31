import { test, expect } from "@playwright/test";

test("pair hub supports keyboard inspection and a paused nonvisual table", async ({page}) => {
  await page.setViewportSize({width:320,height:720});
  await page.route("**/api/market/candles?*", route => {
    const symbol = new URL(route.request().url()).searchParams.get("symbol");
    const bars = [0,1,2].map(i=>({time:1700000000+i*3600,open:100,high:104,low:98,close:101+i,volume:120}));
    return route.fulfill({json:{symbol,interval:"1h",bars}});
  });
  await page.goto("/market/collection");
  await page.getByRole("link",{name:"Pair charts"}).click();
  await expect(page).toHaveURL("/charts");
  await expect(page.getByRole("option")).toHaveCount(15);
  await expect(page.getByLabel("Market pair")).toHaveValue("XAUUSD");
  await page.getByLabel("Market pair").selectOption("BTCUSD");
  await page.getByRole("button",{name:"Show chart",exact:true}).click();
  const plot = page.getByRole("group",{name:/Price and volume/});
  await plot.press("Home");
  await expect(page.locator('[aria-live="polite"].sr-only')).toContainText("close 101");
  await plot.press("End");
  await expect(page.locator('[aria-live="polite"].sr-only')).toContainText("close 103");
  await page.getByRole("button",{name:"Pause updates"}).click();
  await page.getByRole("button",{name:"Data table"}).click();
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("button",{name:"Back to chart",exact:true})).toBeVisible();
  await expect(page.getByRole("row")).toHaveCount(4);
  await expect(page.getByRole("button",{name:"Resume updates"})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByLabel("Market pair").selectOption("ETHUSD");
  await page.getByRole("button",{name:"Show chart",exact:true}).press("Enter");
  await expect(page).toHaveURL("/charts?pair=ETHUSD");
  await expect(page.getByRole("region",{name:"ETHUSD chart"})).toBeVisible();
  await expect(page.getByRole("link",{name:"Pair details"})).toHaveAttribute("href","/charts/ethusd");
});

test("gold has a saved-price alternative and unknown pairs are rejected",async ({page,request})=>{
  await page.route("https://www.tradingview-widget.com/**", route=>route.abort());
  await page.goto("/charts?pair=XAUUSD");
  await expect(page.getByRole("link",{name:"Read saved price and source"})).toHaveAttribute("href","/market/source/xauusd");
  expect((await request.get("/charts?pair=UNKNOWN")).status()).toBe(404);
  expect((await request.get("/charts/invalid")).status()).toBe(404);
});
