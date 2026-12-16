import { expect, test } from "@playwright/test";

test("the Gold paper scenario opens the internal API tester, not the raw JSON fixture", async ({ page }) => {
  await page.goto("/workspace");
  const scenarioLink = page.getByRole("link", { name: "Gold paper scenario" });

  await expect(scenarioLink).toHaveAttribute("href", "/api-tester");
  await expect(page.locator('a[href*="usgold-paper.sample.json"]')).toHaveCount(0);
});

test("a guest can render the API tester", async ({ page }) => {
  await page.goto("/api-tester");

  await expect(page.getByRole("heading", { name: "API tester" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Guest access" })).toBeVisible();
  await expect(page.getByText("GET /api/v1/health")).toBeVisible();
});

test("guest access is limited to the anonymous read-only health endpoint", async ({ page }) => {
  await page.goto("/api-tester");

  await expect(page.getByRole("button", { name: "Run anonymous GET request" })).toBeVisible();
  await expect(page.locator("input, select, textarea")).toHaveCount(0);
  await expect(page.getByText(/POST|PUT|PATCH|DELETE/)).toHaveCount(0);
});

test("requests use only the fixed same-origin health path and render response data as text", async ({ page }) => {
  let requestUrl = "";
  let requestMethod = "";
  await page.route("**/api/v1/health", async route => {
    requestUrl = route.request().url();
    requestMethod = route.request().method();
    await route.fulfill({
      status: 200,
      headers: { "content-type": "application/json", "x-test-header": "visible" },
      body: '{"message":"<script>alert(1)</script>"}',
    });
  });
  await page.goto("/api-tester");
  await page.getByRole("button", { name: "Run anonymous GET request" }).click();

  expect(new URL(requestUrl).origin).toBe(new URL(page.url()).origin);
  expect(new URL(requestUrl).pathname).toBe("/api/v1/health");
  expect(requestMethod).toBe("GET");
  await expect(page.getByText(/Status: 200/)).toBeVisible();
  await expect(page.getByText("x-test-header", { exact: true })).toBeVisible();
  await expect(page.locator("pre")).toHaveText('{"message":"<script>alert(1)</script>"}');
  await expect(page.locator("pre script")).toHaveCount(0);
});

test("anonymous API requests expose no credentials", async ({ page, context }) => {
  await context.addCookies([{
    name: "test-secret",
    value: "not-for-the-api",
    url: "http://127.0.0.1:13000",
  }]);

  let requestHeaders: Record<string, string> = {};
  await page.route("**/api/v1/health", async route => {
    requestHeaders = route.request().headers();
    await route.fulfill({ status: 200, body: '{"status":"ok"}' });
  });
  await page.goto("/api-tester");
  await page.getByRole("button", { name: "Run anonymous GET request" }).click();

  expect(requestHeaders).not.toHaveProperty("authorization");
  expect(requestHeaders).not.toHaveProperty("cookie");
  await expect(page.locator("body")).not.toContainText("not-for-the-api");
});

test("user and subscriber access remain unavailable pending a product-security decision", async ({ page }) => {
  await page.goto("/api-tester");

  await expect(page.getByText("User", { exact: true }).locator("..")).toContainText(
    "Unavailable — pending product-security decision.",
  );
  await expect(page.getByText("Subscriber", { exact: true }).locator("..")).toContainText(
    "Unavailable — pending product-security decision.",
  );
});
