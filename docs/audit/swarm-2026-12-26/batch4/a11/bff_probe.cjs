const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const dir = path.resolve(process.argv[2], "frontend");
const ts = require(require.resolve("typescript", {paths: [dir]}));
const env = {PAPER_RESEARCH_TOKEN:"only-synthetic", PAPER_PILOT_EMAIL:"test@example.invalid", AI_BACKEND_ORIGIN:"https://ai.invalid"};
const web = "https://app.invalid", session = "s".repeat(43);
let role = "pilot", snapshot = true, upstream, requests = [], quotes = 0, auth = 0;
function compile(name, modules, injected = {}) {
  const out = ts.transpileModule(fs.readFileSync(path.join(dir, name),"utf8"), {
    fileName:name, compilerOptions:{module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}
  });
  const exports = {};
  const scope = {exports,require(id){assert.ok(id in modules, id);return modules[id]},process:{env},fetch:mock,...injected};
  Function(...Object.keys(scope), out.outputText)(...Object.values(scope));
  return exports;
}
async function mock(url, opts) {
  assert.equal(opts.cache, "no-store");
  assert.equal(opts.redirect, "error");
  if(url==="https://account.invalid/api/v1/auth/session"){
    auth++;
    assert.deepEqual(opts.headers,{ Cookie:"trade_web_session="+session });
    if(role==="outage") return Response.json(null,{status:503});
    return Response.json({email:role==="other"?"other@example.invalid":env.PAPER_PILOT_EMAIL,
      access_role:"user", display_name:"Test", expires_at:Date.now()/1000+(role==="expired"?-60:60)});
  }
  assert.ok(url.startsWith(env.AI_BACKEND_ORIGIN+"/api/v1/ai/"));
  assert.equal(opts.headers.Authorization,"Bearer "+env.PAPER_RESEARCH_TOKEN);
  assert.equal(new Headers(opts.headers).has("cookie"), false);
  requests.push([opts.method,url.split("/api/v1/ai/")[1],opts.body]);
  return upstream();
}
const access = compile("lib/server-access.ts", {
  "server-only":{}, "react":{cache:fn=>fn}, "next/headers":{cookies:async()=>({get:()=>role==="guest"?null:{value:session}})},
  "next/navigation":{}, "./access":{}, "./backend-origin.mjs":{backendOrigin:()=>({origin:"https://account.invalid"})}
});
const modulesStub = {"@/lib/server-access":access, "@/lib/backend-origin.mjs":{aiBackendOrigin:()=>env.AI_BACKEND_ORIGIN},
  "@/lib/chart-data":{chartPairs:[{symbol:"SOLUSD"},{symbol:"BTCUSD"}]},
  "@/lib/analysis-market":{marketSnapshot:async(symbol,chart)=>{quotes++;return snapshot?{symbol,price:12,chart}:null}}};
const routes = ["pair-analysis","paper-trades"].map(name=>compile("app/api/"+name+"/route.ts",modulesStub));
const headers = {host:"app.invalid",origin:web,"X-Paper-Action":"generate"};
async function call(route=0,method="POST",query=route?"":"?symbol=SOLUSD",h=headers){
  const result = await routes[route][method](new Request(web+"/api/"+["pair-analysis","paper-trades"][route]+query,{method,headers:h}));
  assert.equal(result.headers.get("cache-control"),"private, no-store");
  const data = await result.json();
  assert.ok(!JSON.stringify(data).includes(env.PAPER_RESEARCH_TOKEN));
  return [result.status,data];
}
const answer = id=>({instrument_id:"SOLUSD",memo_id:id,title:"Memo "+id,invalidation_conditions:["risk"],model_used:"fixture",
  generated_at:"2026-12-26T05:00:00Z",executive_summary:"Fixture",bull_case:"up",base_case:"flat",bear_case:"down",
  confidence:"low",research_only:true,human_review_required:true,not_financial_advice:true});
