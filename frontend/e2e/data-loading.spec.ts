import { expect, test } from "@playwright/test";

const id = "1234567890abcdef12345678";
const story = {id, title:"Gold markets", source:"BBC Business", date:1800000000000,
  url:"https://www.bbc.com/business"};

for (const path of ["/news","/news/"+id]) {
  test("only incoming news reserves media space at "+path, async ({page})=>{
    await page.setViewportSize({width:390,height:900});
    let release!:()=>void;
    const gate = new Promise<void>(resolve=>{release=resolve;});
    await page.route("**/api/news",async route=>{
      await gate;
      await route.fulfill({json:{stories:[story],available:1,total:1}});
    });
    await page.goto(path);
    const stream = page.locator("main .feed-stream");
    const frame = stream.locator(".skeleton.aspect-video").first();
    try {
      await expect(frame).toBeVisible();
      await expect(page.locator(".masthead")).toBeVisible();
      await expect(page.locator("main .feed-rail .skeleton")).toHaveCount(0);
      if (path==="/news") await expect(page.getByRole("heading",{name:"Finance news"})).toBeVisible();
      const before = await frame.boundingBox();
      release();
      await expect(stream.getByRole("heading",{name:story.title})).toBeVisible();
      const image = await stream.locator("article .aspect-video").first().boundingBox();
      expect(Math.abs(image!.height-before!.height)).toBeLessThan(2);
      await expect(stream.locator(".skeleton")).toHaveCount(0);
    } finally { release(); }
  });
}

test("login waits for enabled methods without inventing fields",async ({page})=>{
  let release!:()=>void;
  const gate = new Promise<void>(resolve=>{release=resolve;});
  await page.route("**/api/v1/auth/methods",async route=>{
    await gate;
    await route.fulfill({json:{beta:true}});
  });
  try {
    await page.goto("/login");
    await expect(page.getByText("Checking your session…")).toBeVisible();
    await expect(page.locator("main input")).toHaveCount(0);
    await expect(page.getByRole("heading",{name:"Sign in to Trade Analysis"})).toBeVisible();
  } finally {release();}
  await expect(page.getByLabel("Invite code")).toBeVisible();
  await expect(page.locator("main .skeleton")).toHaveCount(0);
});

test("a failed price refresh retains the last observation and reports its age", async ({page})=>{
  let reads=0;
  await page.route("**/api/market/collection", route=>reads++ ? route.fulfill({status:503}) :
    route.fulfill({json:{currency:"USD",series:[{
      symbol:"BTCUSD",unit:"USD per BTC",provider:"Example",kind:"last trade",
      observation:{value:"123.45",observedAt:"2026-01-01T00:00:00Z"},
      lastAttempt:{status:"saved",retrievedAt:"2026-01-01T00:00:01Z"}
    }]}}));
  await page.goto("/market/collection");
  const feed=page.getByRole("region",{name:"Market updates"});
  await expect(feed.locator("#BTCUSD")).toContainText("$123.45");
  await feed.getByRole("button",{name:"Refresh",exact:true}).click();
  await expect(feed.getByRole("status")).toContainText("Showing the previous snapshot");
  await expect(feed.locator("#BTCUSD")).toContainText("2026-01-01");
  await expect(feed.locator(".feed-placeholder")).toHaveCount(0);
});

test("static pages never render a placeholder shell",async ({page})=>{
  for(const path of ["/privacy","/terms","/accessibility","/api-tester","/market/source","/blog","/workspace"]){
    const response=await page.goto(path,{waitUntil:"domcontentloaded"});
    expect(response?.status(),path).toBe(200);
    expect(await response!.text(),path).not.toContain('class="skeleton ');
    await expect(page.locator("main .skeleton")).toHaveCount(0);
  }
});
