import { approved, imagePath, presets, type Preset } from "@/lib/image-presets";
import { renderPhoto } from "@/lib/render-photo";

export const runtime = "nodejs";
const pending = new Map<string,ReturnType<typeof renderPhoto>>();

function reject(status: number) {
  return new Response(null,{status,headers:{"Cache-Control":"private, no-store"}});
}

export async function GET(request: Request, context: RouteContext<"/api/images/[asset]/[version]/[file]">) {
  const {asset,file} = await context.params;
  const url = new URL(request.url);
  const [name,format] = file.split(".");
  if (url.search || !approved(asset) || !Object.hasOwn(presets,name) ||
      (format !== "jpg" && format !== "webp")) return reject(404);
  const size = name as Preset;
  const key = imagePath(asset,size,format);
  if (url.pathname !== key) return reject(404);

  let job = pending.get(key);
  if (!job) {
    if (pending.size >= 4) return reject(503);
    job = renderPhoto(asset,size,format).finally(() => pending.delete(key));
    pending.set(key,job);
  }
  try {
    return new Response(new Uint8Array(await job),{headers:{
      "Content-Type": format === "jpg" ? "image/jpeg" : "image/webp",
      "X-Content-Type-Options":"nosniff",
      "Cache-Control":"public, max-age=86400, s-maxage=604800, immutable",
    }});
  } catch {
    return reject(503);
  }
}
