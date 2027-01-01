import { financeLogin, installGoogleFixture } from "./finance-login";
import { test, expect } from "@playwright/test";

test("Google and CBT share one sign-in card on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.route("**/api/v1/auth/methods", route => route.fulfill({ json: { google: true, beta: true } }));
  await page.route("**/api/v1/auth/google/challenge", route => route.fulfill({ json: { client_id: "fixture", nonce: "test" } }));
  await page.route("https://accounts.google.com/gsi/client", route => route.fulfill({
    contentType: "application/javascript",
    body: `window.google = { accounts: { id: { initialize() {}, renderButton(el) {
      el.appendChild(document.createElement('button')).textContent = 'Google fixture';
    } } } };`,
  }));
  await page.goto("/login");
  const card = page.getByRole("region", { name: "Sign-in options" });
  await expect(card.getByRole("button", { name: "Google fixture" })).toBeVisible();
  await expect(card.getByLabel("Invite code")).toBeEditable();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("closed beta remains available when Google cannot load", async ({ page }) => {
  await page.route("**/api/v1/auth/methods", route => route.fulfill({ json: { google: true, beta: true } }));
  await page.route("**/api/v1/auth/google/challenge", route => route.fulfill({ json: { client_id: "fixture", nonce: "test" } }));
  await page.route("https://accounts.google.com/gsi/client", route => route.abort());
  await page.goto("/login");
  const options = page.getByRole("region", { name: "Sign-in options" });
  await expect(options.getByRole("heading", { name: "Continue with Google" })).toBeVisible();
  await expect(options.getByRole("form", { name: "Closed beta" })).toBeVisible();
  await expect(page.getByText(/Google sign-in button could not load/)).toBeVisible();
  await expect(page.getByLabel("Invite code")).toBeEditable();
  await expect(page.getByRole("button", { name: "Open test workspace" })).toBeEnabled();
  await expect(page.getByRole("form", {name: "Local test account"})).toHaveCount(0);
});

test("a Google user creates one workspace, signs out, and returns to it", async ({ page }) => {
  await installGoogleFixture(page, "fixture-user");
  const nav = page.getByRole("navigation", { name: "Workspace" });
  await page.goto("/");
  await expect(nav.getByRole("link", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Transaction plans|Portfolio|Account/i })).toHaveCount(0);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
  const google = page.getByRole("button", { name: "Use test Google account" });
  await google.click();
  await expect(page.getByText("Signed in as", { exact: false })).toBeVisible();
  await expect(page.locator("form")).toHaveCount(0);
  await page.getByRole("button", { name: "Set up workspace" }).click();
  await page.getByLabel("Your name").fill("Sam");
  await expect(page.getByRole("navigation", { name: "Quick links" })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: "Portfolio" })).toHaveCount(0);
  await page.getByLabel("Workspace name").fill("Magnolia Research");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Verify the portfolio snapshot" })).toBeVisible();
  await expect(page.getByText("USD 15,000.00", { exact: true })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Sign in" })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: "Transaction plans" })).toBeVisible();
  const otherTab = await page.context().newPage();
  await otherTab.goto("/approvals");
  await expect(otherTab.getByRole("heading", { name: "Check the cost of a 100-share order" })).toBeVisible();
  await expect(otherTab.getByText("USD 7.00", { exact: true })).toBeVisible();
  await nav.getByRole("link", { name: "Account" }).click();
  await expect(page.getByText("Magnolia Research", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Welcome, Sam" })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(google).toBeVisible();
  await expect(otherTab).toHaveURL(/\/login\?next=%2Fapprovals/);
  await otherTab.close();
  // Both tabs requested a browser-scoped Google nonce after logout.
  // Start a fresh challenge after closing the second login page.
  await page.reload();
  expect((await page.request.get("/api/v1/auth/session")).status()).toBe(401);
  await google.click();
  await expect(page.getByText("Magnolia Research", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Workspace name")).toHaveCount(0);
});

test("private deep links require a session and public responses omit private briefs", async ({ request }) => {
  const home = await request.get("/");
  expect(await home.text()).not.toContain("Verify the portfolio snapshot");
  for (const [path, destination] of [
    ["/account", "/login"],
    ["/dashboard", "/login?next=%2Fdashboard"],
    ["/approvals", "/login?next=%2Fapprovals"],
  ]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toBe(destination);
    expect(await response.text()).not.toContain("Verify the portfolio snapshot");
  }
  expect((await request.get("/research")).status()).toBe(200);
  expect((await request.get("/workspace")).status()).toBe(200);
});

test("the local admin logs in without Google and returns to the same owned workspace", async ({ page }) => {
  await page.goto("/approvals");
  const form = page.getByRole("form", { name: "Local test account" });
  const login = form.getByRole("button", { name: "Sign in to test workspace" });
  await form.getByLabel("Username").fill("admin");
  await form.getByLabel("Password").fill("wrong");
  await login.click();
  await expect(page.getByText("Incorrect username or password.")).toBeVisible();
  await form.getByLabel("Password").fill("admin");
  await login.click();
  await expect(page).toHaveURL(/\/account\?next=%2Fapprovals$/);
  await expect(page.getByText(/Personal access is required/)).toBeVisible();
  const demo = page.locator("header nav").getByRole("link", { name: "Review demo", exact: true });
  await expect(demo).toHaveCount(0);
  await page.getByRole("link", { name: "Account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Welcome, Test Admin" })).toBeVisible();
  const session = await (await page.request.get("/api/v1/auth/session")).json();
  expect(session.workspaces).toEqual([{ workspace_id: expect.any(String), name: "Admin test workspace", role: "owner" }]);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(login).toBeVisible();
  const guest = await page.context().newPage();
  await guest.goto("/");
  await expect(guest.locator("header nav").getByRole("link", { name: "Review demo", exact: true })).toBeVisible();
  await guest.close();
  expect((await page.request.get("/api/v1/auth/session")).status()).toBe(401);
  await form.getByLabel("Username").fill("admin");
  await form.getByLabel("Password").fill("admin");
  await login.click();
  await expect(page.getByText("Admin test workspace", { exact: true })).toBeVisible();
  expect((await (await page.request.get("/api/v1/auth/session")).json()).workspaces).toEqual(session.workspaces);
});

test("account quick links support narrow screens and keyboard navigation", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await financeLogin(page);
  await page.goto("/account");
  const shortcuts = page.getByRole("navigation", { name: "Quick links" });
  await expect(shortcuts).toBeVisible();
  const pending = shortcuts.getByRole("link", { name: "Pending reviews" });
  await expect(pending).toHaveAttribute("href", /^\/workspaces\/[^/]+\/reviews\?status=pending$/);
  const finance = shortcuts.getByRole("link", { name: "Finance Research+" });
  const hasFinance = await page.locator("header nav").getByRole("link", { name: "Finance Research+" }).count();
  await expect(finance).toHaveCount(hasFinance);
  await expect(shortcuts.getByRole("link")).toHaveCount(7 + hasFinance);
  const reviews = page.getByRole("link", { name: "Review plans for Member workspace" });
  await expect(reviews).toHaveAttribute("href", /^\/workspaces\/[^/]+\/reviews$/);
  expect((await reviews.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await page.getByRole("link", { name: "Skip to content" }).focus();
  await page.keyboard.press("Enter");
  for (const [label, path] of [
    ...(hasFinance ? [["Finance Research+", "/finance-research-plus"]] : []),
    ["Pending reviews", (await pending.getAttribute("href"))!],
    ["Portfolio", "/dashboard"], ["Transaction plans", "/approvals"],
    ["AI research", "/research"], ["Public review demo", "/workspace"],
    ["API tester", "/api-tester"], ["Overview", "/"],
  ]) {
    const link = shortcuts.getByRole("link", { name: label, exact: true });
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    await expect(link).toHaveAttribute("href", path);
    expect(await link.evaluate(el => getComputedStyle(el).outlineStyle)).not.toBe("none");
    expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/");
  await page.goto("/account");
  await reviews.press("Enter");
  await expect(page.getByRole("heading",{level:1})).toHaveText("Review queue");
  const status = page.getByRole("navigation", {name:"Review status"});
  await status.getByRole("link",{name:"Decided plans"}).press("Enter");
  await expect(page.getByRole("heading",{level:1})).toHaveText("Decided plans");
  await expect(status.getByRole("link",{name:"Decided plans"})).toHaveAttribute("aria-current","page");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("an ungranted Google user cannot unlock member routes by completing setup", async ({page}) => {
  await financeLogin(page, "fixture-no-grant");
  const setup = await page.request.post("/api/v1/auth/onboarding", {
    headers: { Origin: "http://127.0.0.1:13000" },
    data: {display_name: "Guest", workspace_name: "Private sample"},
  });
  expect(setup.ok()).toBeTruthy();
  const session = await (await page.request.get("/api/v1/auth/session")).json();
  expect(session.grant_expires).toBeNull();
  const protectedPages = [
    "/dashboard", "/dashboard/sample", "/dashboard/sample/source", "/approvals", "/approvals/estimate",
    "/workspaces/" + session.workspaces[0].workspace_id + "/reviews",
  ];
  if (process.env.FINANCE_RESEARCH_PILOT === "1") {
    const root = "/finance-research-plus";
    protectedPages.push(root, root + "/articles", root + "/articles/fomc-20240918", root + "/global-markets");
  }
  for (const path of protectedPages) {
    const reply = await page.request.get(path, {maxRedirects:0});
    expect(reply.status()).toBe(307);
    expect(reply.headers().location).toContain("/account");
  }
  const plans = "/api/v1/workspaces/" + session.workspaces[0].workspace_id + "/plans";
  expect((await page.request.get(plans)).status()).toBe(403);
  await page.goto("/dashboard");
  await expect(page.getByText(/Personal access is required/)).toBeVisible();
  await expect(page.getByRole("link", {name:"Portfolio", exact:true})).toHaveCount(0);
});

test("demo is off by default and cannot create a sample session", async ({ request }) => {
  const response = await request.post("/api/qa-demo");
  expect(response.status()).toBe(404);
  expect(response.headers()["set-cookie"]).toBeUndefined();
});

for (const subject of ["fixture-reviewer", "fixture-pilot"]) {
  test(subject + " needs workspace membership independently of the personal grant", async ({ page }) => {
    await financeLogin(page, subject);
    const workspace = "00000000-0000-4000-8000-000000000002";
    for (const path of ["/dashboard", "/approvals"]) {
      expect((await page.request.get(path, { maxRedirects: 0 })).status()).toBe(200);
    }
    const expected = subject === "fixture-reviewer" ? 200 : 404;
    for (const path of ["/workspaces/" + workspace + "/reviews?status=pending",
                        "/api/v1/workspaces/" + workspace + "/plans"]) {
      expect((await page.request.get(path, { maxRedirects: 0 })).status(), path).toBe(expected);
    }
  });
}
