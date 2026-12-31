import { test, expect } from "@playwright/test";

test("hover switches menus and reaches market pages",async ({page})=>{
  await page.goto("/research");
  const media = page.getByRole("button",{name:"News Media"});
  const research = page.getByRole("button",{name:"AI research"});
  await media.hover();
  await expect(page.locator("#media-panel")).toBeVisible();
  await research.hover();
  await expect(page.locator("#media-panel")).toBeHidden();
  const panel = page.locator("#research-panel");
  await expect(panel.getByRole("link",{name:"Market feed"})).toHaveAttribute("href","/market/collection");
  await panel.getByRole("link",{name:"Pair charts"}).hover();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await research.hover();
  await panel.getByRole("link",{name:"Pair charts"}).click();
  await expect(page).toHaveURL("/charts");
});

test.describe("touch menu",()=>{
  test.use({hasTouch:true,viewport:{width:320,height:740}});
  test("tap toggles and opens collection", async ({page})=>{
    await page.goto("/research");
    const trigger = page.getByRole("button",{name:"AI research"});
    await trigger.tap();
    await expect(trigger).toHaveAttribute("aria-expanded","true");
    await trigger.tap();
    await expect(trigger).toHaveAttribute("aria-expanded","false");
    await trigger.tap();
    await page.locator("#research-panel").getByRole("link",{name:"Market feed"}).tap();
    await expect(page).toHaveURL("/market/collection");
  });
});
