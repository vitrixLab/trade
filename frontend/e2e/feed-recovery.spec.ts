import { expect, test } from "@playwright/test";
import { GET } from "../app/api/news/route";
import { headlines, outlets } from "../lib/headlines";

const xml = `<rss><channel><item><title><![CDATA[Today&#8217;s &#x201C;news&#x201D; &amp;amp;]]></title>
  <link>https://www.bbc.com/news/example?a=1&amp;b=2</link>
  <description><![CDATA[<p>Markets <strong>rose</strong> &amp; held.</p><script>bad()</script>]]></description>
  <pubDate>Thu, 17 Dec 2026 01:00:00 GMT</pubDate>
  <media:thumbnail url="https://ichef.bbci.co.uk/example.jpg?w=1&amp;h=2"/>
</item></channel></rss>`;

test("empty news is retryable and partial recovery is cacheable", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response("<rss/>");
    const empty = await GET();
    expect(empty.status).toBe(503);
    expect(empty.headers.get("Cache-Control")).toBe("no-store");
    expect(await empty.json()).toMatchObject({stories:[], available:0});
    globalThis.fetch = async url => {
      if (url !== outlets[0][1]) throw new Error("offline");
      return new Response(xml);
    };
    const recovered = await GET();
    expect(recovered.status).toBe(200);
    expect(recovered.headers.get("Cache-Control")).toContain("s-maxage=900");
    expect(await recovered.json()).toMatchObject({available:1});
  } finally {
    globalThis.fetch = original;
  }
});

test("RSS references decode once for display and copied links", async ({page,context}) => {
  const stories = headlines(xml,outlets[0]);
  const url = "https://www.bbc.com/news/example?a=1&b=2";
  expect(stories[0]).toMatchObject({title:"Today’s “news” &amp;",url});
  expect(stories[0]).not.toHaveProperty("image");
  expect(headlines(xml.replace("www.bbc.com","www.bbc.com&#64;evil.example"),outlets[0])).toEqual([]);
  await context.grantPermissions(["clipboard-read","clipboard-write"]);
  await page.route("**/api/news",r=>r.fulfill({json:{stories,available:1,total:9}}));
  await page.goto("/news");
  const path = "/news/"+stories[0].id;
  const headline = page.getByRole("link",{name:stories[0].title});
  await expect(headline).toHaveAttribute("href",path);
  await headline.click();
  await expect(page).toHaveURL(path);
  await page.reload();
  await expect(page.getByText("Markets rose & held.",{exact:true})).toBeVisible();
  const original = page.getByRole("link",{name:/Read more at BBC Business/});
  await expect(original).toHaveAttribute("href",url);
  await expect(original).toHaveAttribute("target","_blank");
  await page.getByRole("button",{name:"Copy link"}).click();
  await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(page.url());
  await page.goto("/news/000000000000000000000000");
  await expect(page.getByText("Summary unavailable")).toBeVisible();
  await expect(page.getByRole("link",{name:/Read more/})).toHaveCount(0);
});

test("retained quotes credit the saved provider across views", async ({page}) => {
  await page.route("**/api/market/collection",r=>r.fulfill({json:{currency:"USD",series:[{
    symbol:"ETHUSD",provider:"New provider",unit:"USD per ETH",kind:"last trade",
    observation:{provider:"Original provider",value:"123.45",observedAt:"2026-12-01T00:00:00Z"},
    lastAttempt:{status:"error",retrievedAt:"2026-12-02T00:00:00Z"}
  }]}}));
  await page.goto("/market/collection");
  await expect(page.locator("#ETHUSD")).toContainText("Original provider");
  await page.goto("/research");
  await expect(page.getByRole("complementary",{name:"Saved market observations"})).toContainText("Original provider");
});
