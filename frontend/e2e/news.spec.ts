import { expect, test } from "@playwright/test";
import { headlines, outlets } from "../lib/headlines";

test("headlines accept attributed HTTPS links and reject lookalike domains", () => {
  const xml = `<rss><channel><item><title>Rates &amp; markets</title>
    <link>https://www.bbc.com/news/example</link><pubDate>Thu, 17 Dec 2026 01:00:00 GMT</pubDate>
    <media:thumbnail url="https://ichef.bbci.co.uk/example.jpg"/></item></channel></rss>`;
  expect(headlines(xml,outlets[0])[0]).toMatchObject({title:"Rates & markets"});
  expect(headlines(xml.replace("www.bbc.com","fakebbc.com"),outlets[0])).toEqual([]);
  expect(headlines(xml.replace("https:", "javascript:"),outlets[0])).toEqual([]);
  expect(headlines("<!DOCTYPE rss>"+xml,outlets[0])).toEqual([]);
});

test("reading cards preserve browser reactions and handle offline sources", async ({page}) => {
  await page.setViewportSize({width:320,height:760});
  let offline = true;
  await page.route("**/api/news",route=>offline ? route.abort() : route.fulfill({json:{
    total:9,available:1,stories:[{id:"1234567890abcdef12345678",source:"BBC Business",title:"Example market update",date:1800000000000,
      url:"https://www.bbc.com/news/example"}]}}));
  await page.goto("/news");
  await expect(page.getByRole("button",{name:"Retry"})).toBeVisible();
  offline = false;
  await page.getByRole("button",{name:"Retry"}).press("Enter");
  await expect(page.locator('article img[src*="/source-trail/"][src$="/preview.jpg"]')).toBeVisible();
  const actions = page.getByRole("group",{name:"Example market update"});
  await actions.getByRole("button",{name:"Save"}).press("Space");
  await expect(page.getByText("Saved on this browser.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button",{name:"Save"})).toHaveAttribute("aria-pressed","true");
  await expect(page.getByRole("link",{name:"Example market update"})).toHaveAttribute("href","/news/1234567890abcdef12345678");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole("link",{name:"Research blog"}).click();
  await expect(page.getByRole("heading",{name:/two gold prices/})).toBeVisible();
});

test("news and blog links retain pages and open standalone articles", async ({page}) => {
  const stories = Array.from({length:10},(_,i)=>({id:String(i).padStart(24,"0"),source:"Example",title:"Story "+i,date:1800000000000,
    url:"https://example.org/"+i}));
  await page.route("**/api/news",route=>route.fulfill({json:{stories,total:1,available:1}}));
  await page.setViewportSize({width:320,height:720});
  await page.goto("/news");
  await expect(page.locator("article")).toHaveCount(9);
  await page.getByRole("link",{name:"Next",exact:true}).click();
  await expect(page).toHaveURL("/news?page=2");
  await expect(page.getByRole('navigation',{name:'Pagination'}).locator('[aria-current="page"]')).toContainText("Page 2 of 2");
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.locator("article")).toContainText("Story 9");
  await page.getByRole("link",{name:"Previous"}).click();
  await expect(page.locator("article")).toHaveCount(9);
  await page.goto("/blog?page=2");
  await page.getByRole("link",{name:"Reading the gap between bid and ask",exact:true}).click();
  await expect(page).toHaveURL("/blog/reading-a-spread");
  await expect(page.locator("h1")).toContainText("Reading the gap");
  await expect(page.getByRole("link",{name:/Research blog/}).first()).toHaveAttribute("href","/blog?page=2");
  await page.goto("/blog/write");
  await expect(page.getByRole("link",{name:/Sign in to check/})).toBeVisible();
  await expect(page.locator("textarea")).toHaveCount(0);
});

test("member editor retains rejected text and confirms a queued submission", async ({page}) => {
  await page.goto("/account");
  const form = page.getByRole("form", {name:"Local test account"});
  await form.getByLabel("Username").fill("admin");
  await form.getByLabel("Password").fill("admin");
  await form.getByRole("button", {name:"Sign in to test workspace"}).click();
  await expect(page.getByRole("heading",{name:"Welcome, Test Admin"})).toBeVisible();
  await page.goto("/blog/write");
  await expect(page.getByText(/needs an active publishing membership/)).toBeVisible();

  const expires = Math.floor(Date.now()/1000)+3600;
  let key = "11".repeat(32);
  await page.route("**/api/v1/auth/blog/recovery", route=>route.fulfill({
    json:{key,expires}
  }));
  let expired = true;
  await page.route("**/api/v1/auth/blog/submissions",route=>{
    if (route.request().method()==="GET") return route.fulfill({json:[]});
    expect(route.request().postDataJSON()).toEqual({title:"Field notes",body:"My notes on matching market observations."});
    return route.fulfill({status:expired ? 403 : 201,json:{}});
  });
  await page.reload();
  await page.getByLabel("Title").fill("Field notes");
  const body = page.getByRole("textbox",{name:"Article",exact:true});
  await expect(body).toHaveAccessibleDescription(/20 to 12,000 characters/);
  await body.fill(" ".repeat(25));
  await page.getByRole("button",{name:"Submit for review"}).click();
  await expect(body).toBeFocused();
  await expect(page.getByRole("status")).toContainText("at least 20 characters");
  await body.fill("My notes on matching market observations.");
  await expect(page.getByText(/Saved in this tab until/)).toBeVisible();
  key = "22".repeat(32);
  await page.reload();
  await expect(body).toHaveValue("");
  key = "11".repeat(32);
  await page.reload();
  await expect(page.getByText("Draft restored in this tab.")).toBeVisible({timeout:15000});
  await expect(body).toHaveValue("My notes on matching market observations.");
  const submit = page.getByRole("button",{name:"Submit for review"});
  await submit.click();
  await expect(page.getByText(/Your text is still here/)).toBeVisible();
  await expect(body).toHaveValue("My notes on matching market observations.");
  expired = false;
  await submit.click();
  await expect(page.getByText(/Field notes.*pending/)).toBeVisible();
  await expect(body).toHaveValue("");
  await page.reload();
  await expect(body).toHaveValue("");
  await body.fill("An unsent draft to discard.");
  await expect(page.getByText(/Saved in this tab until/)).toBeVisible();
  await page.getByRole("button",{name:"Discard draft"}).click();
  await page.reload();
  await expect(body).toHaveValue("");
});
