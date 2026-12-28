import { expect, type Page } from "@playwright/test";

export async function financeLogin(page: Page) {
  const origin = "http://127.0.0.1:13000";
  const response = await page.request.post(origin + "/api/v1/auth/test-admin", {
    headers: { Origin: origin }, data: { username: "admin", password: "admin" },
  });
  expect(response.ok()).toBeTruthy();
}
