import { once } from "node:events";
import { createServer, request as forward } from "node:http";
import { expect, test, type BrowserContext } from "@playwright/test";

// Only the local process receives the simulated Vercel host and origin.
const base = "http://127.0.0.1:13004";
const url = base + "/api/qa-demo";
const headers = { host: "qa-fixture.vercel.app", origin: "https://qa-fixture.vercel.app" };

test("an empty demo POST grants sample surfaces but no member API forwarding", async ({ request }) => {
  test.setTimeout(60000);
  const login = await request.post(url, { headers });
  expect(login.status()).toBe(200);
  const session = { ...headers, cookie: login.headers()["set-cookie"].split(";")[0] };
  const root = "/finance-research-plus";
  const id = "00000000-0000-4000-8000-000000000001";
  const ws = "/workspaces/" + id;
  for (const path of ["/account", "/dashboard", "/dashboard/sample", "/dashboard/sample/source",
    "/approvals", "/approvals/estimate", root, root + "/articles", root + "/articles/fomc-20240918",
    root + "/global-markets", "/api/market/indexes"]) {
    const response = await request.get(base + path, {headers: session, maxRedirects: 0});
    expect(response.status(),path).toBe(path === "/api/market/indexes" ? 401 : 200);
  }
  const profile = await request.get(url, {headers: session});
  expect(await profile.json()).toMatchObject({ display_name: "Demo tester", workspaces: [] });
  const editor = await request.get(base + "/blog/write", {headers: session});
  expect(await editor.text()).toContain("Publishing is unavailable");
  const team = await request.get(base + ws + "/reviews", {headers: session, maxRedirects: 0});
  expect(team.headers().location).toBe("/workspace");
  const plans = ws + "/plans";
  const paper = ws + "/paper/BTCUSD";
  const routes = {
    GET: ["/auth/session", "/auth/blog/submissions", "/orders", "/positions", "/transactions",
      "/ai/mock-trades", plans, plans + "/" + id, paper],
    POST: ["/auth/onboarding", "/auth/logout", "/auth/blog/recovery", "/auth/blog/submissions",
      "/transaction-plans", "/ai/research", "/ai/mock-trades", "/ai/signal", "/ai/summarize",
      "/ai/chat", ws + "/invitations", ws + "/invitations/fixture/accept", plans,
      plans + "/" + id + "/decisions", ws + "/evidence", paper, paper + "/confirm"],
  };
  for (const [method, paths] of Object.entries(routes)) {
    const response = await request.fetch(base + "/api/paper-trades", {
      method, headers: {...session, origin:"http://" + headers.host, "x-paper-action":"generate"}, maxRedirects:0,
    });
    expect(response.status(), method + " paper journal").toBe(401);
    for (const path of paths) {
      const result = await request.fetch(base + "/api/v1" + path, {method, headers:session, maxRedirects:0});
      expect(result.status(), method + " " + path).toBe(404);
    }
  }
});

test("QA sample mode requires the configured preview, rejects credentials and stays separate from accounts", async ({ request }) => {
  expect((await request.post("/api/qa-demo", { headers })).status()).toBe(404);
  expect((await request.post(url)).status()).toBe(404);
  const stale = {cookie:"__Host-trade_qa_demo=expired", origin:"http://127.0.0.1:13001"};
  const cleared = await request.delete("/api/qa-demo", {headers:stale});
  expect(cleared.status()).toBe(204);
  expect(cleared.headers()["set-cookie"]).toMatch(/Max-Age=0/i);
  expect((await request.delete("/api/qa-demo", {headers:{...stale, origin:"https://outside.invalid"}})).status()).toBe(403);
  expect((await request.post(url, { headers: { ...headers, origin: "https://outside.invalid" } })).status()).toBe(403);
  expect((await request.post(url, { headers, data: { password: "unexpected" } })).status()).toBe(400);
  expect((await request.post(url, { headers: { ...headers, cookie: "trade_web_session=fixture" } })).status()).toBe(409);
  expect((await request.get(url, { headers })).status()).toBe(401);
});

