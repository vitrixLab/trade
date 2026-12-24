import { test, expect } from "@playwright/test";
import sharp from "sharp";
import { approved, imagePath, presets, type Preset } from "../lib/image-presets";
import { encodePhoto } from "../lib/render-photo";

const card = imagePath("reading-gold","card","webp");

test("only canonical, published variants are cacheable", async ({request}) => {
  for (const path of [card+"?url=http://169.254.169.254/",card+"?w=8000",
    card.replace("reading-gold","127.0.0.1"),card.replace("reading-gold","__proto__"),
    card.replace("v1","v0"),card.replace("card","constructor"),card+".svg"]) {
    const response = await request.get(path,{maxRedirects:0});
    expect(response.status()).toBe(404);
    expect(response.headers()["cache-control"]).toContain("no-store");
  }
  for (const preset of Object.keys(presets) as Preset[]) {
    for (const format of ["jpg","webp"] as const) {
      const response = await request.get(imagePath("reading-gold",preset,format));
      expect(response.status()).toBe(200);
      expect(response.headers()["cache-control"]).toContain("immutable");
      expect(response.headers()["set-cookie"]).toBeUndefined();
      const meta = await sharp(await response.body()).metadata();
      expect([meta.width,meta.height]).toEqual(presets[preset]);
      expect(meta.format).toBe(format === "jpg" ? "jpeg" : format);
    }
  }
});

test("reject malformed, unsupported and oversized inputs and avoid enlargement", async () => {
  const create = {width:32,height:18,channels:3 as const,background:"red"};
  for (const bytes of [Buffer.from("invalid"),await sharp({create}).png().toBuffer(),
    await sharp({create:{...create,width:2100,height:2000}}).jpeg().toBuffer()]) {
    await expect(encodePhoto(bytes,"card","webp")).rejects.toThrow();
  }
  const small = await encodePhoto(await sharp({create}).jpeg().toBuffer(),"card","webp");
  expect((await sharp(small).metadata()).width).toBe(32);
});

// Lazy images may have an empty currentSrc until decoding starts.
async function railThumbnails(page: import("@playwright/test").Page) {
  const slugs = await page.locator('.related-rail a[href^="/blog/"]').evaluateAll(links =>
    links.map(link => (link as HTMLAnchorElement).pathname.slice("/blog/".length)));
  return slugs.filter(approved).map(slug => new URL(imagePath(slug,"menu","webp"),page.url()).href);
}

for (const width of [320,768,1280]) {
  test("one same-origin image per blog card at "+width, async ({page,baseURL}) => {
    await page.setViewportSize({width,height:850});
    const urls:string[] = [];
    page.on("request",req => { if (req.resourceType() === "image") urls.push(req.url()); });
    await page.goto("/blog");
    for (const img of await page.locator("article img").all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(()=>img.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
    expect(urls.every(url=>new URL(url).origin === baseURL)).toBe(true);
    const cards = await page.locator("article img").evaluateAll(images =>
      images.map(image => (image as HTMLImageElement).currentSrc));
    expect(cards).toHaveLength(3);
    expect(new Set(cards).size).toBe(3);
    for (const url of cards) expect(url).toMatch(/\/api\/images\/.+\/(mobile|card|feature|article)\.webp$/);
    const rail = await railThumbnails(page);
    expect(urls.filter(url=>url.includes("/api/images/") && !rail.includes(url)).sort()).toEqual(cards.sort());
  });
}

test("failed editorial photo retains its description and local fallback", async ({page}) => {
  await page.route("**/api/images/**",route=>route.abort());
  await page.goto("/blog");
  const image = page.locator("article img").first();
  await expect(image).toHaveAttribute("src","/images/news-image-unavailable.svg");
  await expect(image).toHaveAttribute("alt",/Gold bullion/);
  await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});

test.describe("menu intent", () => {
  test.use({hasTouch:true});
  for (const action of ["keyboard","touch"]) {
    test("wait for "+action+" before requesting previews", async ({page}) => {
      const previews:string[] = [];
      page.on("request",req=>{ if (req.url().endsWith("/menu.webp")) previews.push(req.url()); });
      await page.route("**/api/news",r=>r.fulfill({json:{stories:[]}}));
      await page.goto("/");
      const trigger = page.getByRole("button",{name:"News Media"});
      await expect(trigger).toBeVisible();
      const featured = page.getByRole("region",{name:"Featured blog articles"}).locator("img");
      await expect(featured).toHaveCount(0);
      // A related-reading thumbnail can share a URL with a menu preview.
      const rail = await railThumbnails(page);
      expect(previews.filter(url=>!rail.includes(url))).toHaveLength(0);
      if (action === "touch") await trigger.tap();
      else await trigger.press("Enter");
      await expect(featured).toHaveCount(2);
      await expect.poll(()=>featured.evaluateAll(images =>
        images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
      const sources = await featured.evaluateAll(images =>
        images.map(image => (image as HTMLImageElement).currentSrc));
      expect(new Set(sources).size).toBe(2);
      for (const src of sources) {
        expect(src).toMatch(/\/menu\.webp$/);
        await expect.poll(()=>previews.filter(url=>url===src)).toHaveLength(1);
      }
    });
  }
});