async function run(){
  console.log("Node",process.version,"TypeScript",ts.version);
  for (let i=0;i<2;i++){
    for(const [who,status] of [["guest",401],["other",403],["expired",403],["outage",503]]){
      role=who;
      assert.equal((await call(i))[0],status);
    }
    role="pilot";
    for (const h of [{...headers,origin:"https://other.invalid"},{host:headers.host,origin:web}])
      assert.equal((await call(i,"POST",undefined,h))[0],403);
  }
  assert.equal((await call(0,"POST","?symbol=BAD"))[0],400);
  assert.equal((await call(1,"GET","?offset=bad"))[0],400);
  assert.equal((await call(1,"POST","?action=bad"))[0],400);
  assert.equal(quotes,0);
  role="guest";
  assert.equal((await call(0,"GET","?symbol=SOLUSD&chart=1"))[1].chart,true);
  role="pilot";snapshot=false;
  assert.deepEqual(await call(),[503,{error:"quote"}]);
  assert.equal(requests.length,0);
  console.log("both routes rejected guest, nonpilot, expired, outage, wrong origin, absent marker; bad params 400, guest chart 200, missing quote 503; AI calls 0");
  snapshot=true;
  upstream=()=>Response.json(answer("A"));
  const [status,data]=await call();
  assert.equal(status,200);
  assert.equal(data.id,"A");
  assert.equal(JSON.parse(requests[0][2]).instrument_id,"SOLUSD");
  assert.equal(data.snapshot.symbol,"SOLUSD");
  upstream=()=>Response.json({samples:[data],sample:data,cached:true,next_offset:10,secret:env.PAPER_RESEARCH_TOKEN});
  assert.deepEqual(await call(1,"GET","?offset=5"),[200,{samples:[data],next_offset:10}]);
  assert.deepEqual(await call(1),[200,{sample:data,cached:true}]);
  await call(1,"POST","?action=refresh");
  assert.deepEqual(requests.map(r=>r.slice(0,2)),[["POST","research"],["GET","mock-trades?limit=5&offset=5"],["POST","mock-trades"],["POST","mock-trades?refresh=true"]]);
  console.log("pilot 200 paths",JSON.stringify(requests.map(r=>r.slice(0,2))),"credentials separated, no-store");
  for(let route=0;route<2;route++){
    const n=requests.length;
    for(const s of [401,402,403,429,503,504]){
      upstream=()=>Response.json({error:env.PAPER_RESEARCH_TOKEN},{status:s});
      assert.deepEqual(await call(route),[s===429?429:502,null]);
    }
    upstream=()=>new Response("bad");
    assert.deepEqual(await call(route),[502,null]);
    upstream=()=>{throw Error("fixture timeout")};
    assert.deepEqual(await call(route),[502,null]);
    assert.equal(requests.length-n,8);
    console.log(["market","simulation"][route],"upstream 401/402/403/503/504, invalid JSON and fetch error => 502; 429 => 429; 8 attempts");
  }
  upstream=()=>Response.json({...answer("other"),instrument_id:"BTCUSD"});
  assert.deepEqual(await call(),[502,null]);
  upstream=()=>Response.json({});
  assert.deepEqual(await call(),[502,null]);
  assert.deepEqual(await call(1),[200,{}]);
  assert.deepEqual(await call(1,"GET"),[200,{}]);
  upstream=()=>Response.json({instrument_id:"SOLUSD",memo_id:"bad",title:"partial",invalidation_conditions:[]});
  const partial=await call();
  assert.equal(partial[0],200);
  assert.equal(partial[1].generated_at,undefined);
  console.log("malformed JSON objects: wrong pair or {} market => 502; {} simulation GET/POST => 200 {}; missing time, model, scenarios and review flags market => 200");
  await switchTest();
}
async function switchTest(){
  // Exercise product event handlers in fresh component instances, without a browser.
  const store = new Map(), holds = [];
  const key = "trade:market-memos:v1:SOLUSD";
  let approved=true, confirms=0;
  const jsx=(type,props)=>({type,props});
  const component=compile("app/market-analysis.tsx",{
    "react/jsx-runtime":{jsx,jsxs:jsx,Fragment:"fragment"},react:{useState:x=>[x,()=>{}]},
    "./chart-loading":{},"./paper-result":{},"./paper-research.module.css":{default:{}}
  },{sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
    window:{confirm:()=>{confirms++;return approved}},
    fetch:async(url,opts)=>{assert.equal(opts.method,"POST");assert.equal(opts.headers["X-Paper-Action"],"generate");
      const [status,body]=await call(0,opts.method,new URL(url,web).search);return Response.json(body,{status})}});
  const mount=symbol=>component.MarketAnalysis({simulation:{symbol,label:symbol},enabled:true}).props.children[1].props.children[0].props.children;
  const click=(view,i)=>view[i].props.onClick();
  const ids=()=>JSON.parse(store.get(key)??"[]").map(s=>s.id);
  let n=requests.length;
  upstream=()=>new Promise(resolve=>holds.push(id=>resolve(Response.json(answer(id)))));
  const a=click(mount("SOLUSD"),1);
  await new Promise(setImmediate);
  await click(mount("BTCUSD"),0);
  const b=click(mount("SOLUSD"),1);
  await new Promise(setImmediate);
  assert.equal(holds.length,2);
  holds[1]("B");await b;
  assert.deepEqual(ids(),["B"]);
  holds[0]("A");await a;
  assert.deepEqual(ids(),["A"]);
  assert.equal(confirms,2);
  assert.equal(requests.length-n,2);
  console.log("SOL run/reuse -> BTC history -> SOL run/reuse: 2 confirmations, 2 POSTs, B completed first [B], A last [A], B missing; no BTC entry");
  assert.equal(store.size,1);
  n=requests.length;
  await click(mount("SOLUSD"),0);
  await click(mount("SOLUSD"),1);
  approved=false;
  await click(mount("SOLUSD"),2);
  assert.equal(requests.length,n);
  approved=true;
  upstream=()=>Response.json(answer("C"));
  await click(mount("SOLUSD"),2);
  assert.deepEqual(ids(),["C","A"]);
  upstream=()=>Response.json(null,{status:503});
  await click(mount("SOLUSD"),2);
  assert.deepEqual(ids(),["C","A"]);
  assert.equal(requests.length-n,2);
  console.log("saved runs, warm reuse and cancel: 0 additional POSTs; fresh +1 [C,A], failed refresh +1 retained [C,A]");
}
run().catch(e=>{console.error(e);process.exitCode=1});
