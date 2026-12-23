import sharp from "sharp";
import type { headlines } from "./headlines";
import { snapshotPath } from "./photo-snapshot";
import { presets, type Preset } from "./image-presets";

// Only resolve URLs published by the configured feed for this story.
const origins:Record<string,string[]> = {
  "BBC Business":["ichef.bbci.co.uk"],
  "CNBC":["image.cnbcfm.com"],
  "MarketWatch":["images.mktw.net"],
  "Financial Times":["www.ft.com","images.ft.com"],
  "The Guardian":["i.guim.co.uk"],
  "Bloomberg":["assets.bwbx.io"],
  "New York Times":["static01.nyt.com"],
  "Fortune":["fortune.com"],
  "NPR":["npr.brightspotcdn.com","media.npr.org"],
};

export function validPhoto(source:string,raw:string) {
  if (!URL.canParse(raw)) return;
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.username || url.password || url.port ||
      !origins[source]?.includes(url.hostname)) return;
  if (source==="Fortune" && !url.pathname.startsWith("/img-assets/")) return;
  return url.href;
}

async function read(url:string,limit:number,types:RegExp) {
  const res = await fetch(url,{redirect:"error",credentials:"omit",signal:AbortSignal.timeout(5000),
    cache:"no-store"});
  if (!res.ok || !res.body || !types.test(res.headers.get("content-type")??"") ||
      Number(res.headers.get("content-length"))>limit) {
    await res.body?.cancel();
    throw Error("Unavailable source");
  }
  const reader = res.body.getReader();
  const chunks:Uint8Array[]=[];
  let length=0;
  try {
    while (true) {
      const {done,value}=await reader.read();
      if (done) break;
      length+=value.length;
      if (length>limit) throw Error("Source exceeds limit");
      chunks.push(value);
    }
    return Buffer.concat(chunks);
  } finally {await reader.cancel();}
}

export function metadataPhoto(html:string) {
  for (const tag of html.matchAll(/<meta\s[^>]{1,4096}>/gi)) {
    if (!/\s(?:property|name)=["']og:image["']/i.test(tag[0])) continue;
    return tag[0].match(/\scontent=["']([^"']+)["']/i)?.[1].replaceAll("&amp;","&");
  }
}

const articleHosts=["www.cnbc.com","www.npr.org","www.ft.com","www.bloomberg.com"];

export function storyPhotoPath(story:ReturnType<typeof headlines>[number],index:number) {
  // Pick one approved original. Width alone cannot identify related renditions.
  const photo=story.photos.slice().reverse().find(p=>validPhoto(story.source,p.url));
  if (photo) {
    const url=story.source==="BBC Business"
      ? photo.url.replace("/ace/standard/240/","/ace/standard/960/") : photo.url;
    return snapshotPath(String(index),url);
  }
  if (articleHosts.includes(new URL(story.url).hostname)) return snapshotPath(String(index),story.url,true);
}

export async function resolveArticle(source:string,index:string,article:string) {
  if (!articleHosts.includes(new URL(article).hostname)) return;
  const html=await read(article,3000000,/^text\/html/i);
  const raw=metadataPhoto(html.toString());
  const url=raw && validPhoto(source,raw);
  if (url) return snapshotPath(index,url);
}

export async function renderNewsPhoto(source:string,raw:string,size:Preset) {
  const url=validPhoto(source,raw);
  if (!url) return;
  const bytes=await read(url,6*1024*1024,/^image\/(jpeg|png|webp)(;|$)/i);
  const input=sharp(bytes,{limitInputPixels:16_000_000,failOn:"warning"});
  const meta=await input.metadata();
  if (!["jpeg","webp","png"].includes(meta.format) || meta.width<100 || meta.height<50 || (meta.pages??1)>1) return;
  const [width,height]=presets[size];
  const result=input.rotate().resize(width,height,{fit:"cover",withoutEnlargement:true}).timeout({seconds:3});
  return (size==="preview" ? result.jpeg({quality:62}) : result.webp({quality:80})).toBuffer();
}
