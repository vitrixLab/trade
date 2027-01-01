import {readFile} from "node:fs/promises";
import {expect,test,type BrowserContext,type Locator,type Page} from "@playwright/test";

async function isolate(context:BrowserContext) {
  await context.route("https://**/*", route=>route.abort());
  await context.route("**/api/market/collection",route=>route.fulfill({json:{currency:"USD",series:[]}}));
  // This suite exercises browser storage without sending fixture events to any configured mirror.
  await context.route("**/api/practice-receipts",route=>route.fulfill({status:201}));
  await context.route("**/api/practice-plans",route=>route.fulfill({status:201}));
}

const panel=(page:Page)=>page.getByRole("complementary",{name:"Paper trading"});
const history=(page:Page)=>panel(page).getByRole("region",{name:"Practice history"});

async function openGold(page:Page) {
  await page.goto("/charts");
  await expect(panel(page).getByText(/Checking saved orders/)).toHaveCount(0);
  await panel(page).getByLabel("Practice quantity").fill("1");
  await panel(page).getByLabel("Entry price").fill("3579.030029");
  await panel(page).getByRole("button",{name:"Open paper trade"}).click();
  await expect(panel(page).getByText("Entry including fee $3,582.61")).toBeVisible();
}

async function downloadReceipt(page:Page,container:Locator,status:string) {
  const summary=container.locator("summary").filter({hasText:status});
  await summary.press("Enter");
  const download=page.waitForEvent("download");
  await container.getByRole("link",{name:/Download receipt/}).click();
  const file=await download;
  const text=await readFile(await file.path(),"utf8");
  const id=file.suggestedFilename().slice("paper-".length,-".txt".length);
  expect(id).toMatch(/^[0-9a-f-]{36}$/);
  expect(text).toContain("Order ID  "+id);
  expect(text).toContain(status);
  await summary.press("Enter");
  return {id,text};
}

