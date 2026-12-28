import { financeLogin } from "./finance-login";
import {test,expect} from "@playwright/test";
import {asOf,bp,difference,type Observation} from "../app/finance-research-plus/model";

const root = "/finance-research-plus";

test("basis points preserve signs, both range endpoints and missing values",()=>{
  expect([difference(525,500),difference(550,525),difference(500,525),difference(500,500),difference(null,500)]
    .map(bp)).toEqual(["+25 bp","+25 bp","-25 bp","0 bp","Unknown"]);
});

test("as-of selection respects receipt and revision order",()=>{
  const row:Observation = {series:"uk",id:"v1",low:425,high:425,period:"2025-04-10",
    published:"2025-04-10T12:00:00Z",received:"2025-04-10T12:05:00Z",revision:1};
  const revised = {...row,id:"v2",low:400,high:400,revision:2,
    published:"2025-04-15T12:00:00Z",received:"2025-04-15T12:05:00Z"};
  expect(asOf([row,revised],"2025-04-15T12:02:00Z")).toEqual([row]);
  expect(asOf([revised,row],"2025-04-16T00:00:00Z")).toEqual([revised]);
});

test("research visibility, history, article separation and deep links",async ({page})=>{
  const enabled = process.env.FINANCE_RESEARCH_PILOT==="1";
  await page.goto("/");
  const nav = page.getByRole("link",{name:"Finance Research+",exact:true});
  if (!enabled) {
    await expect(nav).toHaveCount(0);
    for (const path of [root,root+"/articles",root+"/global-markets",root+"/articles/fomc-20240918"]) {
      expect((await page.request.get(path)).status()).toBe(404);
    }
    return;
  }
  await nav.click();
  await expect(page.getByRole("heading",{name:"Macroeconomics Research"})).toBeVisible();
  const cards = page.locator("main .trade-scallops");
  await expect(cards).toHaveCount(4);
  for (const card of await cards.all()) {
    await expect(card).toHaveCSS("background-image",/radial-gradient.*radial-gradient/);
  }
  await page.emulateMedia({forcedColors:"active"});
  await expect(cards.first()).toHaveCSS("background-image","none");
  await page.emulateMedia({forcedColors:"none"});
  await expect(page.getByText("Revised · v2")).toBeVisible();
  const history = page.getByRole("region", {name:"Simulated observation history"});
  await expect(history.getByRole("table")).toHaveCount(3);
  await expect(history.getByRole("table",{name:"US model bank"}).locator("tbody tr").first().locator("[data-direction]")).toHaveCount(1);
  const viewport = page.viewportSize()!;
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:800});
    expect(await history.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  await page.setViewportSize(viewport);
  await page.getByText("Filters and date",{exact:false}).click();
  await page.getByLabel("As of").fill("2025-04-12");
  await expect(page.getByText("Revised · v2")).toHaveCount(0);
  await page.getByLabel("Country").selectOption("Canada");
  await expect(history.getByRole("table")).toHaveCount(1);
  await expect(page.locator("tbody tr")).toHaveCount(4);
  await expect(page.locator("tbody")).toContainText("Unknown");
  await page.getByRole("button",{name:"Reset"}).click();
  await page.getByRole("link",{name:"Financial Articles",exact:true}).click();
  const publications = page.getByRole("article");
  await expect(publications.first()).toBeVisible();
  for (const publication of await publications.all()) {
    await expect(publication).toHaveCSS("background-image",/radial-gradient.*radial-gradient/);
    await expect(publication).toHaveCSS("background-color","rgb(247, 252, 248)");
  }
  await page.emulateMedia({forcedColors:"active"});
  await expect(publications.first()).toHaveCSS("background-image","none");
  await page.emulateMedia({forcedColors:"none"});
  await page.getByRole("searchbox").fill("January");
  await page.getByRole("button",{name:"Search",exact:true}).click();
  await expect(page.locator("article")).toHaveCount(1);
  const save = page.locator("article").getByRole("button",{name:"Save",exact:true});
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed","true");
  await page.reload();
  await expect(save).toHaveAttribute("aria-pressed","true");
  await page.getByText(/January decision/).click();
  await expect(page.getByText("Read the original statement",{exact:false})).toHaveAttribute("href",/monetary20250129a.htm$/);
  expect((await page.request.get(root+"/articles/unknown")).status()).toBe(404);
  for (const path of ["/news","/blog"]) {
    await page.goto(path);
    await expect(page.locator('main a[href^="/finance-research-plus/articles/"]')).toHaveCount(0);
  }
});

