import { expect, test } from "@playwright/test";
import { collectionSymbols, publicSnapshot, sourcePath } from "../lib/collection";

test("source directory links every pair and keeps quotes readable on mobile", async ({page,request})=>{
  await page.setViewportSize({width:320,height:840});
  await page.goto("/market/source");
  const links = page.locator('main .feed-stream a');
  await expect(links).toHaveCount(collectionSymbols.length);
  expect(await links.evaluateAll(items=>items.map(item=>item.getAttribute("href")).sort()))
    .toEqual(collectionSymbols.map(sourcePath).sort());
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await links.first().click();
  await expect(page.getByRole("region",{name:"Saved observation"}).getByRole("link",{name:/View chart/})).toBeVisible();
  await expect(page.getByRole("region",{name:"Saved observation"}).locator('[aria-busy="true"]')).toHaveCount(0);
  await expect(page.getByRole("link",{name:"All sources"})).toHaveAttribute("href","/market/source");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect((await request.get("/market/source/invalid")).status()).toBe(404);
});

test("the collection adapter projects only branded source paths", () => {
  const url = "https://api.binance.us/api/v3/trades?symbol=ETHUSD&limit=1";
  const snapshot = publicSnapshot({currency:"USD",series:[{
    symbol:"ETHUSD", unit:"USD per ETH", provider:"Binance.US", kind:"last trade", url,
    observation:{value:"123.45",observedAt:"2026-12-01T00:00:00Z",url},
    lastAttempt:{status:"saved",retrievedAt:"2026-12-01T00:01:00Z",url}
  }]});
  expect(JSON.stringify(snapshot)).not.toContain("api.binance.us");
  expect(snapshot.series[0]).toMatchObject({url:"/market/source/ethusd",provider:"Binance.US",
    observation:{url:"/market/source/ethusd",value:"123.45"}});
});

test("market feed, research and JSON use same-origin sources", async ({ page, request }) => {
  await page.setViewportSize({width:360,height:800});
  const res = await request.get("/api/market/collection");
  expect(res.ok()).toBe(true);
  const data = await res.json();
  expect(JSON.stringify(data)).not.toContain("https://");
  await page.goto("/market/collection");
  for (const symbol of ["BTCUSD","ETHUSD","XAUUSD","EURUSD"]) {
    await expect(page.locator("#"+symbol).getByRole("link",{name:"Source"}))
      .toHaveAttribute("href","/market/source/"+symbol.toLowerCase());
  }
  await page.locator("#XAUUSD").getByRole("link",{name:"Source"}).click();
  await expect(page).toHaveURL("/market/source/xauusd");
  await expect(page).toHaveTitle(/XAUUSD market source/);
  await expect(page.getByRole("region",{name:"Saved observation"})).toContainText("2600.25");
  const chart = page.getByRole("region",{name:"Saved observation"}).getByRole("link",{name:"View chart for XAU / USD"});
  await expect(chart).toHaveAttribute("href","/evidence/xauusd");
  await expect(chart).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.goto("/research");
  await expect(page.getByRole("link",{name:"Gold API"})).toHaveAttribute("href","/market/source/xauusd");
  expect((await request.get("/market/source/invalid")).status()).toBe(404);
});
