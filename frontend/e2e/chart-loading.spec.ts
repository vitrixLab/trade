import { financeLogin } from "./finance-login";
import {test,expect} from "@playwright/test";

test("chart skeleton follows the request and clears on failure",async ({page})=>{
  let release!:()=>void;
  const gate=new Promise<void>(resolve=>{release=resolve;});
  await page.route("**/api/market/prices",route=>route.fulfill({json:{quotes:[]}}));
  await page.route("**/api/market/candles?*",async route=>{
    await gate;
    await route.fulfill({status:503});
  });
  await page.goto("/charts/btcusd");
  await expect(page.getByText("Fetching price history")).toBeVisible();
  release();
  await expect(page.getByText(/History unavailable/)).toBeVisible();
  await expect(page.getByText("Fetching price history")).toHaveCount(0);
});

test("embedded chart releases its placeholder on frame load",async ({page})=>{
  let release!:()=>void;
  const gate=new Promise<void>(resolve=>{release=resolve;});
  await page.route("**/www.tradingview-widget.com/**",async route=>{
    await gate;
    await route.fulfill({contentType:"text/html",body:"<p>Chart frame</p>"});
  });
  await page.goto("/charts/eurusd",{waitUntil:"domcontentloaded"});
  await expect(page.getByText("Loading TradingView chart")).toBeVisible();
  release();
  await expect(page.frameLocator("iframe").getByText("Chart frame")).toBeVisible();
  await expect(page.getByText("Loading TradingView chart")).toHaveCount(0);
  await expect(page.getByText("Drawing chart")).toBeHidden();
});

test("fast charts reveal once and respect reduced motion",async ({page})=>{
  test.skip(process.env.FINANCE_RESEARCH_PILOT!=="1","Local pilot only");
  await financeLogin(page);
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/finance-research-plus/global-markets?view=dxy");
  await page.getByRole("button",{name:"Sensitivity"}).click();
  const badge=page.getByText("Drawing chart");
  await expect(badge).toBeVisible();
  const hold=await badge.evaluate(el=>{
    const overlay=el.closest("[aria-hidden=true]");
    return overlay ? getComputedStyle(overlay).animationDelay : null;
  });
  expect(hold).toBe("2.5s");
  await expect(badge).toBeHidden();
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.getByRole("button",{name:"Waterfall"}).click();
  await expect(badge).toBeHidden();
  await expect(page.locator("figure tbody tr")).toHaveCount(6);
});

test("GDP labels and tables stay outside the chart reveal",async ({page})=>{
  test.skip(process.env.FINANCE_RESEARCH_PILOT!=="1","Local pilot only");
  await financeLogin(page);
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/finance-research-plus/global-markets");
  await expect(page.locator("main summary strong").first()).toBeVisible();
  await expect(page.getByText("Drawing chart")).toHaveCount(0);
  await page.getByRole("button",{name:"Table",exact:true}).click();
  await expect(page.locator("figure tbody tr")).toHaveCount(8);
  await expect(page.getByText("Drawing chart")).toHaveCount(0);
  await page.getByRole("button",{name:"Columns",exact:true}).click();
  await expect(page.getByText("Drawing chart")).toBeVisible();
  await expect(page.locator("figure tbody tr")).toHaveCount(8);
  await expect(page.locator("figure figcaption")).toBeVisible();
});

test("mobile gold reserves the iframe bounds and can retry a slow embed",async ({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.clock.install();
  let first=true;
  await page.route("**/www.tradingview-widget.com/**",async route=>{
    if(first){ first=false; return; }
    await route.fulfill({contentType:"text/html",body:"<button>Inspect chart</button>"});
  });
  await page.goto("/charts",{waitUntil:"domcontentloaded"});
  const loading=page.getByRole("status").filter({hasText:"Loading TradingView chart"});
  await expect(loading).toBeVisible();
  const frame=page.locator("iframe");
  expect(await loading.boundingBox()).toEqual(await frame.boundingBox());
  expect(await loading.locator("i").first().evaluate(el=>el.getBoundingClientRect().width)).toBeLessThanOrEqual(6);
  expect(await loading.evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0);
  await page.clock.fastForward(16000);
  await expect(page.getByText(/taking longer/)).toBeVisible();
  await page.getByRole("button",{name:"Retry",exact:true}).click();
  await expect(page.frameLocator("iframe").getByText("Inspect chart")).toBeVisible();
  await expect(loading).toHaveCount(0);
  await expect(page.getByText("Drawing chart")).toHaveCount(0);
});

for(const width of [390,1440]){
  test("crypto loading and canvas share plot bounds at "+width+"px",async ({page})=>{
    await page.setViewportSize({width,height:844});
    let release!:()=>void;
    const gate=new Promise<void>(resolve=>{release=resolve;});
    await page.route("**/api/market/candles?*",async route=>{
      await gate;
      await route.fulfill({json:{symbol:"BTCUSD",interval:"1h",
        bars:[0,1,2].map(i=>({time:1700000000+3600*i,open:100,high:104,low:98,close:101+i,volume:120}))}});
    });
    await page.goto("/charts?pair=BTCUSD");
    const pending=page.getByRole("status").filter({hasText:"Fetching price history"});
    await expect(pending).toBeVisible();
    const bounds=await pending.boundingBox();
    release();
    const plot=page.getByRole("group",{name:/Price and volume/});
    await expect(plot.locator("canvas").first()).toBeVisible();
    const ready=await plot.boundingBox();
    expect(ready?.width).toEqual(bounds?.width);
    expect(ready?.height).toEqual(bounds?.height);
    expect(Math.abs(ready!.y-bounds!.y)).toBeLessThanOrEqual(1);
    await expect(page.getByText("Drawing chart")).toHaveCount(0);
  });
}
