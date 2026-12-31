import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("API tester waits for a click and reports empty and failed responses", async ({page})=>{
  await page.goto("/api-tester");
  await expect(page.locator("output")).toHaveCount(0);
  await page.route("**/api/market/collection",route=>route.fulfill({status:204}));
  await page.getByRole("button",{name:"Send request"}).click();
  await expect(page.locator("pre")).toContainText("empty body");
  await page.route("**/api/market/collection",route=>route.abort());
  await page.getByRole("button",{name:"Send request"}).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Request failed");
});

test("footer notices are public and reachable from the landing page",async ({page})=>{
  for(const name of ["Terms of use","Privacy policy","Accessibility"]){
    await page.goto("/");
    await page.getByRole("contentinfo").getByRole("link",{name}).click();
    await expect(page.getByRole("heading",{level:1,name})).toBeVisible();
  }
});

test("comparison and export use matching completed bars in forced colors with enlarged text",async ({page})=>{
  await page.emulateMedia({forcedColors:"active", reducedMotion:"reduce"});
  await page.setViewportSize({width:390,height:800});
  await page.route("**/api/market/candles?*",route=>{
    const symbol = new URL(route.request().url()).searchParams.get("symbol");
    const bars = (symbol==="BTCUSD"?[0,1,2]:[0,2]).map(i=>({time:1700000000+i*3600,open:100,high:104,low:98,close:101+i,volume:120}));
    return route.fulfill({json:{symbol,interval:"1h",bars,capturedAt:1700008000000}});
  });
  await page.goto("/charts?pair=BTCUSD");
  await page.addStyleTag({content:"html {font-size:200%}"});
  await page.getByRole("button",{name:"Pause updates"}).click();
  await page.getByText("Compare and export").click();
  await page.getByRole("button",{name:"Compare",exact:true}).click();
  await expect(page.getByRole("region",{name:"Comparison results"}).getByRole("row")).toHaveCount(2);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  page.once("dialog",dialog=>dialog.accept());
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download snapshot JSON"}).click();
  const payload=JSON.parse(await readFile(await (await download).path(),"utf8"));
  expect(payload).toMatchObject({provider:"Binance.US",timezone:"UTC",symbol:"BTCUSD",interval:"1h"});
  expect(payload.bars.map((b:{incomplete:boolean})=>b.incomplete)).toEqual([false,false,true]);
  expect(payload.comparison.alignedClosedBars).toHaveLength(1);
});

test("keyboard can bypass the embedded chart and reach the attribution",async ({page})=>{
  await page.route("https://www.tradingview-widget.com/**",route=>route.fulfill({contentType:"text/html",body:"<button>Chart control</button>"}));
  await page.goto("/charts?pair=EURUSD");
  const skip=page.getByRole("link",{name:"Skip interactive chart"});
  // The skip link renders before the embedded chart joins the tab order.
  const control=page.frameLocator("iframe").getByRole("button",{name:"Chart control"});
  await expect(control).toBeVisible();
  await skip.focus();
  await page.keyboard.press("Tab");
  await expect(control).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(control).not.toBeFocused();
  const after=page.getByText("Chart provided by TradingView.",{exact:true});
  await expect(after).toBeVisible();
  await skip.press("Enter");
  await expect(after).toBeFocused();
});

test("overview quote links are reachable and notices provide a return target", async ({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto("/");
  const quote = page.getByRole("link",{name:"BTC / USD",exact:true});
  expect((await quote.boundingBox())?.height).toBeGreaterThanOrEqual(24);
  await page.getByRole("contentinfo").getByRole("link",{name:"Privacy policy"}).click();
  const notices = page.getByRole("navigation",{name:"Site notices"});
  await expect(notices.getByRole("link",{name:"Privacy policy"})).toHaveAttribute("aria-current","page");
  await page.getByRole("link",{name:/Back to top/}).press("Enter");
  await expect(page.getByRole("heading",{level:1})).toBeFocused();
});

test("research explains temporary reviews and recovers missing observations", async ({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,"localStorage",{get(){throw new Error("Unavailable");}}));
  await page.route("**/api/market/collection",route=>route.abort(),{times:1});
  await page.goto("/research");
  await page.getByRole("button",{name:"Retry collection"}).click();
  await expect(page.getByText("$2,600.25 / troy oz",{exact:true})).toBeVisible();
  const review = page.getByRole("button",{name:"Mark as reviewed"});
  await expect(review).toHaveAccessibleDescription(/only in this tab/);
  await review.press("Enter");
  await expect(page.getByRole("button",{name:"Reviewed",exact:true})).toHaveAttribute("aria-pressed","true");
});
