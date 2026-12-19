import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

// The two API routes share a deployment key, not process-local feed state.
let key: Buffer | undefined;
function deploymentKey() {
  return key ??= readFileSync(path.join(process.cwd(), ".news-photo-key"));
}

export function snapshotPath(source:string,url:string,article=false) {
  if (url.length>3000) return;
  const iv=randomBytes(12);
  const cipher=createCipheriv("aes-256-gcm",deploymentKey(),iv);
  cipher.setAAD(Buffer.from(source));
  const data=JSON.stringify({url,article,expires:Date.now()+3600_000});
  const token=Buffer.concat([iv,cipher.update(data),cipher.final(),cipher.getAuthTag()]);
  return `/api/news-photo/${source}/${token.toString("base64url")}${article?"/resolve":""}`;
}

export function openSnapshot(source:string,id:string) {
  if (!/^[A-Za-z0-9_-]{60,5000}$/.test(id)) return;
  const token=Buffer.from(id,"base64url");
  if (token.toString("base64url")!==id) return;
  try {
    const decipher=createDecipheriv("aes-256-gcm",deploymentKey(),token.subarray(0,12));
    decipher.setAAD(Buffer.from(source));
    decipher.setAuthTag(token.subarray(-16));
    const {url,article,expires}=JSON.parse(Buffer.concat([
      decipher.update(token.subarray(12,-16)),decipher.final()
    ]).toString());
    if (expires>Date.now() && typeof url==="string" && typeof article==="boolean") return {url,article};
  } catch {
    // Modified, malformed or issued by an earlier deployment.
    return;
  }
}
