import {expect,test} from "@playwright/test";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import ts from "typescript";

// Execute the actual journal against Chromium IndexedDB with no backend or owner records.
test("mirror policy survives restart and a failed parent holds only its own descendants",async ({page})=>{
  const modules=["/app/charts/order-journal","/app/charts/order-events","/app/charts/practice-math",
    "/lib/chart-data","/lib/spot-prices"];
  const delivered:string[]=[];
  let reject=true;
  await page.route("**/*",async route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==="/") return route.fulfill({contentType:"text/html",body:"<title>Journal</title>"});
    if(modules.includes(path)){
      const source=readFileSync(resolve(__dirname,"..",path.slice(1)+".ts"),"utf8");
      const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}});
      return route.fulfill({contentType:"text/javascript",body:code.outputText});
    }
    if(path.startsWith("/api/practice-")){
      const event=route.request().postDataJSON();
      const label=event.stage ? event.action+"-"+event.stage : "plan-"+event.target;
      delivered.push(label);
      return route.fulfill({status:reject && label==="plan-105"?409:201});
    }
    return route.abort();
  });
  await page.goto("http://127.0.0.1:13026/");
  const result=await page.evaluate(async ()=>{
    const path="/app/charts/order-journal";
    const j:typeof import("../app/charts/order-journal")=await import(path);
    const symbol="XAUUSD";
    const id=crypto.randomUUID();
    const command={action:"open" as const,orderId:id,positionId:id,price:"100",quantity:"1",limit:null,
      previous:null,at:Date.now(),symbol};
    for(const enabled of [true,false]) {
      const scope=String(enabled);
      const db=await j.openJournal(scope);
      await j.reserve(db,command,enabled);
      db.close();
      const replay=await j.openJournal(scope);
      await j.recover(replay);
      await j.reserve(replay,command,!enabled);
      const plan={id:crypto.randomUUID(),positionId:id,symbol,previousId:null,target:"105",stop:"",
        notes:"browser only",at:Date.now()};
      await j.revise(replay,plan);
      await j.revise(replay,{...plan});
      const extra={...plan,unexpected:true};
      const mismatch=await j.revise(replay,extra).then(()=>false,()=>true);
      if(!mismatch) return false;
      await j.revise(replay,{...plan,id:crypto.randomUUID(),previousId:plan.id,target:"110"});
      await j.reserve(replay,{...command,action:"close",orderId:crypto.randomUUID(),previous:id},!enabled);
      await j.settle(replay,symbol);
      if(enabled){
        await j.reserve(replay,{...command,action:"buy",orderId:crypto.randomUUID(),positionId:null},true);
        await j.settle(replay,symbol);
      }
      const synced=await j.flush(replay);
      replay.close();
      if(synced===enabled) return false;
    }
    return true;
  });
  expect(result).toBe(true);
  expect(delivered).toEqual(["open-requested","open-completed","plan-105","buy-requested","buy-completed"]);
  reject=false;
  await page.reload();
  expect(await page.evaluate(async ()=>{
    const path="/app/charts/order-journal";
    const j:typeof import("../app/charts/order-journal")=await import(path);
    const db=await j.openJournal("true");
    const ok=await j.flush(db);
    db.close();
    return ok;
  })).toBe(true);
  expect(delivered.slice(5)).toEqual(["plan-105","plan-110","close-requested","close-completed"]);
});
