import {once} from "node:events";
import {createServer} from "node:http";
import {test,expect} from "@playwright/test";

test("workspace ticket ignores late reads and guards retries and confirmation",async ({page,context,baseURL})=>{
  test.skip(baseURL!=="http://127.0.0.1:13026" || process.env.TICKET_FIXTURE!=="1",
    "Isolated Next server with BACKEND_ORIGIN=http://127.0.0.1:18787 only");
  const expires=Math.floor(Date.now()/1000)+3600;
  const server=createServer((request,response)=>{
    if(request.url!=="/api/v1/auth/session") return response.writeHead(404).end();
    response.writeHead(200,{"Content-Type":"application/json"}).end(JSON.stringify({
      access_role:"user",display_name:"Fixture",expires_at:expires,grant_expires:expires,
      workspaces:[{workspace_id:"alpha"},{workspace_id:"beta"}],
    }));
  });
  server.listen(18787,"127.0.0.1");
  await once(server,"listening");
  try{
    await context.addCookies([{url:baseURL!,name:"trade_web_session",value:"x".repeat(43)}]);
    await page.setViewportSize({width:320,height:740});
    await page.route("https://**/*",r=>r.abort());
    let release!:()=>void;
    const late=new Promise<void>(resolve=>{release=resolve;});
    let started=false;
    await page.route("**/workspaces/alpha/paper/XAUUSD",async r=>{
      started=true;
      await late;
      await r.fulfill({status:403}).catch(()=>{});
    });
    let posts=0;
    let record:object={status:"empty"};
    const terms={action:"buy",price:"100",quantity:"2",limit:null,analysis:"Check the price"};
    const approved={status:"approved",plan_id:"fixture",terms,expires:new Date(expires*1000).toISOString(),
      total:"200.20",fee:"0.20",result:"filled"};
    await page.route("**/workspaces/beta/paper/XAUUSD**",async r=>{
      if(r.request().method()==="GET") return r.fulfill({json:record});
      posts++;
      const confirm=r.request().url().endsWith("/confirm");
      expect(r.request().postDataJSON()).toEqual(confirm?{plan_id:"fixture"}:terms);
      if(posts===1) return r.fulfill({status:422});
      if(posts===2) return r.fulfill({status:503});
      await new Promise(resolve=>setTimeout(resolve,150));
      record=confirm?{...approved,status:"recorded"}:approved;
      await r.fulfill({json:{}});
    });
    await page.goto("/charts");
    const review=page.getByRole("region",{name:"Workspace review"});
    await expect.poll(()=>started).toBe(true);
    await review.getByRole("combobox").selectOption("beta");
    const submit=review.getByRole("button",{name:"Submit for review"});
    await expect(submit).toBeVisible();
    release();
    for(const name of ["Bid","Ask","Bot","Buy"]){
      const choice=review.getByRole("button",{name,exact:true});
      await choice.click();
      await expect(choice).toHaveAttribute("aria-pressed","true");
      await expect(review.locator("input[name=limit]")).toHaveCount(name==="Buy"?0:1);
      expect(await review.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    }
    await review.getByLabel("Quantity",{exact:true}).fill("2");
    await review.getByLabel("Example price").fill("100");
    await review.getByLabel("Analysis").fill(terms.analysis);
    await submit.click();
    await expect(review.getByText(/Check the amounts/)).toBeVisible();
    await submit.click();
    await expect(review.getByText(/Unable to verify/)).toBeVisible();
    await expect(submit).toHaveCount(0);
    await review.getByRole("button",{name:"Refresh status"}).click();
    await review.getByLabel("Quantity",{exact:true}).fill("2");
    await review.getByLabel("Example price").fill("100");
    await review.getByLabel("Analysis").fill(terms.analysis);
    await submit.evaluate((el:HTMLButtonElement)=>{el.click();el.click();});
    const confirm=review.getByRole("button",{name:"Confirm paper replay"});
    await expect(confirm).toBeEnabled();
    expect(posts).toBe(3);
    await confirm.evaluate((el:HTMLButtonElement)=>{el.click();el.click();});
    await expect(review.getByText(/Buy .*recorded/)).toBeVisible();
    expect(posts).toBe(4);
    record={...approved,expires:new Date(Date.now()-1000).toISOString()};
    await review.getByRole("button",{name:"Refresh status"}).click();
    await expect(review.getByText(/Buy .*expired/)).toBeVisible();
    await expect(confirm).toBeDisabled();
    expect(posts).toBe(4);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});

test("a restored workspace cannot displace the fallback draft",async ({page,context,baseURL})=>{
  test.skip(baseURL!=="http://127.0.0.1:13026" || process.env.TICKET_FIXTURE!=="1",
    "Isolated Next server with BACKEND_ORIGIN=http://127.0.0.1:18787 only");
  const expires=Math.floor(Date.now()/1000)+3600;
  let roster=["alpha","beta"];
  const server=createServer((request,response)=>{
    if(request.url!=="/api/v1/auth/session") return response.writeHead(404).end();
    response.writeHead(200,{"Content-Type":"application/json"}).end(JSON.stringify({
      access_role:"user",display_name:"Fixture",expires_at:expires,grant_expires:expires,
      workspaces:roster.map(workspace_id=>({workspace_id})),
    }));
  });
  server.listen(18787,"127.0.0.1");
  await once(server,"listening");
  try{
    await context.addCookies([{url:baseURL!,name:"trade_web_session",value:"x".repeat(43)}]);
    await page.setViewportSize({width:390,height:844});
    await page.route("https://**/*",r=>r.abort());
    const calls:string[]=[];
    await page.route("**/api/v1/workspaces/*/paper/XAUUSD",r=>{
      calls.push(r.request().method()+" "+new URL(r.request().url()).pathname.split("/")[4]);
      return r.fulfill({json:{status:"empty"}});
    });
    await page.goto("/charts");
    const review=page.getByRole("region",{name:"Workspace review"});
    const picker=review.getByRole("combobox");
    const analysis=review.getByLabel("Analysis");
    const refresh=()=>page.evaluate(()=>{
      // Refresh server props without remounting the chart page.
      (window as unknown as {next:{router:{refresh:()=>void}}}).next.router.refresh();
    });
    await expect(picker).toHaveValue("alpha");
    await analysis.fill("Alpha only");
    roster=["beta"];
    await refresh();
    await expect(picker).toHaveCount(0);
    await expect(analysis).toHaveValue("");
    await analysis.fill("Beta in progress");
    await review.getByLabel("Quantity",{exact:true}).fill("3");
    roster=["alpha","beta"];
    await refresh();
    await expect(picker).toHaveValue("beta");
    await expect(analysis).toHaveValue("Beta in progress");
    await expect(review.getByLabel("Quantity",{exact:true})).toHaveValue("3");
    expect(calls).toEqual(["GET alpha","GET beta"]);
    roster=[];
    await refresh();
    await expect(analysis).toHaveCount(0);
    await expect(review.getByRole("link",{name:"View account"})).toBeVisible();
    roster=["alpha"];
    await refresh();
    await expect(analysis).toHaveValue("");
    expect(calls).toEqual(["GET alpha","GET beta","GET alpha"]);

    let release!:()=>void;
    const delayed=new Promise<void>(resolve=>{release=resolve;});
    let waiting=false;
    let finished=false;
    await page.route("**/api/v1/workspaces/alpha/paper/XAUUSD",async r=>{
      if(waiting) return r.fallback();
      waiting=true;
      await delayed;
      await r.fulfill({json:{status:"approved",plan_id:"obsolete",expires:new Date(expires*1000).toISOString(),
        terms:{action:"buy",price:"100",quantity:"1",limit:null,analysis:"Obsolete approval"},
        total:"100.10",fee:"0.10",result:"filled"}}).catch(()=>{});
      finished=true;
    });
    roster=[];
    await refresh();
    await expect(analysis).toHaveCount(0);
    roster=["alpha","beta"];
    await refresh();
    await expect.poll(()=>waiting).toBe(true);
    roster=[];
    await refresh();
    await expect(review.getByRole("link",{name:"View account"})).toBeVisible();
    roster=["alpha","beta"];
    await refresh();
    await expect(analysis).toHaveValue("");
    release();
    await expect.poll(()=>finished).toBe(true);
    await expect(review.getByRole("button",{name:"Confirm paper replay"})).toHaveCount(0);
    await expect(analysis).toHaveValue("");
    expect(calls).toEqual(["GET alpha","GET beta","GET alpha","GET alpha"]);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});
