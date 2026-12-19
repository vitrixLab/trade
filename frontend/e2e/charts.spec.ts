import { expect, test } from "@playwright/test";
import { parseBars } from "../lib/chart-data";

test("candle history rejects unsupported markets and invalid bars", async ({ request }) => {
  for (const q of ["symbol=BTCUSD&interval=3s","symbol=USGOLD&interval=1h"]) {
    expect((await request.get("/api/market/candles?"+q)).status()).toBe(400);
  }
  const bar = [1700000000000,"10","12","9","11","15"];
  expect(parseBars([null,bar,bar,[1700000010000,"10","8","9","11","15"]])).toEqual([
    {time:1700000000,open:10,high:12,low:9,close:11,volume:15}
  ]);
});

test("inspect crypto candles, change interval and recover from missing history", async ({ page }) => {
  await page.setViewportSize({width:360,height:800});
  await page.route("**/api/market/prices", route=>route.fulfill({json:{quotes:[]}}));
  let offline = true;
  await page.route("**/api/market/candles?*", route=>{
    const interval = new URL(route.request().url()).searchParams.get("interval");
    if (interval === "15m" && offline) return route.fulfill({status:503});
    const bars = [0,1,2].map(i=>({time:1700000000+i*3600,open:100,high:104,low:98,close:101+i,volume:120}));
    return route.fulfill({json:{symbol:"BTCUSD",interval,bars}});
  });
  await page.goto("/evidence/btcusd");
  const chart = page.getByRole("region",{name:"BTCUSD chart"});
  await expect(chart.locator("canvas").first()).toBeVisible();
  await expect(chart.getByText("103.00")).toBeVisible();
  await expect(chart.getByRole("group",{name:"Bar interval"}).getByRole("button",{pressed:true})).toHaveText("1h");
  await expect(chart.getByRole("group",{name:"Chart style"}).getByRole("button",{pressed:true})).toHaveAccessibleName("Candlesticks");
  await chart.getByRole("group",{name:/Price and volume/}).press("ArrowLeft");
  await expect(chart.getByText("102.00")).toBeVisible();
  await chart.getByRole("button",{name:"Line chart"}).click();
  await expect(chart.getByRole("button",{name:"Line chart"})).toHaveAttribute("aria-pressed","true");
  await chart.getByRole("button",{name:"15m"}).click();
  await expect(chart.getByText(/History unavailable/)).toBeVisible();
  await expect(chart.locator("canvas")).toHaveCount(0);
  offline = false;
  await chart.getByRole("button",{name:"Retry"}).click();
  await expect(chart.locator("canvas").first()).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
