import { financeLogin } from "./finance-login";
import { expect, test } from "@playwright/test";

for (const width of [360,1280]) for (const skip of [true,false]) for (const blog of [true,false]) {
  const path = blog ? "/blog?page=2" : "/finance-research-plus/articles?topic=Cuts&page=2";
  test(path+" Back and Forward at "+width+" skip="+skip,async ({page})=>{
    test.skip(!blog && process.env.FINANCE_RESEARCH_PILOT!=="1","Pilot disabled");
    if (!blog) await financeLogin(page);
    await page.setViewportSize({width,height:800});
    await page.goto(path);
    const title = await page.title();
    const heading = blog ? "Research blog" : "Financial Articles";
    const links = page.locator("main article a[id^=read-]");
    const first = links.first();
    await expect(links).toHaveCount(blog ? 3 : 1);
    if (skip) {
      await page.keyboard.press("Tab");
      await expect(page.getByText("Skip to content",{exact:true})).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.locator("main")).toBeFocused();
      await expect(page).toHaveURL(path);
    }
    const detail = await first.getAttribute("href");
    const headline = (await first.innerText()).trim();
    await expect(page.locator("main article").first().locator("a")).toHaveCount(blog ? 1 : 2);
    await first.press("Enter");
    await expect(page).toHaveURL(detail!);
    await expect(page.locator("h1")).toHaveText(headline);
    await expect.poll(()=>page.title()).toContain(headline);
    await page.goBack();
    await expect(page).toHaveURL(path);
    await expect(page).toHaveTitle(title);
    await expect(page.locator("h1")).toHaveText(heading);
    await expect(links).toHaveCount(blog ? 3 : 1);
    await expect(first).toBeFocused();
    await page.goForward();
    await expect(page.locator("h1")).toHaveText(headline);
    await page.getByRole("link",{name:blog ? /Research blog/ : /Back to results/}).first().click();
    await expect(page).toHaveURL(path);
    await expect(first).toBeFocused();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}

test("draft text and choice follow only their demo plan and stage",async ({page,context})=>{
  const path = "/workspace?status=pending";
  await page.goto(path);
  const message = page.locator("#plan-message");
  await page.getByText("Skip to review",{exact:true}).press("Enter");
  await expect(page.locator("#plan-detail")).toBeFocused();
  await message.fill("A draft example");
  await page.getByLabel("Reject",{exact:true}).check();
  await page.locator("#plan-filters a[href*='status=draft']").click();
  await expect(message).toHaveValue("");
  await message.fill("Other plan");
  await page.goBack();
  await expect(message).toHaveValue("A draft example");
  await expect(page.getByLabel("Reject",{exact:true})).toBeChecked();
  await page.locator("a[href='#plan-history']").click();
  await page.locator("#plan-filters a[href*='status=draft']").click();
  await expect(message).toHaveValue("Other plan");
  await page.goBack();
  await expect(message).toHaveValue("A draft example");
  await page.locator("#plan-detail h2 a").first().click();
  await expect(page).toHaveURL(/evidence\/usgold/);
  await page.goBack();
  await expect(message).toHaveValue("A draft example");
  const other = await context.newPage();
  await other.goto(path);
  await expect(other.locator("#plan-message")).toHaveValue("");
  await page.getByRole("button",{name:"Discard draft"}).click();
  await expect(message).toBeFocused();
  await expect(message).toHaveValue("");
  await expect(page.getByLabel("Approve",{exact:true})).not.toBeChecked();
});

test("headline return waits for data and handles a missing result",async ({page})=>{
  const stories = Array.from({length:11},(_,i)=>({id:String(i).padStart(24,"0"),source:"Example",title:"Story "+i,date:1800000000000,url:"https://example.org/"+i}));
  await page.route("**/api/news",route=>route.fulfill({json:{stories,total:1,available:1}}));
  await page.goto("/news?page=2");
  const story = page.getByRole("link",{name:"Story 9"});
  await story.click();
  await expect(page).toHaveTitle(/Story 9/);
  await page.getByText(/Back to headlines/).click();
  await expect(story).toBeFocused();
  await story.click();
  await expect(page.getByText(/Back to headlines/)).toBeVisible();
  stories.splice(9,1);
  await page.reload();
  await page.getByText(/Back to headlines/).click();
  await expect(page.locator("#reading-results")).toBeFocused();
  await expect(page.locator("#reading-results")).toContainText("no longer");
});

test("reset clears drafts on other plans and successful decisions leave no note",async ({page})=>{
  await page.goto("/workspace?status=draft");
  const note = page.locator("#plan-message");
  await note.fill("Discard on reset");
  await page.locator("#plan-filters a[href*='status=pending']").click();
  await expect(note).toHaveValue("");
  await note.fill("Completed review");
  await expect(page.getByRole("button",{name:"Record decision"})).toBeDisabled();
  await page.getByLabel("Approve",{exact:true}).check();
  await page.getByRole("button",{name:"Record decision"}).click();
  await expect(page.getByText("Completed review",{exact:false})).toBeVisible();
  await page.getByRole("button",{name:"Reset demo"}).click();
  await expect(note).toHaveValue("");
  await page.locator("#plan-filters a[href*='status=draft']").click();
  await expect(page.getByLabel("Analyst note")).toHaveValue("");
});

test("task shortcuts bypass filters and retain the current URL",async ({page})=>{
  await page.goto("/market/collection?q=BTC");
  await page.getByText("Skip to pair search",{exact:true}).press("Enter");
  await expect(page.getByRole("searchbox",{name:"Search pairs"})).toBeFocused();
  await expect(page).toHaveURL("/market/collection?q=BTC");
  if (process.env.FINANCE_RESEARCH_PILOT==="1") {
    await financeLogin(page);
    await page.goto("/finance-research-plus/articles?topic=Cuts");
    await page.getByText("Skip to results",{exact:true}).press("Enter");
    await page.keyboard.press("Tab");
    await expect(page.locator("main article a[id^=read-]").first()).toBeFocused();
  }
});
