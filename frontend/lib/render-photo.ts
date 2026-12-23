import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import versions from "./photo-versions.json";
import { presets, type Asset, type Preset } from "./image-presets";

export async function renderPhoto(id: Asset, size: Preset, format: "webp" | "jpg") {
  const file = path.join(process.cwd(), "media", id + ".jpg");
  const limit = 2 * 1024 * 1024;
  if ((await stat(file)).size > limit) throw Error("Photo too large");
  const bytes = await readFile(file, {signal: AbortSignal.timeout(2000)});
  if (bytes.length > limit || createHash("sha256").update(bytes).digest("hex") !== versions[id])
    throw Error("Unverified photo");
  return encodePhoto(bytes,size,format);
}

export async function encodePhoto(bytes: Buffer, size: Preset, format: "webp" | "jpg") {
  const photo = sharp(bytes, {limitInputPixels: 4_000_000, failOn: "warning"});
  const meta = await photo.metadata();
  if (meta.format !== "jpeg" || (meta.pages ?? 1) !== 1) throw Error("Invalid photo");
  const [width,height] = presets[size];
  photo.rotate().resize(width,height,{fit:"cover",withoutEnlargement:true});
  return (format === "webp" ? photo.webp({quality:74}) : photo.jpeg({quality:80}))
    .timeout({seconds:3}).toBuffer();
}
