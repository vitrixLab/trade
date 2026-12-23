import "server-only";
import { allCryptoPairs } from "./spot-prices";

export async function lastTrade(symbol: (typeof allCryptoPairs)[number]["symbol"]) {
  const url = new URL("https://api.binance.us/api/v3/trades");
  url.search = new URLSearchParams({ symbol, limit: "1" }).toString();
  const response = await fetch(url, {cache:"no-store", redirect:"error", signal:AbortSignal.timeout(8000)});
  if (!response.ok) throw new Error("Trade unavailable");
  const trades = await response.json();
  const trade = Array.isArray(trades) ? trades[0] : undefined;
  if ((trade?.currency !== undefined && trade.currency !== "USD") ||
      (trade?.symbol !== undefined && trade.symbol !== symbol) ||
      !Number.isSafeInteger(trade?.time) || trade.time <= 0 || trade.time > Date.now() + 300000 ||
      !Number.isSafeInteger(trade.id) || ![trade.price,trade.qty].every(value =>
        typeof value === "string" && /^\d+(\.\d+)?$/.test(value) && Number.isFinite(Number(value)) && Number(value)>0)) {
    throw new Error("Invalid trade");
  }
  return {price:String(trade.price), qty:String(trade.qty), time:Number(trade.time), id:Number(trade.id)};
}
