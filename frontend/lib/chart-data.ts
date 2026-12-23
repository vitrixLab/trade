import { allCryptoPairs, gold } from "./spot-prices";

export const chartPairs = [gold, {symbol:"EURUSD", label:"EUR / USD"}, ...allCryptoPairs] as const;
export const intervals = ["5m", "15m", "1h", "4h", "1d"] as const;
export type Interval = typeof intervals[number];
export type Bar = { time: number; open: number; high: number; low: number; close: number; volume: number };

export function parseBars(raw: unknown): Bar[] {
  if (!Array.isArray(raw)) return [];
  const bars: Bar[] = [];
  for (const row of raw) {
    if (!Array.isArray(row) || row.length < 6) continue;
    const time = Number(row[0]) / 1000;
    if (!Number.isSafeInteger(time) || time <= (bars.at(-1)?.time ?? 0) || time > Date.now()/1000) continue;
    const values = row.slice(1, 6);
    if (!values.every(v => typeof v === "string" && /^\d+(\.\d+)?$/.test(v) && Number.isFinite(Number(v)))) continue;
    const [open,high,low,close,volume] = values.map(Number);
    if (low <= 0 || high < Math.max(open,close) || low > Math.min(open,close)) continue;
    bars.push({time, open, high, low, close, volume});
  }
  return bars;
}
