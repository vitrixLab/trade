import { financeLogin, installGoogleFixture } from "./finance-login";
import { expect, test, type Page } from "@playwright/test";

function reviewToggle(page: Page) {
  return page.getByRole("button", { name: "Mark as reviewed", exact: true });
}

async function signInToDashboard(page: Page) {
  await financeLogin(page);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
}

test("the portfolio dashboard labels sample provenance and keeps review status local", async ({ page }) => {
  await signInToDashboard(page);

  await expect(page.getByRole("heading", { level: 1, name: "Verify the portfolio snapshot" })).toBeVisible();
  const status = page.getByRole("list", { name: "Snapshot status" });
  await expect(status.getByText("Illustrative sample", { exact: true })).toBeVisible();
  await expect(status.getByText("User-reported", { exact: true })).toBeVisible();
  await expect(status.getByText("Market value unknown", { exact: true })).toBeVisible();
  const summary = page.getByRole("region", { name: "Snapshot summary" }).getByRole("listitem");
  await expect(summary).toHaveCount(3);
  for (const card of await summary.all()) {
    await expect(card).toHaveCSS("background-color", "rgb(247, 252, 248)");
    await expect(card).toHaveCSS("background-image", /radial-gradient.*radial-gradient/);
  }
  await expect(page.getByText("No dated market price is attached to this snapshot.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "What needs checking" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Source and gaps" })).toBeVisible();
  await expect(page.getByText("Sample boundary.")).toBeVisible();

  const source = page.getByRole("link", { name: /Sample portfolio snapshot/ });
  await expect(source).toHaveAttribute("href", "/dashboard/sample");

  const review = reviewToggle(page);
  await expect(review).toHaveAttribute("aria-pressed", "false");
  await review.click();
  await expect(reviewToggle(page)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Snapshot marked as reviewed in this browser.")).toBeAttached();
  await page.reload();
  await expect(reviewToggle(page)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Saved on this browser only", { exact: false })).toBeVisible();
});

for (const failure of ["quota exceeded", "storage denied"]) {
  test(`dashboard and overview share temporary reviews with ${failure}`, async ({ page }) => {
    await page.route("**/api/market/prices", route => route.fulfill({ status: 503, json: {} }));
    await signInToDashboard(page);
    await page.evaluate(reason => {
      if (reason === "storage denied") {
        Object.defineProperty(window, "localStorage", {
          get() { throw new DOMException("Blocked", "SecurityError"); },
        });
      } else {
        const setItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
          if (this === localStorage && key.startsWith("trade-analysis:reviewed:")) {
            throw new DOMException("Full", "QuotaExceededError");
          }
          setItem.call(this, key, value);
        };
      }
    }, failure);

    const overview = page.getByRole("link", { name: "Back to overview" });
    const list = page.getByRole("region", { name: "Review list" });
    const portfolio = list.getByRole("link", { name: /Portfolio/ });
    await reviewToggle(page).click();
    await expect(reviewToggle(page)).toHaveAttribute("aria-pressed", "true");
    await overview.click();
    await expect(portfolio.getByText("Reviewed", { exact: true })).toBeVisible();
    await expect(list.getByText("2 to review")).toBeVisible();

    await portfolio.click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText(/until you reload this tab/)).toBeVisible();
    await reviewToggle(page).click();
    await expect(page.getByText("Not reviewed", { exact: true })).toBeVisible();
    await overview.click();
    await expect(list.getByText("3 to review")).toBeVisible();
    await expect(portfolio.getByText("Reviewed", { exact: true })).toHaveCount(0);
  });
}

test("review announcements follow changes from another tab and repeat after a clear", async ({ page, context }) => {
  await signInToDashboard(page);
  const other = await context.newPage();
  await other.goto("/dashboard");
  const status = page.getByRole("main").getByRole("status");
  const mark = reviewToggle(page);
  const otherToggle = reviewToggle(other);
  await expect(otherToggle).toHaveAttribute("aria-pressed", "false");
  await mark.click();
  await expect(status).toHaveText("Snapshot marked as reviewed in this browser.");
  await expect(otherToggle).toHaveAttribute("aria-pressed", "true");
  await otherToggle.click();
  await expect(mark).toHaveAttribute("aria-pressed", "false");
  await expect(status).toHaveText("Snapshot review marker cleared in this browser.");
  await mark.click();
  await expect(status).toHaveText("Snapshot marked as reviewed in this browser.");
  await expect(otherToggle).toHaveAttribute("aria-pressed", "true");
  await other.close();
});

