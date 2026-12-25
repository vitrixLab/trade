import "server-only";
import { parseBars } from "./chart-data";
import type { PaperPair } from "./paper-scenario";
import { lastTrade } from "./last-trade";

async function get(url: string) {
  const response = await fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("Feed unavailable");
  return response.json();
}

function quote(symbol: PaperPair, source: string, value: unknown, observedAt: string, maxAge: number) {
  const age = Date.now() - Date.parse(observedAt);
  if (!["number", "string"].includes(typeof value) || !Number.isFinite(Number(value)) ||
      Number(value) <= 0 || !Number.isFinite(age) || age < -300000 || age > maxAge) {
    throw new Error("Missing or stale quote");
  }
  return { symbol, source, price: Number(value), observedAt };
}

const day = 86400000;

export async function marketSnapshot(symbol: PaperPair, chart = false) {
  if (symbol === "EURUSD") {
    const data = await get("https://api.frankfurter.dev/v2/providers/ecb/rate/EUR/USD");
    if (data.base !== "EUR" || data.quote !== "USD" || !/^\d{4}-\d{2}-\d{2}$/.test(data.date))
      throw new Error("Invalid EUR reference");
    const result = quote(symbol, "ECB via Frankfurter (daily reference)", data.rate, data.date, 5 * day);
    if (!chart) return result;
    const from = new Date(Date.parse(data.date) - 32 * day).toISOString().slice(0, 10);
    const rows = await get("https://api.frankfurter.dev/v2/rates?base=EUR&quotes=USD&providers=ECB&from=" + from)
      .catch(() => null);
    const history = Array.isArray(rows) ? rows.filter(r => r?.base === "EUR" && r.quote === "USD" &&
      /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.date < data.date && Number.isFinite(r.rate) && r.rate > 0)
      .map(r => ({ time: Date.parse(r.date), price: r.rate })) : [];
    return { ...result, history };
  }
  if (symbol === "XAUUSD") {
    const data = await get("https://api.gold-api.com/price/XAU");
    if (data.symbol !== "XAU" || data.currency !== "USD" || !/(Z|[+-]\d\d:\d\d)$/.test(data.updatedAt))
      throw new Error("Invalid spot quote");
    return quote(symbol, "Gold API (USD per troy ounce)", data.price,
      new Date(data.updatedAt).toISOString(), 3 * day);
  }
  const seconds = chart ? 300 : 3600;
  const limit = chart ? 289 : 25;
  let [trade, bars] = await Promise.all([
    lastTrade(symbol).then(({ price, time }) => ({ price, time })).catch(() => null),
    get("https://api.binance.us/api/v3/klines?symbol=" + symbol + (chart ? "&interval=5m" : "&interval=1h") + "&limit=" + limit)
      .then(parseBars).catch(() => []),
  ]);
  let source = "Binance.US (last trade)";
  if (!trade || Date.now() - trade.time > 3600000) {
    // Keep the range on the same exchange as the quote.
    const product = "https://api.exchange.coinbase.com/products/" + symbol.slice(0, -3) + "-USD";
    const [ticker, candles] = await Promise.all([
      get(product + "/ticker"),
      get(product + "/candles?granularity=" + seconds).catch(() => null),
    ]);
    if (typeof ticker.time !== "string" || !/^\d+(\.\d+)?$/.test(ticker.price))
      throw new Error("Invalid USD trade");
    trade = { time: Date.parse(ticker.time), price: ticker.price };
    source = "Coinbase Exchange (last trade)";
    // Coinbase returns [seconds, low, high, open, close, volume] newest first.
    bars = Array.isArray(candles) ? parseBars(candles.slice(0, limit).reverse().map(row =>
      Array.isArray(row) ? [row[0] * 1000, row[3], row[2], row[1], row[4], row[5]].map(String) : []
    )) : [];
  }
  const result = quote(symbol, source, trade.price,
    new Date(trade.time).toISOString(), 3600000);
  if (chart) {
    // Candle times denote opens. Exclude unfinished candles and anything after the last trade.
    const history = bars.map(b => ({ time: (b.time + seconds) * 1000, price: b.close }))
      .filter(point => point.time < trade.time);
    return { ...result, history };
  }
  const hour = Math.floor(trade.time / 3600000) * 3600;
  const closed = bars.filter(b => b.time < hour).slice(-24);
  if (closed.length !== 24 || closed.some((b, i) => b.time !== hour - (24 - i) * 3600)) return result;
  return { ...result, range: {
    low: Math.min(...closed.map(b => b.low)), high: Math.max(...closed.map(b => b.high)),
    start: new Date(closed[0].time * 1000).toISOString(), end: new Date(hour * 1000).toISOString(),
  } };
}

export type MarketSnapshot = Awaited<ReturnType<typeof marketSnapshot>>;
