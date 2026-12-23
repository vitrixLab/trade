import "server-only";
import { backendOrigin } from "./backend-origin.mjs";

export async function community<T>(path:string):Promise<T | null> {
  const result = await fetch(backendOrigin().origin + "/api/v1/blog" + path, {
    cache:"no-store", redirect:"error", signal:AbortSignal.timeout(6000),
  });
  if (result.status===404) return null;
  if (!result.ok) throw Error("Member articles unavailable");
  return result.json();
}
