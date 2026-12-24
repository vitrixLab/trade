import { test, expect } from "@playwright/test";

import sharp from "sharp";
import { validPhoto, metadataPhoto } from "../lib/news-photo";
import { outlets } from "../lib/headlines";
import { GET as news } from "../app/api/news/route";
import { GET as photo } from "../app/api/news-photo/[source]/[id]/[file]/route";

test.beforeEach(async ({page})=>{
  await page.route("**/api/news-photo/**",async route=>{
    const small=route.request().url().endsWith("/preview.jpg");
    const photo=sharp({create:{width:small?160:640,height:small?90:360,channels:3,background:"green"}});
    await route.fulfill({contentType:small?"image/jpeg":"image/webp",body:await (small?photo.jpeg():photo.webp()).toBuffer()});
  });
});

const id = "1234567890abcdef12345678";
const stories = [{id,source:"BBC Business",title:"Gold markets",date:1800000000000,
  url:"https://www.bbc.com/business",photoPath:"/api/news-photo/0/"+id}];

for (const path of ["/news", "/news/"+id]) {
  test("preload low resolution first and wait for page load on "+path,async ({page})=>{
    const requests:string[] = [];
    page.on("request",r=>{ if (r.resourceType()==="image") requests.push(r.url()); });
    await page.route("**/api/news",r=>r.fulfill({json:{stories,total:1,available:1}}));
    let release!:()=>void;
    const blocked = new Promise<void>(resolve=>{release=resolve;});
    await page.route("**/hold-load.png",async r=>{await blocked;await r.abort();});
    await page.addInitScript(()=>{
      document.addEventListener("DOMContentLoaded",()=>{
        const img = document.createElement("img");
        img.hidden = true;
        img.src="/hold-load.png";
        document.body.append(img);
      });
    });
    await page.goto(path,{waitUntil:"domcontentloaded"});
    const small = page.locator('article img[src$="/preview.jpg"]');
    try {
      await expect.poll(()=>small.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBe(160);
      await expect(page.locator('link[rel="preload"][as="image"][href$="/preview.jpg"]')).toHaveCount(1);
      expect(await page.evaluate(()=>document.readyState)).toBe("interactive");
      expect(requests.filter(u=>u.includes("/api/news-photo/"))).toHaveLength(1);
    } finally {release();}
    await page.waitForLoadState("load");
    const large = page.locator('article img[src$=".webp"]');
    await expect(large).toHaveCSS("opacity","1");
    expect(await large.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(160);
    expect(requests.filter(u=>u.includes("/api/news-photo/"))).toHaveLength(2);
    // The related-reading rail independently loads the source-trail blog thumbnail.
    const thumbnails = await page.locator(".related-rail img").evaluateAll(images =>
      images.map(image => (image as HTMLImageElement).currentSrc));
    expect(requests.filter(url => url.includes("bbci.co.uk") ||
      (url.includes("/source-trail/") && !thumbnails.includes(url)))).toEqual([]);
    await expect(page.locator('article img[src*="/source-trail/"]')).toHaveCount(0);
  });
}

test("blocked publisher preview uses the local newspaper photo on feed and summary",async ({page})=>{
  await page.route("**/api/news",r=>r.fulfill({json:{stories,total:1,available:1}}));
  await page.route("**/api/news-photo/**",r=>r.fulfill({status:502,body:""}));
  for (const path of ["/news","/news/"+id]) {
    await page.goto(path);
    const photo = page.locator('article img[src*="/source-trail/"]');
    await expect(photo.first()).toHaveAttribute("src",/preview\.jpg$/);
    await expect(photo.last()).toHaveAttribute("src",/\.webp$/);
    await expect(photo.last()).toHaveCSS("opacity","1");
    await expect(page.getByText("Illustration", {exact:true}).first()).toBeVisible();
  }
});

test("keep the preview if the high resolution request fails",async ({page})=>{
  await page.route("**/api/news",r=>r.fulfill({json:{stories,total:1,available:1}}));
  await page.route("**/api/news-photo/**/*.webp",r=>r.abort());
  const failed = page.waitForEvent("requestfailed",r=>r.url().endsWith(".webp"));
  await page.goto("/news");
  await failed;
  await expect(page.locator("article img")).toHaveCount(1);
  await expect(page.locator("article img")).toHaveAttribute("src",/preview\.jpg$/);
  await expect(page.locator("article img")).toBeVisible();
});

test("preserve headline position when both previews fail", async ({page})=>{
  await page.setViewportSize({width:390,height:850});
  await page.route("**/api/news",r=>r.fulfill({json:{stories,total:1,available:1}}));
  await page.route("**/api/news-photo/**",r=>r.abort());
  let release!:()=>void;
  const blocked=new Promise<void>(resolve=>{release=resolve;});
  await page.route("**/api/images/**",async r=>{await blocked;await r.abort();});
  await page.goto("/news",{waitUntil:"domcontentloaded"});
  const title=page.locator("article h3");
  await page.locator('article img[src*="source-trail"]').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  const before=await title.boundingBox();
  release();
  await expect(page.locator('article img[src="/images/news-image-unavailable.svg"]')).toBeVisible();
  expect(await title.boundingBox()).toEqual(before);
});

function variant(path:string,file:string) {
  const [, , , source,id]=path.split("/");
  return photo(new Request("https://example.org"+path+"/"+file),{params:Promise.resolve({source,id,file})});
}

test("pin a single photo across changing RSS snapshots and equal-width media",async ()=>{
  const xml = `<rss><channel><item><title>Example</title><link>https://www.bbc.com/news/example</link>
  <pubDate>Thu, 17 Dec 2026 01:00:00 GMT</pubDate>
  <media:thumbnail url="https://ichef.bbci.co.uk/small.jpg?a=1&amp;b=2" width="240"/>
  <media:content url="https://ichef.bbci.co.uk/a.jpg" width="800"/>
  <media:content url="https://ichef.bbci.co.uk/b.jpg" width="800"/>
  </item></channel></rss>`;
  expect(validPhoto("BBC Business","https://ichef.bbci.co.uk.fake.com/x")).toBeUndefined();
  expect(validPhoto("BBC Business","https://user@ichef.bbci.co.uk/x")).toBeUndefined();
  expect(metadataPhoto('<meta content="https://image.cnbcfm.com/news.jpg" property="og:image">')).toBe("https://image.cnbcfm.com/news.jpg");
  const original=globalThis.fetch;
  const images:string[]=[];
  let feed=xml;
  const bytes=await sharp({create:{width:800,height:450,channels:3,background:"blue"}}).jpeg().toBuffer();
  try {
    globalThis.fetch=async (url,options)=>{
      if (url===outlets[0][1]) return new Response(feed);
      if (outlets.some(item=>item[1]===url)) return new Response("<rss/>");
      expect(options?.redirect).toBe("error");
      images.push(String(url));
      return new Response(new Uint8Array(bytes),{headers:{"Content-Type":"image/jpeg"}});
    };
    const old=(await (await news()).json()).stories[0].photoPath;
    feed=xml.replace("example","added").replace("b.jpg","new.jpg");
    const fresh=(await (await news()).json()).stories[0].photoPath;
    feed="<rss/>";
    expect(old).not.toContain("bbci");
    expect((await variant(old+"x","preview.jpg")).status).toBe(404);
    expect((await variant(old.replace("/0/","/1/"),"preview.jpg")).status).toBe(404);
    const small=await variant(old,"preview.jpg");
    const full=await variant(old,"card.webp");
    expect((await variant(fresh,"preview.jpg")).status).toBe(200);
    expect(images).toEqual(["https://ichef.bbci.co.uk/b.jpg","https://ichef.bbci.co.uk/b.jpg","https://ichef.bbci.co.uk/new.jpg"]);
    expect((await sharp(Buffer.from(await small.arrayBuffer())).metadata()).width).toBe(160);
    expect((await sharp(Buffer.from(await full.arrayBuffer())).metadata()).width).toBe(640);
  } finally {globalThis.fetch=original;}
});