test("gold receipts survive reload and pair changes and stay in one browser",async ({page,context,browser,baseURL})=>{
  await isolate(context);
  await page.setViewportSize({width:320,height:760});
  await openGold(page);
  const entry=await downloadReceipt(page,panel(page),"Position opened");
  expect(entry.text).toContain("Quantity  1 troy oz");
  expect(entry.text).toContain("Example price  $3579.030029");
  expect(entry.text).toContain("Fee  $3.58");
  expect(entry.text).toContain("Total cost  $3,582.61");
  await page.reload();
  await expect(panel(page).getByLabel("Exit price")).toBeVisible();
  await page.getByLabel("Market pair").selectOption("EURUSD");
  await page.getByRole("button",{name:"Show chart"}).click();
  await expect(page).toHaveURL(/charts\?pair=EURUSD$/);
  await expect(panel(page).getByLabel("Practice quantity")).toBeVisible();
  await expect(panel(page).getByText(/Receipt #/)).toHaveCount(0);
  await page.getByLabel("Market pair").selectOption("XAUUSD");
  await page.getByRole("button",{name:"Show chart"}).click();
  await expect(panel(page).getByLabel("Exit price")).toBeVisible();
  expect(await downloadReceipt(page,panel(page),"Position opened")).toEqual(entry);
  await panel(page).getByLabel("Exit price").fill("3600");
  await panel(page).getByRole("button",{name:"Close paper trade"}).click();
  await expect(history(page)).toContainText("$13.79 net");
  await page.reload();
  await history(page).locator(":scope > details > summary").press("Enter");
  expect(await downloadReceipt(page,history(page),"Position opened")).toEqual(entry);
  const exit=await downloadReceipt(page,history(page),"Position closed");
  expect(exit.id).not.toBe(entry.id);
  expect(exit.text).toContain("Opening order ID  "+entry.id);
  expect(exit.text).toContain("Proceeds  $3,596.40");
  expect(exit.text).toContain("Trade net after both fees  $13.79");
  const other=await browser.newContext({baseURL});
  try {
    await isolate(other);
    const guest=await other.newPage();
    await guest.goto("/charts");
    await panel(guest).getByLabel("Practice quantity").fill("1");
    await panel(guest).getByLabel("Entry price").fill("100");
    await expect(panel(guest).getByRole("button",{name:"Open paper trade"})).toBeEnabled();
    await expect(history(guest)).toHaveCount(0);
    await expect(panel(guest).getByText(/Receipt #/)).toHaveCount(0);
  } finally { await other.close(); }
});

test("a stale second tab cannot settle the same gold position twice", async ({page,context})=>{
  await isolate(context);
  // Simulate a missed peer notification while both tabs hold the same opening order.
  await context.addInitScript(()=>Object.defineProperty(window,"BroadcastChannel",{value:undefined}));
  await openGold(page);
  const peer=await context.newPage();
  await peer.goto("/charts");
  await panel(peer).getByLabel("Exit price").fill("3800");
  await panel(page).getByLabel("Exit price").fill("3600");
  await panel(page).getByRole("button",{name:"Close paper trade"}).click();
  await expect(history(page)).toContainText("$13.79 net");
  await panel(peer).getByRole("button",{name:"Close paper trade"}).click();
  await expect(panel(peer).getByText("Position conflict")).toBeVisible();
  await peer.reload();
  await expect(history(peer).locator(":scope > details")).toHaveCount(1);
  await expect(history(peer)).toContainText("$13.79 net");
  const conflict=await downloadReceipt(peer,panel(peer),"Position conflict");
  expect(conflict.text).toContain("No fill or fee");
  expect(conflict.text).not.toContain("Trade net");
});

test("a failed second step resumes the original reservation once",async ({page,context})=>{
  await isolate(context);
  await page.goto("/charts");
  await page.evaluate(()=>{
    const put=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(...args:Parameters<typeof put>){
      if(this.name==="orders"){
        this.transaction.abort();
        throw Error("Injected failure before receipt commit");
      }
      return put.apply(this,args);
    };
  });
  const area=panel(page);
  await area.getByLabel("Practice quantity").fill("1");
  await area.getByLabel("Entry price").fill("3579.030029");
  await area.getByRole("button",{name:"Open paper trade"}).click();
  await expect(area.getByRole("button",{name:"Retry recording"})).toBeVisible();
  await expect(area.getByText("Position opened")).toHaveCount(0);
  // Load a different market first to exercise cross-pair recovery.
  await page.goto("/charts?pair=EURUSD");
  await expect(area.getByText(/Checking saved orders/)).toHaveCount(0);
  await page.goto("/charts");
  await expect(area.getByText("Position opened")).toHaveCount(1);
  await expect(area.getByLabel("Exit price")).toHaveValue("");
  await page.reload();
  await expect(area.getByText("Position opened")).toHaveCount(1);
  const stages=await page.evaluate(async ()=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const r=indexedDB.open("paper-orders-v1:public");
      r.onsuccess=()=>resolve(r.result);
      r.onerror=()=>reject(r.error);
    });
    const events=await new Promise<{orderId:string;stage:string}[]>((resolve,reject)=>{
      const r=db.transaction("events").objectStore("events").getAll();
      r.onsuccess=()=>resolve(r.result);
      r.onerror=()=>reject(r.error);
    });
    db.close();
    return {count:new Set(events.map(e=>e.orderId)).size, stages:events.map(e=>e.stage)};
  });
  expect(stages).toEqual({count:1,stages:["requested","completed"]});
});

test("another tab opening a position clears the previous entry draft",async({page,context})=>{
  await isolate(context);
  const peer=await context.newPage();
  await peer.goto("/charts");
  await panel(peer).getByLabel("Practice quantity").fill("2");
  await panel(peer).getByLabel("Entry price").fill("3900");
  await expect(panel(peer).getByRole("button",{name:"Open paper trade"})).toBeEnabled();
  await openGold(page);
  await expect(panel(peer).getByLabel("Exit price")).toHaveValue("");
  await expect(panel(peer).getByRole("button",{name:"Close paper trade"})).toBeDisabled();
});

test("plan edits preserve receipts, survive reload and never close a position automatically",async ({page,context})=>{
  await isolate(context);
  await page.setViewportSize({width:320,height:740});
  await openGold(page);
  const area=panel(page);
  const original=await downloadReceipt(page,area,"Position opened");
  const editor=area.getByRole("region",{name:"Exit plan"});
  const edit=editor.getByRole("button",{name:"Edit plan"});
  const target=editor.getByLabel("Target price");
  const stop=editor.getByLabel("Stop price");
  await area.getByLabel("Exit price").fill("3600");
  await edit.click();
  await expect(target).toBeFocused();
  await expect(area.getByRole("button",{name:"Close paper trade"})).toBeDisabled();
  await target.fill("3700");
  await stop.fill("3750");
  await expect(stop).toBeFocused();
  await expect(target).toHaveValue("3700");
  await expect(stop).toHaveValue("3750");
  await page.keyboard.press("Enter");
  await expect(editor.getByRole("alert")).toContainText("below");
  await expect(stop).toBeFocused();
  await stop.fill("3500");
  await editor.getByLabel("Notes").fill("First plan");
  await editor.getByRole("button",{name:"Save plan"}).click();
  await expect(editor.getByText("First plan",{exact:true}).first()).toBeVisible();
  await expect(area.getByLabel("Exit price")).toHaveValue("3600");
  await edit.click();
  await target.fill("3900");
  await target.press("Escape");
  await edit.click();
  await expect(target).toHaveValue("3700");
  await target.fill("3800");
  await editor.getByLabel("Notes").fill("Revised plan");
  await target.press("Enter");
  await expect(editor.getByText("Plan history (2)")).toBeVisible();
  await page.reload();
  await expect(editor.getByText("Plan history (2)")).toBeVisible();
  expect(await downloadReceipt(page,area,"Position opened")).toEqual(original);
  await editor.getByRole("button",{name:"Use target"}).click();
  await expect(area.getByLabel("Exit price")).toHaveValue("3800");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await area.getByRole("button",{name:"Close paper trade"}).click();
  await history(page).locator(":scope > details > summary").click();
  await history(page).getByText("Plan history (2)").click();
  await expect(history(page).getByText("First plan")).toBeVisible();
  await expect(history(page).getByText("Revised plan")).toBeVisible();
  await expect(edit).toHaveCount(0);
});

test("simultaneous edits cannot overwrite another tab's plan",async ({page,context})=>{
  await isolate(context);
  await openGold(page);
  const peer=await context.newPage();
  await peer.goto("/charts");
  for(const tab of [page,peer]) await panel(tab).getByRole("button",{name:"Edit plan"}).click();
  await panel(page).getByLabel("Target price").fill("3700");
  await panel(peer).getByLabel("Target price").fill("3800");
  await panel(page).getByRole("button",{name:"Save plan"}).click();
  await expect(panel(page).getByText("Plan history (1)")).toBeVisible();
  await panel(peer).getByRole("button",{name:"Save plan"}).click();
  await expect(panel(peer).getByText(/Another tab changed/)).toBeVisible();
  await expect(panel(peer).getByLabel("Target price")).toHaveValue("3800");
  await panel(peer).getByRole("button",{name:"Cancel",exact:true}).click();
  await panel(peer).getByRole("button",{name:"Edit plan"}).click();
  await expect(panel(peer).getByLabel("Target price")).toHaveValue("3700");
});

test("a peer revision clears a copied target but preserves a manually entered exit",async ({page,context})=>{
  await isolate(context);
  await openGold(page);
  const peer=await context.newPage();
  await peer.goto("/charts");
  const editor=panel(peer).getByRole("region",{name:"Exit plan"});
  const local=panel(page).getByRole("region",{name:"Exit plan"});
  const exit=panel(page).getByLabel("Exit price");
  const close=panel(page).getByRole("button",{name:"Close paper trade"});
  async function revise(target:string,version:number) {
    await editor.getByRole("button",{name:"Edit plan"}).click();
    await editor.getByLabel("Target price").fill(target);
    await editor.getByRole("button",{name:"Save plan"}).click();
    // Wait for this tab to receive the change before checking its draft.
    await expect(local.getByText("Plan history ("+version+")")).toBeVisible();
  }
  await revise("3700",1);
  await local.getByRole("button",{name:"Use target"}).click();
  await expect(exit).toHaveValue("3700");
  await expect(close).toBeEnabled();
  await revise("3800",2);
  await expect(exit).toHaveValue("");
  await expect(close).toBeDisabled();
  await local.getByRole("button",{name:"Use target"}).click();
  await expect(exit).toHaveValue("3800");
  await exit.fill("3775");
  await revise("3900",3);
  await expect(exit).toHaveValue("3775");
  await expect(close).toBeEnabled();
  await expect(history(page)).toHaveCount(0);
});

test("retry recording reuses a failed reservation ID exactly once",async ({page,context})=>{
  await isolate(context);
  await page.goto("/charts");
  await page.evaluate(()=>{
    const add=IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add=function(...args:Parameters<typeof add>){
      if(this.name==="orders"){
        const id=args[0].command.orderId;
        if(!sessionStorage.getItem("test-first")){
          sessionStorage.setItem("test-first",id);
          this.transaction.abort();
          throw Error("Fixture reservation failure");
        }
        sessionStorage.setItem("test-retry",id);
      }
      return add.apply(this,args);
    };
  });
  const area=panel(page);
  await area.getByLabel("Practice quantity").fill("1");
  await area.getByLabel("Entry price").fill("100");
  await area.getByRole("button",{name:"Open paper trade"}).click();
  await expect(area.getByText("Local database synced")).toHaveCount(0);
  await area.getByRole("button",{name:"Retry recording"}).click();
  await expect(area.getByText("Position opened")).toHaveCount(1);
  const [first,second]=await page.evaluate(()=>["test-first","test-retry"].map(k=>sessionStorage.getItem(k)));
  expect(first).toBeTruthy();
  expect(second).toBe(first);
  await page.reload();
  await expect(area.getByText("Position opened")).toHaveCount(1);
});

test("history preserves individual plans and net after both fees at 320px",async ({page,context})=>{
  await isolate(context);
  await page.setViewportSize({width:320,height:740});
  const area=panel(page);
  for(const price of ["3600","3579.030029"]){
    await openGold(page);
    const editor=area.getByRole("region",{name:"Exit plan"});
    await editor.getByRole("button",{name:"Edit plan"}).click();
    await editor.getByLabel("Notes").fill("Example "+price);
    await editor.getByRole("button",{name:"Save plan"}).click();
    await expect(editor.getByText("Example "+price,{exact:true}).first()).toBeVisible();
    await area.getByLabel("Exit price").fill(price);
    await area.getByRole("button",{name:"Close paper trade"}).click();
    await expect(area.getByLabel("Entry price")).toBeVisible();
  }
  await page.reload();
  const rows=history(page).locator(":scope > details");
  await expect(rows).toHaveCount(2);
  await expect(history(page).locator("b").first()).toHaveText("$6.63");
  const ids=new Set<string>();
  for(const [result,price] of [["-$7.16 net","3579.030029"],["$13.79 net","3600"]]){
    const row=rows.filter({hasText:result});
    await row.locator(":scope > summary").press("Enter");
    await row.getByText("Plan history (1)").click();
    await expect(row.getByText("Example "+price,{exact:true})).toBeVisible();
    const entry=await downloadReceipt(page,row,"Position opened");
    const exit=await downloadReceipt(page,row,"Position closed");
    expect(exit.text).toContain("Opening order ID  "+entry.id);
    ids.add(entry.id);ids.add(exit.id);
  }
  expect(ids.size).toBe(4);
  expect(await area.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
});

test("sync retries keep one event identity across offline and conflict",async ({page,context})=>{
  test.skip(process.env.PRACTICE_MIRROR_TEST!=="1","Requires an isolated mirror-enabled build");
  await isolate(context);
  let release!:()=>void;
  const gate=new Promise<void>(resolve=>{release=resolve;});
  const ids:string[]=[];
  await page.route("**/api/practice-receipts",async route=>{
    ids.push(route.request().postDataJSON().eventId);
    if(ids.length===3) await gate;
    await route.fulfill({status:ids.length===1?503:ids.length===2?409:201});
  });
  await openGold(page);
  const area=panel(page);
  const retry=area.getByRole("button",{name:"Retry sync"});
  await expect(area.getByText(/Database sync pending/)).toBeVisible();
  await retry.click();
  await expect(area.getByText(/Database conflict/)).toBeVisible();
  await retry.click();
  await expect(area.getByText(/Syncing local database/)).toBeVisible();
  await expect(retry).toHaveCount(0);
  await expect(area.getByText("Local database synced")).toHaveCount(0);
  release();
  await expect(area.getByText("Local database synced")).toBeVisible();
  expect(ids).toHaveLength(4);
  expect(ids[0]).toBeTruthy();
  expect(ids.slice(0,3)).toEqual([ids[0],ids[0],ids[0]]);
  expect(ids[3]).not.toBe(ids[0]);
  await expect(area.getByText("Position opened")).toHaveCount(1);
});

test("forwarded preview pauses sync without exporting browser-only positions",async ({page,context})=>{
  test.skip(process.env.PRACTICE_MIRROR_TEST!=="1","Isolated mirror-enabled build only");
  await isolate(context);
  await page.setViewportSize({width:320,height:760});
  const area=panel(page);
  const events:string[]=[];
  await page.route("**/api/practice-receipts",route=>{
    const {action,stage}=route.request().postDataJSON();
    events.push(action+"-"+stage);
    return route.fulfill({status:201});
  });
  await openGold(page);
  await expect(area.getByText("Local database synced")).toBeVisible();
  expect(events).toEqual(["open-requested","open-completed"]);
  await page.setExtraHTTPHeaders({"x-real-ip":"192.168.1.10"});
  await page.reload();
  await expect(area.getByText(/Database sync is off/)).toBeVisible();
  await expect(area.getByText("Local database synced")).toHaveCount(0);
  await expect(area.getByRole("button",{name:"Retry sync"})).toHaveCount(0);
  await area.getByLabel("Exit price").fill("3600");
  await area.getByRole("button",{name:"Close paper trade"}).click();
  await expect(history(page)).toBeVisible();
  await openGold(page);
  expect(events).toHaveLength(2);
  expect(await area.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await page.setExtraHTTPHeaders({});
  await page.reload();
  await expect(area.getByText(/Sync complete for eligible orders/)).toBeVisible();
  await area.getByLabel("Exit price").fill("3600");
  await area.getByRole("button",{name:"Close paper trade"}).click();
  await expect(history(page).locator(":scope > details")).toHaveCount(2);
  await page.reload();
  await expect(area.getByText(/Sync complete for eligible orders/)).toBeVisible();
  expect(events).toEqual(["open-requested","open-completed","close-requested","close-completed"]);
});
