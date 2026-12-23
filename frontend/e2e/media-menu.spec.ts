import { test, expect } from "@playwright/test";

for (const width of [320,1280]) {
  test("News Media navigation at "+width+"px", async ({page})=>{
    await page.setViewportSize({width,height:740});
    await page.route("**/api/news",route=>route.fulfill({json:{stories:[{id:"1234567890abcdef12345678",
      title:"Featured headline",url:"https://www.bbc.com/business",source:"BBC Business",
      date:1800000000000,photoPath:"/api/news-photo/0/1234567890abcdef12345678"
    }]}}));
    await page.route("**/api/news-photo/**",route=>route.abort());
    await page.goto("/");
    const trigger = page.getByRole("button",{name:"News Media"});
    await trigger.press("Enter");
    const panel = page.locator("#media-panel");
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("link",{name:/Featured headline/})).toHaveAttribute("href","/news/1234567890abcdef12345678");
    const photo = panel.locator("img").first();
    await expect(photo).toHaveAttribute("src",/^\/api\/images\/source-trail\//);
    await expect.poll(()=>photo.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await expect(panel.locator("img")).toHaveCount(3);
    await expect(panel.getByRole("link",{name:"News",exact:true})).toHaveAttribute("href","/news");
    await expect(panel.getByRole("link",{name:"Blog",exact:true})).toHaveAttribute("href","/blog");
    expect(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().right<=innerWidth)).toBe(true);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await expect(panel).toBeHidden();
    await trigger.click();
    await panel.getByRole("link",{name:/two gold prices/}).click();
    await expect(page).toHaveURL("/blog/reading-gold");
  });
}