test("QA sessions open sample pages without real workspaces or paid API access", async ({ request }) => {
  const login = await request.post(url, { headers });
  expect(login.status()).toBe(200);
  expect(login.headers()["cache-control"]).toContain("no-store");
  const set = login.headers()["set-cookie"];
  expect(set).toMatch(/^__Host-trade_qa_demo=/);
  expect(set).toMatch(/; Secure/i);
  expect(set).toMatch(/; HttpOnly/i);
  expect(set).toMatch(/; SameSite=Lax/i);
  expect(set).not.toMatch(/Domain=|Expires=|Max-Age=|trade_web_session/i);
  const session = { ...headers, cookie: set.split(";")[0] };
  const profile = await request.get(url, { headers: session });
  expect(await profile.json()).toMatchObject({ display_name: "Demo tester", workspaces: [] });
  const forged = { ...headers, cookie: session.cookie + "x" };
  expect((await request.get(url, { headers: forged })).status()).toBe(401);
  expect((await request.get(base + "/dashboard", { headers: forged, maxRedirects: 0 })).status()).toBe(307);
  const dashboard = await request.get(base + "/dashboard", { headers: session, maxRedirects: 0 });
  expect(dashboard.status()).toBe(200);
  expect(await dashboard.text()).toContain("Verify the portfolio snapshot");
  const research = await request.get(base + "/research", { headers: session });
  expect(await research.text()).toContain("Pilot access required.");
  for (const [path, sampleContent] of [["", "US model bank"], ["/articles", "oecd-20261204"], ["/global-markets", "World Development Indicators"]]) {
    const response = await request.get(base + "/finance-research-plus" + path, { headers: session, maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain(sampleContent);
  }
  const approvals = await request.get(base + "/approvals", { headers: session, maxRedirects: 0 });
  expect(approvals.status()).toBe(200);
  expect(await approvals.text()).toContain("Check the cost of a 100-share order");
  expect((await request.get(base + "/api/paper-trades", { headers: session })).status()).toBe(401);
  const editor = await request.get(base + "/blog/write", { headers: session });
  expect(await editor.text()).toContain("Publishing is unavailable");
  expect((await request.get(base + "/api/v1/auth/session", { headers: session })).status()).toBe(404);
  const reviews = await request.get(base + "/workspaces/00000000-0000-0000-0000-000000000001/reviews",
    { headers: session, maxRedirects: 0 });
  expect(reviews.headers().location).toBe("/workspace");
  expect((await request.delete(url, { headers: { ...session, origin: "https://outside.invalid" } })).status()).toBe(403);
  const logout = await request.delete(url, { headers: session });
  expect(logout.status()).toBe(204);
  expect(logout.headers()["set-cookie"]).toMatch(/Max-Age=0/i);
});

async function withPreview(context: BrowserContext, run: (origin: string) => Promise<void>, individual = false) {
  // Keep the browser on loopback through every redirect, including the second tab's reload.
  const server = createServer((req, res) => {
    if (individual && req.url?.startsWith("/api/v1/auth/")) {
      if (req.headers.cookie?.includes("__Host-trade_qa_demo=")) return res.writeHead(403).end();
      if (req.url === "/api/v1/auth/session") return res.writeHead(401).end();
      if (req.url === "/api/v1/auth/methods") {
        return res.writeHead(200, {"Content-Type":"application/json"}).end(JSON.stringify({beta:true}));
      }
    }
    if (req.url === "/api/v1/auth/methods") return res.writeHead(503).end();
    const upstream = forward({
      hostname: "127.0.0.1", port: 13004, path: req.url, method: req.method,
      headers: { ...req.headers, host: headers.host, ...(req.headers.origin === origin ? { origin: headers.origin } : {}) },
    }, reply => {
      res.writeHead(reply.statusCode ?? 500, reply.headers);
      reply.pipe(res);
    });
    upstream.on("error", () => res.writeHead(502).end());
    req.pipe(upstream);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Expected an isolated TCP port");
  const origin = "http://127.0.0.1:" + address.port;
  await context.route("**/*", route=>new URL(route.request().url()).origin===origin ? route.continue() : route.abort());
  try {
    await run(origin);
  } finally {
    server.close();
    server.closeAllConnections();
  }
}

test("the QA form keeps both fields in the browser and signs out across tabs", async ({ page, context }) => {
  const writes: [string, string | null][] = [];
  context.on("request", req => {
    if (req.method() !== "GET") writes.push([req.method() + " " + new URL(req.url()).pathname, req.postData()]);
  });
  await withPreview(context, async origin => {
    await page.setViewportSize({ width: 360, height: 820 });
    await page.goto(origin + "/login?next=%2Fdashboard");
    const form = page.getByRole("form", { name: "QA test account" });
    await expect(form).toBeVisible();
    await expect(form.getByRole("button")).toHaveAccessibleDescription(/username and password stay in this browser.*session cookie/i);
    expect(await form.evaluate(f => Array.from(new FormData(f as HTMLFormElement).keys()))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await form.getByLabel("Username").fill("admin");
    await form.getByLabel("Password").fill("incorrect");
    await form.getByRole("button").click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Incorrect username or password.");
    expect(writes).toEqual([]);
    await form.getByLabel("Password").fill("admin");
    await form.getByRole("button").click();
    await expect(page).toHaveURL(origin + "/dashboard");
    await page.goto(origin + "/account");
    const links=page.getByRole("navigation",{name:"Quick links"});
    for(const name of ["Finance Research+", "Pending reviews", "Portfolio", "Transaction plans", "Paper trading"]) {
      await expect(links.getByRole("link",{name,exact:true})).toBeVisible();
    }
    for(const [name,path] of [["Finance Research+","/finance-research-plus"],["Pending reviews","/workspace?status=pending"],
        ["Portfolio","/dashboard"],["Transaction plans","/approvals"]]) {
      await links.getByRole("link",{name,exact:true}).click();
      await expect(page).toHaveURL(origin+path);
      await page.goBack();
      await expect(page).toHaveURL(origin+"/account");
    }
    let indexRequests=0;
    page.on("request",request=>{if(new URL(request.url()).pathname==="/api/market/indexes") indexRequests++;});
    await page.route("**/api/market/prices",route=>route.fulfill({json:{quotes:[]}}));
    await page.goto(origin+"/finance-research-plus/global-markets?view=exchanges");
    await expect(page.getByText(/Demo includes the Nasdaq Composite/)).toBeVisible();
    const refresh=page.getByRole("button",{name:"Refresh",exact:true}).first();
    await refresh.click();
    await expect(refresh).toBeEnabled();
    expect(indexRequests).toBe(0);
    await page.goto(origin+"/account");
    await links.getByRole("link",{name:"Paper trading"}).click();
    const panel=page.getByRole("complementary",{name:"Paper trading"});
    await panel.getByLabel("Quantity",{exact:true}).fill("2");
    await panel.getByLabel("Example price").fill("100");
    for(const action of ["Bid","Ask"]) {
      await panel.getByRole("button",{name:action,exact:true}).click();
      const limit=panel.getByLabel(action+" limit");
      await limit.fill(action==="Bid"?"99":"101");
      const simulate=panel.getByRole("button",{name:"Simulate "+action.toLowerCase(),exact:true});
      await simulate.click();
      await expect(panel.getByText(/Limit not reached/)).toBeVisible();
      await limit.fill(action==="Bid"?"10001":"0.001");
      await simulate.click();
      await expect(panel.getByText(/Use positive amounts/)).toBeVisible();
      await limit.fill("100");
      await simulate.click();
      await expect(panel.getByText(action==="Bid"?/Total \$200.20/:/Net proceeds \$199.80/)).toBeVisible();
    }
    const receipts=panel.getByRole("region",{name:"Demo order receipts"});
    await expect(receipts.locator("summary")).toHaveCount(6);
    for(const outcome of ["Unfilled","Rejected","Filled"]) {
      await expect(receipts.getByText(outcome,{exact:true})).toHaveCount(2);
    }
    await expect(panel.getByRole("button",{name:"Simulate ask"})).toBeDisabled();
    await page.goto(origin + "/charts");
    await expect(receipts.locator("summary")).toHaveCount(6);
    await page.goto(origin + "/account");
    await expect(page.getByText("QA workspace")).toBeVisible();
    const account = await context.newPage();
    await account.goto(origin + "/account");
    await expect(account.getByText("QA workspace")).toBeVisible();
    await account.getByRole("button", { name: "Sign out" }).click();
    await expect(account).toHaveURL(origin + "/login");
    await expect(page).toHaveURL(origin + "/login");
    await expect(account.getByRole("form", { name: "QA test account" })).toBeVisible();
    await expect(form).toBeVisible();
    expect(writes).toEqual([["POST /api/qa-demo", null], ["DELETE /api/qa-demo", null]]);
  });
});

test("individual sign-in clears an active demo before loading account methods and keeps the destination", async ({page, context}) => {
  await withPreview(context, async origin => {
    await page.goto(origin + "/login");
    await expect(page.getByRole("form", {name:"QA test account"})).toBeVisible();
    expect(await page.evaluate(async () => (await fetch("/api/qa-demo", {method:"POST"})).status)).toBe(200);
    expect(await page.evaluate(async () => (await fetch("/api/qa-demo")).status)).toBe(200);
    const peer = await context.newPage();
    await peer.goto(origin + "/login");
    await expect(peer).toHaveURL(origin + "/account");
    await expect(peer.getByText("QA workspace")).toBeVisible();
    const member = origin + "/login?member=1&next=%2Fdashboard";
    const removals: number[] = [];
    page.on("response", response => {
      if (response.url() === origin + "/api/qa-demo" && response.request().method() === "DELETE") {
        removals.push(response.status());
      }
    });
    await page.goto(member);
    await expect(page).toHaveURL(member);
    await expect(page.getByRole("form", {name:"Closed beta"})).toBeVisible();
    await expect(peer).toHaveURL(origin + "/login");
    await expect(page.getByRole("banner").getByRole("link", {name:"Portfolio"})).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("form", {name:"Closed beta"})).toBeVisible();
    expect(removals).toEqual([204]);
    await expect(page.getByRole("form", {name:"QA test account"})).toHaveCount(0);
    expect(await page.evaluate(async () => (await fetch("/api/qa-demo")).status)).toBe(401);
    await expect(page).toHaveURL(member);
  }, true);
});

test("account switch waits for successful demo removal before individual requests", async ({page,context}) => {
  await withPreview(context, async origin => {
    await page.goto(origin + "/login");
    expect(await page.evaluate(async () => (await fetch("/api/qa-demo", {method:"POST"})).status)).toBe(200);
    await page.goto(origin + "/account");
    const link = page.getByRole("link", {name:"Sign in with an individual account"});
    await expect(link).toHaveAttribute("href", "/login?member=1");
    const auth: string[] = [];
    page.on("request", request => {
      if (request.url().startsWith(origin + "/api/v1/auth/")) auth.push(request.url());
    });
    await page.route("**/api/qa-demo", route => route.fulfill({status:503}), {times:1});
    await link.click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("unavailable");
    expect(auth).toEqual([]);
    await page.getByRole("button", {name:"Retry"}).click();
    await expect(page.getByRole("form", {name:"Closed beta"})).toBeVisible();
    await expect(page).toHaveURL(origin + "/login?member=1");
  }, true);
});

test("standalone demo ticket covers all four modes without workspace writes",async ({page,context})=>{
  const requests:string[]=[];
  page.on("request",r=>{
    if(r.url().includes("/api/v1/workspaces/")) requests.push(r.method());
  });
  await withPreview(context,async origin=>{
    await page.setViewportSize({width:320,height:760});
    const login=await context.request.post(origin+"/api/qa-demo",{headers:{origin}});
    expect(login.status()).toBe(200);
    await page.goto(origin+"/charts");
    await expect(page.getByRole("region",{name:"Workspace review"})).toHaveCount(0);
    const group=page.getByRole("group",{name:"Try an example order"});
    await group.getByLabel("Quantity",{exact:true}).fill("2");
    await group.getByLabel("Example price").fill("100");
    for(const mode of ["Buy","Bid","Ask","Bot"]){
      const choice=group.getByRole("button",{name:mode,exact:true});
      await choice.click();
      await expect(choice).toHaveAttribute("aria-pressed","true");
      expect((await choice.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      if(mode!=="Buy") await group.locator('[name="limit"]').fill(mode==="Bid"?"99":"101");
      else await expect(group.locator('[name="limit"]')).toHaveCount(0);
      const action=group.getByRole("button",{name:mode==="Bot"?"Preview draft":"Simulate "+mode.toLowerCase()});
      await action.click();
      await expect(group.getByRole("status")).toContainText(mode==="Buy"?"Total $200.20":mode==="Bot"?"Bot draft only":"No simulated fill or fee");
      await expect(action).toBeDisabled();
      expect(await group.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    }
    await expect(page.getByRole("region",{name:"Demo order receipts"}).locator("summary")).toHaveCount(4);
    expect(requests).toEqual([]);
  });
});
