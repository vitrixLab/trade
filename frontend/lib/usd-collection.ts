import { allCryptoPairs } from "./spot-prices";

// Match the collector's quote units. EUR is the base of EURUSD.
const units = new Map<string, string>([
  ["XAUUSD", "USD per troy ounce"],
  ["EURUSD", "USD per EUR"],
  ...allCryptoPairs.map(({ symbol }) => [symbol, `USD per ${symbol.slice(0, -3)}`] as const),
]);

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isUsdCollection(snapshot: unknown): boolean {
  if (!record(snapshot) || snapshot.currency !== "USD" || !Array.isArray(snapshot.series)) return false;
  return snapshot.series.every((row: unknown) => {
    if (!record(row) || typeof row.symbol !== "string") return false;
    const unit = units.get(row.symbol);
    if (!unit) return false;
    return [row, row.observation].every(item => item == null || (
      record(item) && (!("currency" in item) || item.currency === "USD") &&
      (!("unit" in item) || item.unit === unit)
    ));
  });
}
