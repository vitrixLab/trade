import {expect,test} from "@playwright/test";
import {chartPairs} from "../lib/chart-data";
import {returnPath} from "../lib/access";

test("only known chart pairs can be sign-in destinations",()=>{
  for(const pair of chartPairs){
    const path="/charts?pair="+pair.symbol;
    expect(returnPath(path)).toBe(path);
  }
  expect(returnPath("/evidence?pair=BTCUSD")).toBe("/charts?pair=BTCUSD");
  expect(returnPath("/charts?pair=BTCUSD&next=//example.org")).toBe("/account");
});

test("older chart bookmarks keep the selected pair and source links", async ({request}) => {
  for (const suffix of ["", "?pair=ETHUSD", "/btcusd", "/usgold/source"]) {
    const response = await request.get("/evidence" + suffix, {maxRedirects:0});
    expect(response.status()).toBe(308);
    const target = new URL(response.headers().location, response.url());
    expect(target.pathname + target.search).toBe("/charts" + suffix);
  }
});

test("guests see a locked exercise and internal terms on both evidence routes",async ({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.route("**/api/market/**",route=>route.fulfill({json:{quotes:[]}}));
  for(const path of ["/charts","/charts/btcusd"]){
    await page.goto(path);
    const panel=page.getByRole("region",{name:"Workspace review"});
    await expect(panel.getByRole("heading",{name:"Workspace review"})).toBeVisible();
    await expect(panel.locator("xpath=..")).toHaveAttribute("aria-label",/ chart$/);
    await expect(panel.getByRole("link")).toBeVisible();
    await expect(panel.getByRole("link",{name:"Sign in for workspace review"})).toHaveAttribute("href","/login?next=%2Fcharts%3Fpair%3D"+(path==="/charts"?"XAUUSD":"BTCUSD"));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.getByRole("complementary",{name:"Paper trading"}).getByRole("link",{name:"Paper rules"}).click();
    await expect(page.locator("#paper-trading")).toBeVisible();
    await expect(page.locator("#market-data")).toBeVisible();
  }
});

test("two isolated pilot accounts review and replay a paper bid",async ({page,context,baseURL})=>{
  const author=process.env.PAPER_TEST_AUTHOR;
  const reviewer=process.env.PAPER_TEST_REVIEWER;
  test.skip(!author || !reviewer || baseURL!=="http://127.0.0.1:3129","Seeded loopback fixture only");
  const signIn=async(value:string)=>context.addCookies([{name:"trade_web_session",value,url:baseURL!}]);
  await signIn(author!);
  await page.route("**/api/market/**",route=>route.fulfill({json:{quotes:[]}}));
  await page.goto("/charts?pair=ETHUSD");
  const panel=page.getByRole("region",{name:"Workspace review"});
  await panel.getByRole("button",{name:"Ask",exact:true}).click();
  await expect(panel.getByLabel("Ask limit")).toBeEnabled();
  await expect(panel.getByText(/Simulate selling/)).toBeVisible();
  await panel.getByRole("button",{name:"Bid",exact:true}).click();
  await panel.getByLabel("Quantity",{exact:true}).fill("2");
  await panel.getByLabel("Example price").fill("100");
  await panel.getByLabel("Bid limit").fill("101");
  await panel.getByLabel("Analysis").fill("Check limit against the supplied snapshot.");
  await panel.getByRole("button",{name:"Submit for review"}).click();
  const confirm=panel.getByRole("button",{name:"Confirm paper replay"});
  await expect(confirm).toBeDisabled();
  const path="/api/v1/workspaces/ws-alpha";
  const {plan_id}=await (await context.request.get(path+"/paper/ETHUSD")).json();
  await signIn(reviewer!);
  const review=await context.request.post(path+"/plans/"+plan_id+"/decisions",{
    headers:{Origin:baseURL!},data:{outcome:"approved",reason:"Example terms checked."}});
  expect(review.ok()).toBeTruthy();
  await signIn(author!);
  await panel.getByText("Refresh status").click();
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(panel.getByText("Bid · recorded")).toBeVisible();
  await expect(panel.getByText("Total $200.20 · Fee $0.20")).toBeVisible();
  await expect(confirm).toHaveCount(0);
});
