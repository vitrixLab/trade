import { test, expect } from "@playwright/test";

test("the callback reports a cancelled Google sign-in", async ({ page }) => {
  await page.goto("/login/callback?error=access_denied");
  await expect(page.locator("main").getByRole("alert")).toContainText("cancelled Google sign-in");
  await expect(page.getByRole("link", { name: "Try signing in again" })).toHaveAttribute("href", "/login");
});

test("the callback acknowledges the returned authorization code", async ({ page }) => {
  await page.goto("/login/callback?code=one-time-code&state=one-time-state");
  await expect(page.getByRole("heading", { name: "Google authorization response received" })).toBeVisible();
});

test("the callback explains when no Google response is present", async ({ page }) => {
  await page.goto("/login/callback");
  await expect(page.locator("main").getByRole("alert")).toContainText("No Google sign-in response");
});
