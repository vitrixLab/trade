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
  await page.goto("/evidence/btcusd");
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
  await page.goto("/evidence/eurusd",{waitUntil:"domcontentloaded"});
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
