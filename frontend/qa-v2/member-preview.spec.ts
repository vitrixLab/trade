import { expect, test } from "@playwright/test";

test("local member preview restores account links and both limit tickets", async ({ page, baseURL }) => {
  test.skip(process.env.TRADE_LOCAL_MEMBER_PREVIEW !== "1" || baseURL !== "http://127.0.0.1:3000",
    "Isolated local member fixture only");
  await page.route("**/api/market/**", route => route.fulfill({json:{bars:[],quotes:[]}}));
  await page.goto("/login");
  const form = page.getByRole("form", { name: "Local test account" });
  await form.getByLabel("Username").fill("admin");
  await form.getByLabel("Password").fill("admin");
  await form.getByRole("button", { name: "Sign in to test workspace" }).click();
  await expect(page).toHaveURL("/account");
  const links = page.getByRole("navigation", { name: "Quick links" });
  for (const label of ["Finance Research+", "Portfolio", "Transaction plans", "Pending reviews"]) {
    await expect(links.getByRole("link", { name: label, exact: true })).toBeVisible();
  }
  await links.getByRole("link", { name: "Pending reviews" }).click();
  await expect(page.getByRole("heading", {name:"Review queue"})).toBeVisible();
  await page.setViewportSize({ width:320, height:800 });
  await page.goto("/evidence?pair=ETHUSD");
  await expect(page).toHaveURL("/charts?pair=ETHUSD");
  const panel = page.getByRole("complementary", { name: "Paper trading" });
  for (const mode of ["Bid", "Ask"]) {
    await panel.getByRole("button", {name:mode, exact:true}).click();
    await expect(panel.getByLabel(mode + " limit")).toBeEditable();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
