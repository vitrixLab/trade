import { expect, test } from "@playwright/test";

test("workspace navigation aligns with the feed across breakpoints", async ({ page }) => {
  await page.goto("/workspace");
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1600, 1200, 961, 960, 768, 760, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const edges = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const nav = box(".masthead-inner");
      const feed = box("main > .feed-stream");
      const rail = box("main > .feed-rail");
      return {
        brand: box(".masthead .wordmark").left, rail: rail.left,
        navStart: nav.left, navEnd: nav.right, feedEnd: feed.right,
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    expect(edges.brand).toBeCloseTo(edges.rail);
    expect(edges.navStart).toBeCloseTo(edges.rail);
    expect(edges.navEnd).toBeCloseTo(edges.feedEnd);
    expect(edges.overflow).toBe(false);
  }
});

test("workspace shares the selected sample without copying the reviewer draft", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", {
    value: { writeText: async (value: string) => sessionStorage.setItem("copied-link", value) },
  }));
  await page.goto("/workspace?status=pending&plan=spot-gold");
  await page.getByLabel("Reason for decision").fill("Private reviewer draft");
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("copied-link")))
    .toBe(new URL("/workspace?status=all&plan=spot-gold#plan-detail", page.url()).href);
  await page.getByRole("link", { name: "History", exact: true }).click();
  await expect(page.getByRole("region", { name: "Plan history" })).toBeFocused();
});

test("a plan moves from analyst submission to a reasoned decision in one demo tab", async ({ page, context }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Open review queue" }).click();
  await expect(page.getByRole("heading", { name: "Spot gold quote review" })).toBeVisible();

  const filters = page.getByRole("navigation", { name: "Filter plans" });
  await filters.getByRole("link", { name: /Drafts/ }).click();
  await expect(page.getByRole("heading", { name: "Nasdaq futures replay" })).toBeVisible();
  await expect(page.getByLabel("Analyst note")).toHaveAccessibleDescription(/Required.*0 of 600/);
  await page.getByLabel("Analyst note").fill("Please verify the closing level against the replay bar.");
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page).toHaveURL(/status=pending&plan=nasdaq-replay/);
  const record = page.getByRole("button", { name: "Record decision" });
  await expect(record).toBeDisabled();
  await page.getByLabel("Reject", { exact: true }).check();
  await page.getByLabel("Reason for decision").fill("We need a second bar before extending this scenario.");
  await record.click();
  await expect(page).toHaveURL(/status=decided&plan=nasdaq-replay/);
  await page.reload();

  const history = page.getByRole("region", { name: "Plan history" });
  await expect(history.getByText("Please verify the closing level against the replay bar.")).toBeVisible();
  await expect(history.getByText("Rejected", { exact: true })).toBeVisible();
  await expect(history.getByText("We need a second bar before extending this scenario.")).toBeVisible();
  await expect(history.locator("time")).toHaveCount(2);
  await expect(record).toHaveCount(0);

  const otherTab = await context.newPage();
  await otherTab.goto("/workspace?status=draft");
  await expect(otherTab.getByLabel("Analyst note")).toBeVisible();
  await otherTab.close();
  await page.getByRole("button", { name: "Reset demo" }).click();
  await expect(filters.getByRole("link", { name: "Drafts 1" })).toBeVisible();
});

test("the team workspace is reachable on a phone and shows dated evidence", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.getByRole("link", { name: "Review demo", exact: true }).click();
  await page.getByRole("link", { name: /MGC Micro Gold bar check/ }).click();
  const detail = page.getByRole("article", { name: "Micro Gold bar check" });
  await expect(detail.getByRole("link", { name: "Futures replay bars" })).toHaveAttribute("href", "/evidence/mgc");
  await expect(detail.locator('time[datetime="2025-12-02T15:01:00Z"]')).toBeVisible();
  await expect(detail.getByText("Approved", { exact: true }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
