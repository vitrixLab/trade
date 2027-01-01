// Optional Chromium regression for the loopback account fixture in paper-bff.mjs.
import { chromium, expect } from "@playwright/test";

export async function checkMemoIsolation(origin, first, second) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ serviceWorkers: "block" });
    page.setDefaultTimeout(10000);
    const marker = "Synthetic private report A";
    let generations = 0;
    let switchBeforeResponse = false;
    await page.route("**/*", async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname !== "/api/pair-analysis") return route.continue();
      const snapshot = { symbol: url.searchParams.get("symbol"), source: "Fixture", price: 100,
        observedAt: new Date().toISOString(), history: [] };
      if (request.method() === "GET") return route.fulfill({ json: snapshot });
      generations++;
      if (switchBeforeResponse) await switchSession(second);
      return route.fulfill({ json: {
        id: "fixture-a", generated_at: snapshot.observedAt, snapshot, input: {},
        generation: { model: "Fixture" }, output: { title: marker, invalidation_conditions: [] },
      } });
    });
    const switchSession = async cookie => {
      await page.context().addCookies([{ url: origin, name: "trade_web_session", value: cookie.split("=")[1], httpOnly: true }]);
    };
    const visit = async cookie => {
      await switchSession(cookie);
      await page.goto(origin + "/research");
    };
    const button = name => page.getByRole("button", { name, exact: true });
    const result = page.getByRole("heading", { name: marker });
    await visit(first);
    page.once("dialog", dialog => dialog.accept());
    await button("Generate fresh").click();
    await expect(result).toBeVisible();
    await page.reload();
    await button("Run or reuse").click();
    await expect(result).toBeVisible();
    await page.evaluate(() => {
      sessionStorage.setItem("trade:market-memos:v1:BTCUSD", "legacy");
      sessionStorage.setItem("fixture-public", "preserve");
    });
    await visit(second);
    await button("Saved runs").click();
    await expect(page.getByText(/No analyses saved for BTC/)).toBeVisible();
    await expect(page.getByText(marker)).toHaveCount(0);
    expect(await page.evaluate(() => Object.keys(sessionStorage).filter(k => k.startsWith("trade:market-memos:")))).toEqual([]);
    expect(await page.evaluate(() => sessionStorage.getItem("fixture-public"))).toBe("preserve");
    expect(generations).toBe(1);

    // Return the pending report only after another session owns the tab.
    await visit(first);
    switchBeforeResponse = true;
    page.once("dialog", dialog => dialog.accept());
    await button("Generate fresh").click();
    await expect(page.getByText(/Could not verify the analysis/)).toBeVisible();
    await expect(page.getByText(marker)).toHaveCount(0);
    expect(await page.evaluate(() => Object.keys(sessionStorage).some(k => k.startsWith("trade:market-memos:")))).toBe(false);
    expect(generations).toBe(2);
  } finally {
    await browser.close();
  }
}
