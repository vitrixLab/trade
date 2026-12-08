import { test, expect } from "@playwright/test";

test("the redirect sign-in page offers the Google button", async ({ page }) => {
  await page.goto("/login/google");
  await expect(page.getByRole("heading", { name: "Sign in to Trade Analysis" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
});

test("the callback reports a cancelled Google sign-in", async ({ page }) => {
  await page.goto("/login/callback?error=access_denied");
  await expect(page.getByRole("alert")).toContainText("cancelled Google sign-in");
  await expect(page.getByRole("link", { name: "Try Google sign-in again" })).toHaveAttribute("href", "/login/google");
});

test("the callback acknowledges the returned authorization code", async ({ page }) => {
  await page.goto("/login/callback?code=one-time-code&state=one-time-state");
  await expect(page.getByRole("heading", { name: "Google sign-in received" })).toBeVisible();
});

test("the callback explains when no Google response is present", async ({ page }) => {
  await page.goto("/login/callback");
  await expect(page.getByRole("alert")).toContainText("No Google sign-in response");
});
