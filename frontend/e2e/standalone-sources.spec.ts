import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function example(file:string) {
  return readFileSync(resolve(__dirname,"../../examples",file),"utf8");
}

async function checkPage(page:Page) {
  await expect(page.locator('a[href*="github.com"],a[href*="githubusercontent.com"]')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
}

test.use({viewport:{width:360,height:800}});

test("estimate and portfolio records retain access checks and local navigation",async ({page})=>{
  for (const path of ["/dashboard/sample/source","/approvals/estimate"]) {
    await page.goto(path);
    await expect(page).toHaveURL("/login?next="+encodeURIComponent(path));
  }
  const form = page.getByRole("form",{name:"Local test account"});
  await form.getByLabel("Username").fill("admin");
  await form.getByLabel("Password").fill("admin");
  await form.getByRole("button").click();
  await expect(page).toHaveURL("/approvals/estimate");
  await page.getByRole("link",{name:/Back to transaction plans/}).click();
  await expect(page).toHaveURL("/approvals");
  await checkPage(page);
  await page.getByRole("link",{name:"How the estimate works"}).click();
  await expect(page).toHaveURL("/approvals/estimate");
  await expect(page.locator("main dd")).toHaveText(["USD 5.00","USD 2.00","USD 7.00"]);
  await checkPage(page);
  await page.goto("/dashboard/sample");
  await checkPage(page);
  await page.getByRole("link",{name:"View portfolio source record"}).click();
  await expect(page).toHaveURL("/dashboard/sample/source");
  expect(JSON.parse(await page.locator("main pre").innerText())).toEqual(JSON.parse(example("portfolio-snapshot.sample.json")));
  await checkPage(page);
  await page.getByRole("link",{name:/Back to sample portfolio/}).click();
  await expect(page).toHaveURL("/dashboard/sample");
});

for (const [symbol,line] of [["usgold",0],["mgc",1],["mnq",3]] as const) {
  test(symbol+" public sample links to its complete local record",async ({page})=>{
    const path = "/evidence/"+symbol;
    await page.goto(path);
    await checkPage(page);
    await page.getByText("Inspect sample JSON").click();
    await page.getByRole("link",{name:"View full sample record"}).click();
    await expect(page).toHaveURL(path+"/source");
    const expected = line ? example("futures-research.sample.jsonl").split("\n")[line-1] : example("usgold-paper.sample.json");
    expect(JSON.parse(await page.locator("main pre").innerText())).toEqual(JSON.parse(expected));
    await checkPage(page);
    await page.getByRole("link",{name:/Back to .* evidence/}).click();
    await expect(page).toHaveURL(path);
  });
}
