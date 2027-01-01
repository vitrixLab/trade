import type { Sample } from "./paper-research";

const prefix = "trade:market-memos:";
const current = prefix + "v2:";

export function clearMarketMemos(keepScope?: string | null) {
  try {
    for (const name of Object.keys(sessionStorage)) {
      if (keepScope === null && name.startsWith(current)) continue;
      if (name.startsWith(prefix) && !(keepScope && name.startsWith(current + keepScope + ":"))) {
        sessionStorage.removeItem(name);
      }
    }
  } catch { /* Browser storage may be disabled. */ }
}

export async function memoAccess(signal?: AbortSignal) {
  const response = await fetch("/api/pair-analysis/session", {
    method: "POST", headers: { "X-Paper-Action": "session" }, cache: "no-store", redirect: "error", signal,
  });
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) clearMarketMemos();
    throw Error();
  }
  const { scope, key } = await response.json();
  if (typeof scope !== "string" || !/^[a-f0-9]{64}$/.test(scope)) throw Error();
  return { scope, key };
}

export async function openMarketMemos(symbol: string, signal: AbortSignal) {
  const { scope, key } = await memoAccess(signal);
  const secret = await crypto.subtle.importKey("raw", Uint8Array.from(atob(key), c => c.charCodeAt(0)),
    "AES-GCM", false, ["encrypt", "decrypt"]);
  signal.throwIfAborted();
  clearMarketMemos(scope);
  const slot = current + scope + ":" + symbol;
  const additionalData = new TextEncoder().encode(slot);
  return {
    scope,
    async read(): Promise<Sample[]> {
      const raw = sessionStorage.getItem(slot);
      if (!raw) return [];
      const { iv, data } = JSON.parse(raw);
      const bytes = await crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(iv), additionalData },
        secret, new Uint8Array(data));
      signal.throwIfAborted();
      return JSON.parse(new TextDecoder().decode(bytes));
    },
    async save(runs: Sample[]) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData },
        secret, new TextEncoder().encode(JSON.stringify(runs)));
      signal.throwIfAborted();
      sessionStorage.setItem(slot, JSON.stringify({ iv: Array.from(iv), data: Array.from(new Uint8Array(data)) }));
    },
  };
}
