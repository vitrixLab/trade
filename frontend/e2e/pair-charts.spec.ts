import {test,expect} from "@playwright/test";
import {chartPairs} from "../lib/chart-data";

test.describe.configure({mode:"parallel"});

test("crypto chart credits and update guidance live in Terms of use",async ({page})=>{
  await page.goto("/charts/btcusd");
  await expect(page.getByText(/The latest bar may still change/)).toHaveCount(0);
  await expect(page.getByText(/Lightweight Charts™ Copyright/)).toHaveCount(0);
  await page.getByRole("contentinfo").getByRole("link",{name:"Terms of use"}).click();
  const credits=page.locator("#market-data");
  await expect(credits).toContainText("Binance.US prices in USD");
  await expect(credits).toContainText("The latest bar may still change.");
  await expect(credits.getByRole("link",{name:/Lightweight Charts™ Copyright/})).toHaveAttribute("href","https://www.tradingview.com/");
});

for (const {symbol} of chartPairs) {
  test(symbol+" loads the chart on the picker and pair detail",async ({page})=>{
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.route("**/api/market/prices",route=>route.fulfill({json:{quotes:[]}}));
    await page.route("**/api/market/candles?*",route=>{
      const params=new URL(route.request().url()).searchParams;
      return route.fulfill({json:{symbol:params.get("symbol"),interval:params.get("interval"),
        bars:[0,1,2].map(i=>({time:1700000000+i*3600,open:100,high:104,low:98,close:101+i,volume:120}))}});
    });
    await page.route("**/www.tradingview-widget.com/**",route=>
      route.fulfill({contentType:"text/html",body:"<p>Embedded chart</p>"}));
    const picker=symbol==="XAUUSD"?"/charts":"/charts?pair="+symbol;
    const detail="/charts/"+symbol.toLowerCase();
    const chart=page.getByRole("region",{name:symbol+" chart",exact:true});
    for (const path of [picker,detail]) {
      await page.goto(path,{waitUntil:"domcontentloaded"});
      if(path===picker){
        const select=page.getByLabel("Market pair",{exact:true});
        await expect(select).toHaveValue(symbol);
        await expect(select.locator("option:checked")).toHaveAttribute("hidden","");
        await expect(select.locator("option:enabled")).toHaveCount(chartPairs.length-1);
        await expect(page.getByRole("button",{name:"Show chart",exact:true})).toBeDisabled();
      }
      if(symbol==="EURUSD" || symbol==="XAUUSD"){
        await expect(chart.locator("iframe")).toBeVisible();
        await expect(chart.getByText("Chart provided by TradingView.",{exact:true})).toBeVisible();
        await expect(chart.locator('a[href*="tradingview.com"]')).toHaveCount(0);
        await expect(chart.locator("iframe")).not.toHaveAttribute("sandbox",/allow-popups/);
        await expect(chart.frameLocator("iframe").getByText("Embedded chart")).toBeVisible();
      } else {
        await expect(chart.getByText("Drawing chart")).toHaveCount(0);
        await expect(chart.getByRole("group",{name:"Bar interval"})).toBeVisible();
        await expect(chart.getByText("103.00")).toBeVisible();
        const host=chart.getByRole("group",{name:/Price and volume/});
        await expect(host).toHaveCSS("isolation","isolate");
        await expect(host.locator("canvas").first()).toBeVisible();
      }
    }
    await expect(chart.getByText(/Loading TradingView chart|Drawing chart/)).toBeHidden();
  });
}

test("the current gold chart cannot be resubmitted",async ({page})=>{
  await page.route("**/www.tradingview-widget.com/**",route=>
    route.fulfill({contentType:"text/html",body:"<p>Gold chart</p>"}));
  await page.goto("/charts?pair=XAUUSD");
  const frame=page.locator("iframe");
  await expect(frame).toBeVisible();
  const picker=page.getByRole("form",{name:"Chart selection"});
  const prevented=await picker.evaluate(node=>{
    let blocked=false;
    const check=(event:SubmitEvent)=>{
      blocked=event.defaultPrevented;
      event.preventDefault();
    };
    document.addEventListener("submit",check,{once:true});
    (node as HTMLFormElement).requestSubmit();
    return blocked;
  });
  expect(prevented).toBe(true);
  await picker.getByLabel("Market pair").selectOption("BTCUSD");
  await expect(picker.getByRole("button",{name:"Show chart",exact:true})).toBeEnabled();
  await expect(frame).toHaveAttribute("title",/XAUUSD/);
});
