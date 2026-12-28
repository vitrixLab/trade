import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { marketBackendOrigin } from "./backend-origin.mjs";
import { publicSnapshot } from "./collection";
import { completeCollection } from "./collection-supplement";
import { isUsdCollection } from "./usd-collection";

export async function readCollection() {
  const {origin, configured} = marketBackendOrigin();
  if (configured) {
    const res = await fetch(origin + "/api/v1/market/collection", {
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error("Collection unavailable");
    const snapshot = publicSnapshot(await res.json());
    if (!isUsdCollection(snapshot)) throw new Error("Invalid USD collection");
    return completeCollection(snapshot);
  }
  const directory = process.env.MARKET_DATA_DIR || path.resolve(process.cwd(), "../data/market");
  try {
    return publicSnapshot(JSON.parse(await readFile(path.join(directory, "latest.json"), "utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {currency:"USD", series:[]};
    throw error;
  }
}
