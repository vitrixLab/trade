import {test,expect} from "@playwright/test";

test("gold solo practice uses both fees, keeps the selected pair and separates pair histories", async ({page})=>{
  await page.route("https://www.tradingview-widget.com/**", route=>route.abort());
  await page.route("**/api/market/collection",route=>route.fulfill({json:{currency:"USD",series:[
    {symbol:"XAUUSD",unit:"USD per troy ounce",provider:"Gold API",observation:{
      value:"2500",observedAt:"2026-12-31T12:00:00Z"}}]}}));
  await page.goto("/charts");
  const panel=page.getByRole("complementary",{name:"Paper trading"});
  await expect(page.getByLabel("Market pair")).toHaveValue("XAUUSD");
  const apply=panel.getByRole("button",{name:"Use saved price"});
  await expect(apply).toBeVisible();
  await panel.getByLabel("Entry price").fill("2500");
  await expect(apply).toBeVisible();
  await apply.press("Space");
  await expect(panel.getByLabel("Entry price")).toHaveValue("2500");
  await expect(panel.getByRole("button",{name:"Entry price applied"})).toBeVisible();
  const preset=panel.getByRole("button",{name:"0.1 oz",exact:true});
  await preset.click();
  await expect(preset).toHaveAttribute("aria-pressed","true");
  await expect(panel.getByLabel("Practice quantity")).toHaveValue("0.1");
  const open=panel.getByRole("button",{name:"Open paper trade"});
  await panel.getByLabel("Practice quantity").fill("4");
  await expect(open).toBeDisabled();
  await panel.getByLabel("Practice quantity").fill("1");
  await expect(panel.getByText("$2,502.50",{exact:true})).toBeVisible();
  await open.click();
  const close=panel.getByRole("button",{name:"Close paper trade"});
  await expect(close).toBeDisabled();
  await panel.getByLabel("Exit price").fill("2501");
  await expect(panel.getByText("Loss after fees")).toBeVisible();
  await close.click();
  await expect(panel.getByText(/Closed.*Loss -\$4.00/)).toBeVisible();
  await expect(panel.getByRole("region",{name:"Practice history"})).toContainText("-$4.00");
  await page.setViewportSize({width:320,height:740});
  await page.getByRole("link",{name:"Paper trading",exact:true}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByLabel("Market pair").selectOption("EURUSD");
  await page.getByRole("button",{name:"Show chart"}).click();
  await expect(page).toHaveURL(/charts\?pair=EURUSD$/);
  await expect(panel.getByRole("region",{name:"Practice history"})).toHaveCount(0);
  await expect(panel.getByLabel("Entry price")).toHaveValue("");
});

test("chart controls, market and paper ticket retain the shared feed layout",async ({page})=>{
  await page.route("https://www.tradingview-widget.com/**", route=>route.abort());
  await page.setViewportSize({width:1366,height:900});
  await page.goto("/charts",{waitUntil:"domcontentloaded"});
  const layout=page.locator("main.feed-layout");
  const rail=layout.locator(":scope > .feed-rail");
  const chart=layout.locator(":scope > .feed-stream");
  const trading=layout.locator(":scope > .related-rail");
  await expect(rail.getByLabel("Market pair")).toHaveValue("XAUUSD");
  await expect(rail.getByText("How to read a chart")).toBeVisible();
  await expect(trading.getByRole("heading",{name:"Paper trading"})).toBeVisible();
  const [left,middle,right]=await Promise.all([rail,chart,trading].map(item=>item.boundingBox()));
  expect(left!.x+left!.width).toBeLessThan(middle!.x);
  expect(middle!.x+middle!.width).toBeLessThan(right!.x);
  expect(left!.y).toBe(middle!.y);
  expect(right!.y).toBe(middle!.y);
  for(const width of [1366,1024,390,320]){
    await page.setViewportSize({width,height:820});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});

test("a keyboard guest can reach practice and explain a loss on a rising price",async ({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.clock.setFixedTime(new Date("2027-01-05T14:00:00Z"));
  await page.route("https://**/*",route=>route.abort());
  let offline=false;
  let finishRefresh!:()=>void;
  const pending=new Promise<void>(resolve=>{finishRefresh=resolve;});
  await page.route("**/api/market/collection",async route=>{
    if(offline) { await pending; return route.fulfill({status:503}); }
    return route.fulfill({json:{currency:"USD",series:[
    {symbol:"XAUUSD",unit:"USD per troy ounce",provider:"Example",observation:{
      value:"2500",observedAt:"2027-01-05T12:00:00Z"},lastAttempt:{status:"error",retrievedAt:"2027-01-05T13:00:00Z"}}]}});
  });
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Practice trading",level:1})).toBeVisible();
  const start=page.getByRole("link",{name:"Try paper trading",exact:true});
  for(let i=0;i<30 && !(await start.evaluate(a=>a===document.activeElement));i++) {
    await page.keyboard.press("Tab");
  }
  await expect(start).toBeFocused();
  await page.keyboard.press("Enter");
  const panel=page.locator("#paper-trading");
  await expect(panel).toBeFocused();
  await expect(panel.getByText(/Stale quote/)).toBeVisible();
  await page.keyboard.press("Tab");
  const refresh=panel.getByRole("button",{name:"Refresh",exact:true});
  await expect(refresh).toBeFocused();
  await expect(panel.getByText("Latest retrieval failed")).toBeVisible();
  offline=true;
  await page.keyboard.press("Enter");
  await expect(panel.getByRole("button",{name:/Checking/})).toBeFocused();
  finishRefresh();
  await expect(panel.getByText(/Refresh failed/)).toBeVisible();
  await expect(refresh).toBeFocused();
  await expect(panel.getByText(/Stale quote/)).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(panel.getByRole("button",{name:"Use saved price"})).toBeFocused();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await expect(panel.getByLabel("Practice quantity")).toBeFocused();
  await page.keyboard.type("1");
  await page.keyboard.press("Enter");
  await expect(panel.getByLabel("Exit price")).toBeFocused();
  await page.keyboard.type("2501");
  await page.keyboard.press("Enter");
  await expect(panel.getByText(/Closed.*Loss -\$4.00/)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(panel.getByRole("region",{name:"Practice history"}).locator(":scope > details > summary")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(panel.getByText("Before fees $1.00")).toBeVisible();
  await expect(panel.getByText("Fees $5.00 (entry $2.50, exit $2.50)")).toBeVisible();
  await expect(panel.getByText("After fees -$4.00")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