test("global markets compares GDP, finds exchanges and calculates example DXY",async ({page})=>{
  test.skip(process.env.FINANCE_RESEARCH_PILOT!=="1","Local pilot only");
  await page.goto(root);
  await page.getByRole("link",{name:"Global Markets",exact:true}).click();
  await expect(page.locator("main details")).toHaveCount(8);
  await page.getByRole("button",{name:"Next",exact:true}).click();
  await expect(page.getByText("Page 2 of 5")).toBeVisible();
  await page.getByRole("searchbox").fill("PHL");
  await expect(page.locator("summary")).toHaveCount(1);
  await expect(page.locator("summary")).toContainText("Philippines");
  await page.getByRole("combobox",{name:"Year",exact:true}).selectOption("2023");
  await page.locator("summary").press("Enter");
  await expect(page.locator("details dd")).toHaveCount(3);
  await page.getByRole("link",{name:"Stock exchanges",exact:true}).click();
  await page.getByRole("searchbox",{name:"Find an exchange"}).fill("Taipei");
  await expect(page.getByRole("link",{name:/Taiwan Stock Exchange/})).toHaveAttribute("href",/twse.com.tw/);
  await page.getByRole("link",{name:"USD index",exact:true}).press("Enter");
  const result=page.getByLabel("Calculated index");
  await expect(result).toHaveText("103.029 points");
  await page.getByLabel(/EUR\/USD/).fill("");
  await expect(result).toHaveText("Enter six positive rates");
  await page.getByRole("button",{name:"Reset example rates"}).click();
  await expect(result).toHaveText("103.029 points");
});

test("stock data precedes the directory and survives a failed refresh",async ({page})=>{
  test.skip(process.env.FINANCE_RESEARCH_PILOT!=="1","Local pilot only");
  await page.route("**/api/market/indexes",route=>route.fulfill({json:{
    DJIA:{level:41000,date:"2025-02-12"},NASDAQ100:null,SP500:{level:5300,date:"2025-02-11"}
  }}));
  let first = true;
  await page.route("**/api/market/prices",route=>{
    if (!first) return route.fulfill({status:503,json:{}});
    first=false;
    return route.fulfill({json:{
      nasdaq:{level:12000.25,date:"2025-02-12"},
      quotes:[{symbol:"AAPL",price:"110.12",unit:"USD per share",kind:"delayed quote",
        observedAt:"2025-02-12T12:00:00.000Z",source:"EODHD"}],
    }});
  });
  await page.goto(root+"/global-markets?view=exchanges");
  const headings = page.locator("main .feed-stream h2");
  await expect(headings.first()).toHaveText("US stock indices");
  await expect(page.getByText("41,000.00 pts")).toBeVisible();
  await expect(page.getByText("5,300.00 pts")).toBeVisible();
  await expect(page.getByRole("link",{name:/NASDAQ-100/})).toHaveAttribute("href","https://fred.stlouisfed.org/series/NASDAQ100");
  await expect(headings.last()).toHaveText("Stock exchange directory");
  await expect(page.getByText("12,000.25 pts")).toBeVisible();
  await expect(page.getByText("$110.12")).toBeVisible();
  await page.getByRole("button",{name:"Refresh"}).click();
  await expect(page.getByText(/Showing the last snapshot/)).toBeVisible();
  await expect(page.getByText("$110.12")).toBeVisible();
  await expect(page.getByRole("searchbox",{name:"Find an exchange"})).toBeVisible();
});

test("institutional library keeps topic filters across pages and links original publications",async ({page})=>{
  test.skip(process.env.FINANCE_RESEARCH_PILOT!=="1","Local pilot only");
  await page.goto(root+"/articles?topic=Cuts");
  await page.getByRole("link",{name:"Next",exact:true}).click();
  await expect(page).toHaveURL(/topic=Cuts&page=2/);
  await expect(page.locator("article")).toHaveCount(1);
  await page.getByRole("combobox",{name:"Topic",exact:true}).selectOption("");
  await page.getByRole("combobox",{name:"Institution",exact:true}).selectOption("World Bank");
  await page.getByRole("button",{name:"Search",exact:true}).click();
  await expect(page.locator("article")).toHaveCount(2);
  await page.getByText(/Energy costs weigh/).click();
  await expect(page.getByText(/Read the original publication/)).toHaveAttribute("href",/^https:\/\/www\.worldbank\.org\//);
});

test("article badges match the publisher credits at phone width",async ({page})=>{
  test.skip(process.env.FINANCE_RESEARCH_PILOT!=="1","Local pilot only");
  await page.setViewportSize({width:320,height:780});
  await page.goto(root+"/articles?institution=World+Bank");
  const names = await page.getByRole("combobox",{name:"Institution",exact:true}).locator("option").allTextContents();
  const first = page.getByRole("article").first();
  await expect(first.getByText("WB",{exact:true})).toHaveAttribute("aria-hidden","true");
  await first.locator("h2 a").click();
  await expect(page).toHaveURL(/\/articles\/[^/?]+(?:\?.*)?$/);
  await expect(page.locator("article").getByText("WB",{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.goto("/terms#institutional-credits");
  const credits = page.locator("#institutional-credits a");
  expect(await credits.allTextContents()).toEqual(names.slice(1));
  await expect(credits.filter({hasText:"Federal Reserve"})).toHaveAttribute("href","https://www.federalreserve.gov/disclaimer.htm");
});

test.beforeEach(async ({page}) => { if (process.env.FINANCE_RESEARCH_PILOT === "1") await financeLogin(page); });
