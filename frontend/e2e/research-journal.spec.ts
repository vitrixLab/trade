import { expect, test } from "@playwright/test";

test("local paper runs and comments stay in the tab and separate from the paid API", async ({ page }) => {
  const calls: string[] = [];
  await page.route("**/api/paper-trades**", route => {
    calls.push(route.request().url());
    return route.abort();
  });
  await page.goto("/research");
  const journal = page.getByRole("region", { name: "Paper Trade Journal" });
  await expect(journal.getByText("Local demo")).toBeVisible();
  await journal.getByRole("button", { name: "Run or reuse" }).click();
  const result = page.getByRole("dialog");
  await expect(result.getByText("+$0.099", { exact: true })).toBeVisible();
  await result.getByRole("button", { name: "Comment" }).click();
  await result.getByLabel("Private comment").fill("Check fee assumptions");
  await result.getByRole("button", { name: "Add comment" }).click();
  await expect(result.getByText("Check fee assumptions")).toBeVisible();
  await page.keyboard.press("Escape");
  page.once("dialog", prompt => prompt.accept());
  await journal.getByRole("button", { name: "Generate fresh" }).click();
  await expect(result).toBeVisible();
  await expect(result.getByText("Check fee assumptions")).toHaveCount(0);
  await result.getByRole("button", { name: "Close analysis" }).click();
  await page.reload();
  await journal.getByRole("button", { name: "Saved runs" }).click();
  await journal.getByRole("button", { name: /BTC\/USD closes/ }).click();
  await expect(result.getByText("Check fee assumptions")).toBeVisible();
  await result.getByRole("button", { name: "Delete comment 1" }).click();
  await expect(result.getByText("Check fee assumptions")).toHaveCount(0);
  expect(calls).toEqual([]);
});
