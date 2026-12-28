import { financeLogin } from "./finance-login";
import {test,expect} from "@playwright/test";

const path="/finance-research-plus/global-markets";
test.skip(process.env.FINANCE_RESEARCH_PILOT!=="1","Local pilot only");
test.use({viewport:{width:320,height:780}});

test("GDP chart history, comparison, focus and exact amounts",async ({page})=>{
  await page.goto(path+"?page=2&year=2024");
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  await button("Columns").click();
  await expect(page.locator("figure tbody tr")).toHaveCount(8);
  await expect(page).toHaveURL(/page=2&year=2024&chart=columns/);
  await button("Treemap").click();
  await expect(page.locator("figure rect")).toHaveCount(8);
  await page.goBack();
  await expect(button("Columns")).toHaveAttribute("aria-pressed","true");
  await page.getByRole("searchbox").fill("PHL");
  await page.getByRole("button",{name:/Compare economies/}).click();
  await button("Philippines").click();
  await page.getByRole("searchbox").fill("USA");
  await button("United States").click();
  await button("Trends").click();
  await expect(page.locator("figure polyline")).toHaveCount(2);
  await expect(page.locator("figure tbody td")).toHaveCount(6);
  await button("Expand GDP").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button("Expand GDP")).toBeFocused();
  await button("Table").click();
  await expect(page.locator("figure tbody tr")).toHaveCount(2);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test("equity charts keep unpublished values out of plots",async ({page})=>{
  await page.goto(path+"?view=exchanges&all=1");
  for(const name of ["Columns","Bubbles","Treemap"]) {
    await page.getByRole("button",{name,exact:true}).click();
    await expect(page.locator("figure tbody tr")).toHaveCount(27);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    if(name==="Bubbles"){
      const n=await page.locator("figure tbody tr").filter({hasNotText:"N/A"}).count();
      await expect(page.locator("figure circle")).toHaveCount(n);
    }
  }
});

test("dollar contributions reconcile without exposing rate inputs",async ({page})=>{
  await page.goto(path+"?view=dxy");
  await expect(page.locator("figure circle")).toHaveCount(6);
  const rate=page.getByLabel(/EUR\/USD/).first();
  await rate.fill("1.12345");
  await page.getByRole("button",{name:"Sensitivity"}).click();
  await expect(page.locator("figure rect")).toHaveCount(6);
  await page.getByRole("button",{name:"Waterfall"}).click();
  const sum=(await page.locator("figure tbody td:last-child").allTextContents()).reduce((a,v)=>a+Number(v),0);
  expect(sum).toBeCloseTo(parseFloat(await page.getByLabel("Calculated index").innerText())-103.029,2);
  expect(page.url()).not.toContain("1.12345");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await rate.fill("");
  await expect(page.locator("main figure")).toHaveCount(0);
});

test("market activity follows pending requests and respects reduced motion",async ({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  let prices!:()=>void, indexes!:()=>void;
  const waitPrices=new Promise<void>(resolve=>{prices=resolve;});
  const waitIndexes=new Promise<void>(resolve=>{indexes=resolve;});
  await page.route("**/api/market/prices",async route=>{
    await waitPrices;
    await route.fulfill({json:{quotes:[]}});
  });
  await page.route("**/api/market/indexes",async route=>{
    await waitIndexes;
    await route.fulfill({status:503,json:{}});
  });
  await page.goto(path+"?view=exchanges");
  const activity=page.getByText("Fetching market data");
  await expect(activity).toBeVisible();
  await expect(activity.locator("i").first()).toHaveCSS("animation-name","none");
  prices();
  await expect(page.getByText("Fetching index closes")).toBeVisible();
  await expect(page.getByText("Fetching prices")).toHaveCount(0);
  indexes();
  await expect(page.getByText(/Index update failed/)).toBeVisible();
  await expect(page.getByText(/^Fetching/)).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Refresh"})).toBeEnabled();
});

test.beforeEach(async ({page}) => { if (process.env.FINANCE_RESEARCH_PILOT === "1") await financeLogin(page); });
