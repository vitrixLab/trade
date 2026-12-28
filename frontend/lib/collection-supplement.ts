import { allCryptoPairs } from "./spot-prices";
import { sourcePath, type Series } from "./collection";

type Symbol = (typeof allCryptoPairs)[number]["symbol"];

function validPrice(value: unknown): value is string {
  return typeof value === "string" && /^\d+(\.\d+)?$/.test(value) &&
    Number.isFinite(Number(value)) && Number(value) > 0;
}

async function minuteRow(symbol: Symbol, saved?: Series): Promise<Series> {
  const provider = "Binance.US";
  const url = sourcePath(symbol);
  const base = {symbol, provider, url, unit: "USD per " + symbol.slice(0,-3), kind: "1m candle close"};
  try {
    const res = await fetch("https://api.binance.us/api/v3/klines?symbol=" + symbol + "&interval=1m&limit=3", {
      next: {revalidate: 30}, redirect: "error", signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) throw Error();
    const bars: unknown = await res.json();
    const now = Date.now();
    if (!Array.isArray(bars)) throw Error();
    const closed = bars.filter(bar => Array.isArray(bar) && Number.isSafeInteger(bar[6]) &&
      bar[6] < now && bar[6] === bar[0] + 59999 && bar[0] % 60000 === 0 && validPrice(bar[4]));
    const last = closed.at(-1);
    const prior = closed.at(-2);
    if (!last || now - last[6] > 120000) throw Error();
    if (saved?.observation && Date.parse(saved.observation.observedAt) >= last[6]) return saved;
    return {...base, observation: {value:last[4], observedAt:new Date(last[6]).toISOString(), provider, url},
      minuteBaseline: prior && last[6] - prior[6] === 60000 ? prior[4] : undefined,
      lastAttempt: {status:"cached", retrievedAt:new Date(now).toISOString()}};
  } catch {
    return saved ?? {...base, observation:null, lastAttempt:{status:"error", retrievedAt:new Date().toISOString()}};
  }
}

export async function completeCollection(snapshot: {currency:string; series:Series[]}) {
  const saved = new Map(snapshot.series.map(row => [row.symbol,row]));
  if (!snapshot.series.length || allCryptoPairs.every(pair => saved.has(pair.symbol))) return snapshot;
  const crypto = await Promise.all(allCryptoPairs.map(({symbol}) => minuteRow(symbol, saved.get(symbol))));
  return {currency:snapshot.currency, series:[
    ...snapshot.series.filter(row => row.symbol === "XAUUSD" || row.symbol === "EURUSD"), ...crypto,
  ]};
}
