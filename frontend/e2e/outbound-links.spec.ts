import { financeLogin } from "./finance-login";
import {test,expect} from "@playwright/test";

test("external source opens a separate tab without replacing the current page",async ({page,context})=>{
  await context.route("https://unsplash.com/**",route=>route.fulfill({contentType:"text/html",body:"Photo credit"}));
  await page.goto("/terms");
  await expect(page.locator("#credits").getByRole("link",{name:"CryptoLogos"})).toBeVisible();
  await expect(page.getByRole("article").getByText(/BBC Business/)).toBeVisible();
  const original=page.url();
  await expect(page.getByRole("link",{name:"Unsplash",exact:true})).toHaveAccessibleDescription("Opens in a new tab");
  const popup=page.waitForEvent("popup");
  await page.getByRole("link",{name:"Unsplash",exact:true}).click();
  const tab=await popup;
  await tab.waitForLoadState();
  expect(new URL(tab.url()).hostname).toBe("unsplash.com");
  expect(await tab.evaluate(()=>window.opener===null)).toBe(true);
  await expect(page).toHaveURL(original);
  await tab.close();
  await page.getByRole("contentinfo").getByRole("link",{name:"Privacy policy",exact:true}).click();
  await expect(page).toHaveURL("/privacy");
});

test("external links are isolated and internal navigation stays in the same tab",async ({page})=>{
  if (process.env.FINANCE_RESEARCH_PILOT === "1") await financeLogin(page);
  const root="/finance-research-plus";
  const paths=["/","/research","/terms","/privacy","/blog","/blog/reading-gold",
    "/market/collection","/evidence/usgold","/evidence/xauusd"];
  if (process.env.FINANCE_RESEARCH_PILOT==="1") paths.push(root+"/articles",root+"/articles/fomc-20240918",
    root+"/global-markets",root+"/global-markets?view=exchanges",root+"/global-markets?view=dxy");
  await page.route("https://www.tradingview-widget.com/**",r=>r.abort());
  for (const path of paths) {
    await page.goto(path,{waitUntil:"domcontentloaded"});
    await expect(page.locator("main h1").first()).toBeVisible();
    const violations=await page.locator("a[href]").evaluateAll(links=>links.filter(el=>{
      const a=el as HTMLAnchorElement;
      if (a.hasAttribute("download") || !["http:","https:"].includes(a.protocol)) return false;
      if (a.origin===location.origin) return a.target==="_blank";
      return a.target!=="_blank" || !a.relList.contains("noopener") || !a.relList.contains("noreferrer");
    }).map(el=>el.getAttribute("href")));
    expect(violations,path).toEqual([]);
  }
});
