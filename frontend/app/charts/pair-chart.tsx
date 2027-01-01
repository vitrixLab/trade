import type { chartPairs } from "@/lib/chart-data";
import { ForexChart } from "./[symbol]/forex-chart";
import { PriceChart } from "./[symbol]/price-chart";

type SymbolCode = (typeof chartPairs)[number]["symbol"];

// Remount only the chart when switching markets, including client-side navigation.
export function PairChart({symbol,children}:{children?:React.ReactNode;symbol:SymbolCode}) {
  return symbol==="XAUUSD" || symbol==="EURUSD"
    ? <ForexChart key={symbol} symbol={symbol}>{children}</ForexChart>
    : <PriceChart key={symbol} symbol={symbol}>{children}</PriceChart>;
}
