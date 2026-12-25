import { chartPairs } from "./chart-data";

export type PaperPair = typeof chartPairs[number]["symbol"];

// Scale the same hypothetical $450 position, never a live quote.
const scale: Record<PaperPair, number> = {
  BTCUSD: 1, ETHUSD: 15, XAUUSD: 20, EURUSD: 40000,
  SOLUSD: 300, XRPUSD: 20000, DOGEUSD: 250000, ADAUSD: 75000,
  BNBUSD: 75, BCHUSD: 100, LTCUSD: 500, LINKUSD: 3000,
  AVAXUSD: 1500, DOTUSD: 10000, XLMUSD: 150000, HBARUSD: 300000,
};

export const money = (n: number) => "$" + n.toLocaleString("en-US", { maximumFractionDigits: 8 });

export function scenario(symbol: PaperPair) {
  const factor = scale[symbol];
  const asset = symbol.slice(0, -3);
  const closes = [44980, 45000, 45180, 45200, 45100].map(n => n / factor);
  const levels = [45150 / factor, closes[4], 44500 / factor];
  const size = factor / 100;
  const gross = (closes[4] - closes[1]) * size;
  const fees = (closes[4] + closes[1]) * size * 0.001;
  return { symbol, asset, label: asset + "/USD", factor, closes, levels, size, gross, fees, net: gross - fees };
}
export type Scenario = ReturnType<typeof scenario>;