test("a saved review stays pending until the browser can read the marker", async ({ page }) => {
  await signInToDashboard(page);
  await reviewToggle(page).click();
  const toggle = reviewToggle(page);
  await expect(toggle).toHaveAttribute("aria-pressed", "true");

  let resume!: () => void;
  const scripts = new Promise<void>(resolve => { resume = resolve; });
  await page.route("**/_next/static/**/*.js*", async route => {
    await scripts;
    await route.continue();
  });
  const summary = page.getByRole("region", { name: "Snapshot summary" });
  try {
    await page.reload({ waitUntil: "commit" });
    await expect(summary.getByText("Checking…", { exact: true })).toBeVisible();
    await expect(summary).not.toContainText("Not reviewed");
    const pending = page.getByRole("button", { name: "Checking review…" });
    await expect(pending).toBeDisabled();
    await expect(pending).not.toHaveAttribute("aria-pressed");
  } finally {
    resume();
  }
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(summary.getByText("Reviewed", { exact: true })).toBeVisible();
});

test("the portfolio dashboard reflows at 320px and keeps a 44px review action", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await signInToDashboard(page);

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const button = reviewToggle(page);
  const box = await button.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
});

test("the portfolio dashboard supports keyboard review, 390px reflow and a same-tab sample link", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signInToDashboard(page);

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(page.getByRole("link", { name: "Sample portfolio snapshot" })).not.toHaveAttribute("target", "_blank");

  const review = reviewToggle(page);
  for (let step = 0; step < 30; step += 1) {
    if (await review.evaluate(element => element === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(review).toBeFocused();
  const outline = await review.evaluate(element => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
  });
  expect(outline.style).not.toBe("none");
  expect(outline.width).toBeGreaterThanOrEqual(2);

  await page.keyboard.press("Enter");
  await expect(review).toHaveAttribute("aria-pressed", "true");
  await expect(review).toHaveAccessibleDescription("Press again to clear the marker.");
  await expect(review).toBeFocused();
  await page.keyboard.press("Space");
  await expect(review).toHaveAttribute("aria-pressed", "false");
  await expect(review).toBeFocused();
  await expect(page.getByRole("main").getByRole("status")).toContainText("marker cleared");
});

test("the mobile title keeps its line count when Instrument Serif loads", async ({ page, browser }) => {
  await signInToDashboard(page);
  // Reuse the session without carrying over fonts cached during sign-in.
  const cold = await browser.newPage({
    storageState: await page.context().storageState(),
    viewport: { width: 390, height: 844 },
  });
  let release!: () => void;
  const fonts = new Promise<void>(resolve => { release = resolve; });
  await cold.route("**/*.woff*", async route => {
    await fonts;
    await route.continue();
  });
  const title = cold.getByRole("heading", { level: 1 });
  const measure = () => title.evaluate(element => ({
    fontStatus: Array.from(document.fonts).find(face =>
      face.family.includes("Instrument Serif") && face.style === "normal"
    )?.status,
    height: element.getBoundingClientRect().height,
    lineHeight: parseFloat(getComputedStyle(element).lineHeight),
  }));
  try {
    await cold.goto(page.url(), { waitUntil: "domcontentloaded" });
    await expect(title).toBeVisible();
    const fallback = await measure();
    // WebKit can report "error" while a font request is held.
    expect(["loading", "error"]).toContain(fallback.fontStatus);
    expect(fallback.height).toBeCloseTo(2 * fallback.lineHeight, 0);
    release();
    await expect.poll(measure).toMatchObject({ fontStatus: "loaded", height: fallback.height });
  } finally {
    release();
    await cold.close();
  }
});

test("sample portfolio stays protected and opens in the dashboard tab", async ({page}) => {
  // Use the challenge on the login page instead of issuing a competing API challenge.
  await installGoogleFixture(page);
  await page.goto("/dashboard/sample");
  await expect(page).toHaveURL(/login\?next=%2Fdashboard%2Fsample$/);
  await page.getByRole("button", {name:"Use test Google account"}).click();
  await expect(page).toHaveURL("/dashboard/sample");
  await page.getByRole("link",{name:"Back to portfolio"}).click();
  await expect(page).toHaveURL("/dashboard");
  await page.setViewportSize({width:360,height:800});
  await page.getByRole("link",{name:"Sample portfolio snapshot"}).click();
  await expect(page).toHaveURL("/dashboard/sample");
  await expect(page.getByText("USD 15,000.00")).toBeVisible();
  await expect(page.getByText("Unknown", {exact:true})).toHaveCount(3);
  const balance = page.locator("dl").filter({hasText:"Cash balance"});
  const position = page.locator("section").filter({hasText:"DEMO position"});
  await expect(balance).toHaveCSS("background-color", "rgb(41, 67, 56)");
  await expect(position).toHaveCSS("background-color", "rgb(255, 254, 249)");
  for (const card of [balance, position]) {
    await expect(card).toHaveCSS("background-image", /radial-gradient.*radial-gradient/);
  }
  for (const width of [320, 360, 1280]) {
    await page.setViewportSize({width,height:800});
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await balance.evaluate(el => el.children[0].getBoundingClientRect().top === el.children[1].getBoundingClientRect().top)).toBe(width >= 640);
  }
  await page.getByRole("link",{name:"Back to portfolio"}).click();
  await expect(page).toHaveURL("/dashboard");
});
