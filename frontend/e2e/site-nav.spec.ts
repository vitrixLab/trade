import {test,expect} from "@playwright/test";

for(const width of [320,1280]){
  test("workspace navigation preserves keyboard focus across hover at "+width+"px",async ({page})=>{
    await page.setViewportSize({width,height:800});
    await page.route("**/www.tradingview-widget.com/**",route=>route.fulfill({body:"test"}));
    await page.goto("/charts");
    const nav=page.getByRole("navigation",{name:"Workspace",exact:true});
    await expect(nav).toHaveCount(1);
    await expect(nav.getByRole("link",{name:"Sign in"})).toBeVisible();
    await expect(nav.getByRole("link",{name:"Review demo"})).toBeVisible();
    await expect(nav.locator('a[href="/dashboard"],a[href="/approvals"],a[href="/account"],a[href="/finance-research-plus"]')).toHaveCount(0);
    const research=nav.getByRole("button",{name:"AI research"});
    const media=nav.getByRole("button",{name:"News Media"});
    await research.press("Enter");
    await page.keyboard.press("Tab");
    const first=nav.getByRole("link",{name:"Research overview"});
    await expect(first).toBeFocused();
    await expect(nav.getByRole("link",{name:"Pair charts"})).toHaveAttribute("aria-current","page");
    await media.hover();
    await expect(first).toBeFocused();
    await expect(media).toHaveAttribute("aria-expanded","false");
    await page.keyboard.press("Escape");
    await expect(research).toBeFocused();
    await expect(research).toHaveAttribute("aria-expanded","false");
    expect(await nav.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  });
}

test("keyboard entry cancels a pending hover dismissal",async ({page})=>{
  await page.clock.install();
  await page.goto("/");
  const nav=page.getByRole("navigation",{name:"Workspace",exact:true});
  const trigger=nav.getByRole("button",{name:"AI research"});
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+1000));
  await nav.getByRole("link",{name:"Review demo"}).focus();
  await trigger.hover();
  await expect(trigger).toHaveAttribute("aria-expanded","true");
  await page.mouse.move(1,1);
  await page.keyboard.press("Tab");
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Tab");
  await page.clock.fastForward(500);
  await expect(nav.getByRole("link",{name:"Research overview"})).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("one mobile footer wraps and keeps policy links in tab order",async ({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  const footer=page.getByRole("contentinfo");
  await expect(footer).toHaveCount(1);
  await expect(footer).toContainText(/© \d{4} Trade Analysis/);
  const links=footer.getByRole("link");
  await expect(links).toHaveText(["Terms of use","Privacy policy","Accessibility"]);
  expect(await footer.evaluate(el=>el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().right<=innerWidth)).toBe(true);
  await links.first().focus();
  for(const index of [1,2]){
    await page.keyboard.press("Tab");
    await expect(links.nth(index)).toBeFocused();
  }
});
