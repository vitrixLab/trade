import { installGoogleFixture } from "./finance-login";
import { expect, test } from "@playwright/test";
import { reviewEntry, returnPath } from "../lib/access";
import { marketQuery } from "../lib/market-return";

const id = "12345678-1234-1234-1234-123456789abc";
const reviews = "/workspaces/" + id + "/reviews";

test("review entry follows membership and setup", () => {
  expect(reviewEntry({role:"public"})).toBeNull();
  expect(reviewEntry({role:"user", workspaceIds:[id]})).toBeNull();
  const user = {role:"user", entitled:true} as const;
  expect(reviewEntry({...user,needsSetup:true})?.href).toBe("/account");
  expect(reviewEntry(user)?.label).toBe("Workspace access");
  expect(reviewEntry({...user,workspaceIds:[id]})?.href).toBe(reviews+"?status=pending");
  expect(reviewEntry({...user,workspaceIds:[id,"other"]})?.label).toBe("Choose workspace");
});

test("only known tasks and filters can be resumed", () => {
  for (const safe of [reviews+"?status=decided","/dashboard/sample","/blog/write","/research#journal-title"])
    expect(returnPath(safe)).toBe(safe);
  for (const unsafe of ["//example.org","/dashboard/..","/blog/write?next=x",["/dashboard"],
    reviews+"?status=decided&next=x",reviews+"?status=all","/workspaces/../reviews"])
    expect(returnPath(unsafe)).toBe("/account");
  expect(marketQuery({q:["x","y"],sort:"volume",next:"x",page:"7",view:"up",saved:"1"}))
    .toBe("?saved=1&view=up&sort=volume&page=7");
});

test("a second tab can log in and out without clearing the public note", async ({page,context})=>{
  await page.goto("/workspace?status=pending");
  const note = page.locator("#plan-message");
  await note.fill("Keep this draft");
  const other = await context.newPage();
  await installGoogleFixture(other);
  await other.goto("/dashboard/sample");
  await other.getByRole("button", {name:"Use test Google account"}).click();
  await expect(other).toHaveURL("/dashboard/sample");
  await expect(page.locator('header a[href="/account"]')).toBeAttached();
  await expect(note).toHaveValue("Keep this draft");
  await other.goto("/account");
  await other.getByRole("button",{name:"Sign out"}).click();
  await expect(page.locator('header a[href="/login"]')).toBeAttached();
  await expect(note).toHaveValue("Keep this draft");
});

test("guest links retain editor and queue context",async ({page})=>{
  await page.goto(reviews+"?status=decided");
  await expect(page).toHaveURL("/login?next="+encodeURIComponent(reviews+"?status=decided"));
  await page.goto("/blog/write");
  await expect(page.getByText("Sign in to check your membership")).toHaveAttribute("href","/login?next=%2Fblog%2Fwrite");
});

test("mobile source returns focus and preserves filtered results", async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  const series = ["BTCUSD","ETHUSD"].map(symbol=>({
    symbol,provider:"Example",kind:"last trade",unit:"USD per "+symbol.slice(0,-3),url:"https://example.org/",
    observation:{value:"100",observedAt:"2026-12-10T10:00:00.000Z"},lastAttempt:null
  }));
  await page.route("**/api/market/collection", route=>route.fulfill({json:{currency:"USD",series}}));
  const path = "/market/collection?q=BTC&sort=name";
  await page.goto(path);
  await page.getByRole("link",{name:"Source for BTCUSD"}).click();
  await page.getByRole("link",{name:"Market feed"}).click();
  await expect(page).toHaveURL(path+"#BTCUSD");
  await expect(page.locator("#BTCUSD")).toBeFocused();
  await page.getByRole("link",{name:"Chart for BTCUSD"}).click();
  await expect(page).toHaveURL("/evidence/btcusd?q=BTC&sort=name");
  await page.getByRole("link",{name:"Market feed"}).click();
  await expect(page.locator("#BTCUSD")).toBeFocused();
  series.shift();
  await page.reload();
  await expect(page.getByText(/no longer in these results/)).toBeVisible();
});
