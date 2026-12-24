import { RelatedRail } from "@/app/related-rail";
import Link from "next/link";
import { notFound } from "next/navigation";
import { chartPairs } from "@/lib/chart-data";
import { PaperPanel } from "./paper-panel";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../site-header";
import { ForexChart } from "./[symbol]/forex-chart";
import { PriceChart } from "./[symbol]/price-chart";

export const metadata = { title: "Pair charts — Trade Analysis" };

export default async function PairCharts({searchParams}: {
  searchParams: Promise<{pair?: string | string[]}>;
}) {
  const {pair = "BTCUSD"} = await searchParams;
  const market = chartPairs.find(item => typeof pair === "string" && item.symbol === pair.toUpperCase());
  if (!market) notFound();
  const {symbol, label} = market;
  return <>
    <SiteHeader current="/evidence" access={await readAccess()} />
    <main id="main" className="feed-layout">
      <div className="feed-rail">
        <Link className="inline-block py-3 underline" href="/market/collection">← Market feed</Link>
        <h1>Pair charts</h1>
        <form action="/evidence" className="space-y-2" aria-label="Chart selection">
          <label htmlFor="pair" className="block text-sm font-semibold">Market pair</label>
          <div className="flex gap-2">
            <select key={symbol} id="pair" name="pair" defaultValue={symbol}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--line)] bg-white px-2">
              {chartPairs.map(item => <option key={item.symbol} value={item.symbol}>{item.label}</option>)}
            </select>
            <button className="rounded-xl bg-[var(--green)] px-4 text-white">Show</button>
          </div>
        </form>
        <details className="my-4 rounded-xl border border-[var(--line)] bg-white px-4 text-sm leading-6">
          <summary className="cursor-pointer py-3 font-semibold">How to read a chart</summary>
          <p>Start with a line to follow closing prices. Switch to candles to see the range inside each interval.</p>
          <p className="my-3">Each candle covers one interval. Its body connects the opening and closing prices. The wicks mark the high and low. Compare open and close to tell direction without using color.</p>
          <p className="mb-4">A 1h bar covers one hour. The last candle may still be forming. Volume measures trading activity and its units depend on the source.</p>
        </details>
      </div>
      <div className="feed-stream">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-semibold">{label}</h2>
          <Link className="inline-block py-3 text-sm underline" href={"/evidence/"+symbol.toLowerCase()}>Pair details →</Link>
        </header>
        {symbol === "XAUUSD" || symbol === "EURUSD"
          ? <ForexChart key={symbol} symbol={symbol}/>
          : <PriceChart key={symbol} symbol={symbol}/>}
      </div>
      <PaperPanel symbol={symbol}><RelatedRail topic="charts"/></PaperPanel>
    </main>
  </>;
}
