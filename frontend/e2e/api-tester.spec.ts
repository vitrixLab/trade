import { expect, test } from "@playwright/test";

for (const path of ["/", "/workspace"]) {
  test(`Gold opens evidence and the API tester stays separate from ${path}`, async ({ page }) => {
    await page.goto(path);
    const nav = page.getByRole("navigation", { name: "Quick links" });
    await expect(nav.getByRole("link", { name: "API tester" })).toHaveAttribute("href", "/api-tester");
    for (const anchor of await nav.locator('a[href^="#"]').all()) {
      const destination = await anchor.getAttribute("href");
      await anchor.focus();
      await page.keyboard.press("Enter");
      await expect(page.locator(destination!)).toBeFocused();
    }
    const scenarioLink = page.getByRole("link", { name: "Gold paper scenario" });

    await expect(scenarioLink).toHaveAttribute("href", "/evidence/usgold");
    await expect(page.locator('a[href*="usgold-paper.sample.json"]')).toHaveCount(0);
    await scenarioLink.click();
    await expect(page).toHaveURL("/evidence/usgold");
    await page.goto(path);
    await nav.getByRole("link", { name: "API tester" }).click();
    await expect(page).toHaveURL("/api-tester");
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(page.locator("output")).toContainText("200");
    expect(JSON.parse(await page.locator("pre").innerText())).toBeTruthy();
  });
}

test("a guest can render the API tester", async ({ page }) => {
  await page.goto("/api-tester");

  await expect(page.getByRole("heading", { name: "API tester" })).toBeVisible();
  await expect(page.getByLabel("Endpoint")).toHaveValue("/api/market/collection");
  await expect(page.getByRole("main")).not.toContainText("health");
  await expect(page.locator("output")).toHaveCount(0);
});

test("OpenRouter checks are manual and never render key metadata", async ({ page }) => {
  const requests: string[] = [];
  await page.route("**/api/v1/health", route => { requests.push("health"); return route.abort(); });
  await page.route("https://openrouter.ai/api/v1/key", async route => {
    const req = route.request();
    requests.push(req.headers().authorization);
    expect(req.method()).toBe("GET");
    expect(req.headers().referer).toBeUndefined();
    await route.fulfill({json:{data:{label:"dummy-secret"}}, headers:{"access-control-allow-origin":"*"}});
  });
  await page.goto("/api-tester");
  await page.getByRole("button", {name:"OpenRouter"}).click();
  const key = page.getByLabel("API key", {exact:true});
  await key.fill("dummy-secret");
  expect(requests).toEqual([]);
  await page.getByRole("button",{name:"Test key"}).click();
  await expect(page.locator("output")).toContainText("200");
  expect(requests).toEqual(["Bearer dummy-secret"]);
  await expect(key).toHaveValue("");
  await expect(page.locator("body")).not.toContainText("dummy-secret");
  await expect(page.locator("pre")).toHaveCount(0);
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toContain("dummy-secret");
});

test("custom API validates the destination and clears the key on edits", async ({page}) => {
  await page.goto("/api-tester");
  await page.getByRole("button", {name:"Custom API"}).click();
  const endpoint = page.getByLabel("Endpoint");
  await page.getByLabel("Authentication").selectOption("X-API-Key");
  const key = page.getByLabel("API key", {exact:true});
  for (const invalid of ["http://example.test/", "https://example.test/?api_key=bad", "https://user@example.test"]) {
    await endpoint.fill(invalid);
    await expect(key).toBeDisabled();
  }
  await endpoint.fill("https://example.test/read");
  await key.fill("dummy-first");
  await endpoint.fill("https://example.test/other");
  await expect(key).toHaveValue("");
  await key.fill("dummy-second");
  let received = "";
  await page.route("https://example.test/other", async route => {
    received = route.request().headers()["x-api-key"];
    await route.fulfill({status:401,body:"dummy-second",headers:{"access-control-allow-origin":"*"}});
  });
  page.once("dialog", async prompt => {
    expect(prompt.message()).toContain("https://example.test");
    await prompt.accept();
  });
  await page.getByRole("button",{name:"Test key"}).click();
  await expect(page.locator("output")).toContainText("401");
  expect(received).toBe("dummy-second");
  await expect(page.locator("body")).not.toContainText("dummy-second");
});

test("keyboard retries keep focus and long response headers reflow", async ({ page }) => {
  const header = "x-" + "trace".repeat(30);
  await page.route("**/api/market/collection", route => route.fulfill({
    status: 503, headers: { [header]: "a".repeat(300) }, body: "Unavailable",
  }));
  await page.goto("/api-tester");
  await page.getByRole("button", {name:"Send request"}).click();
  await page.getByText("Response headers").click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("returned an error");
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(page.getByText(header)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }

  const run = page.getByRole("button", { name: "Send request" });
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/market/collection", async route => {
    await gate;
    await route.fulfill({ status: 200, body: "OK" });
  });
  try {
    await run.press("Enter");
    await expect(run).toBeDisabled();
    await expect(run).toBeFocused();
    await expect(page.getByText("Sending request…")).toBeVisible();
  } finally {
    release();
  }
  await expect(run).toBeEnabled();
  await expect(run).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("region", { name: "Response body" })).toBeFocused();
});

test("sample requests use the fixed market data path and render response data as text", async ({ page }) => {
  let requestUrl = "";
  let requestMethod = "";
  await page.route("**/api/market/collection", async route => {
    requestUrl = route.request().url();
    requestMethod = route.request().method();
    await route.fulfill({
      status: 200,
      headers: { "content-type": "application/json", "x-test-header": "visible" },
      body: '{"message":"<script>alert(1)</script>"}',
    });
  });
  await page.goto("/api-tester");
  await page.getByRole("button", { name: "Send request" }).click();

  expect(new URL(requestUrl).origin).toBe(new URL(page.url()).origin);
  expect(new URL(requestUrl).pathname).toBe("/api/market/collection");
  expect(requestMethod).toBe("GET");
  await expect(page.locator("output")).toContainText("200");
  await page.getByText("Response headers").click();
  await expect(page.getByText("x-test-header", { exact: true })).toBeVisible();
  await expect(page.locator("pre")).toContainText("<script>alert(1)</script>");
  await expect(page.locator("pre script")).toHaveCount(0);
});

test("anonymous API requests expose no credentials", async ({ page, context }) => {
  await context.addCookies([{
    name: "test-secret",
    value: "not-for-the-api",
    url: "http://127.0.0.1:13000",
  }]);

  let requestHeaders: Record<string, string> = {};
  await page.route("**/api/market/collection", async route => {
    requestHeaders = route.request().headers();
    await route.fulfill({ status: 200, body: '{"status":"ok"}' });
  });
  await page.goto("/api-tester");
  await page.getByRole("button", { name: "Send request" }).click();

  expect(requestHeaders).not.toHaveProperty("authorization");
  expect(requestHeaders).not.toHaveProperty("cookie");
  await expect(page.locator("body")).not.toContainText("not-for-the-api");
});
