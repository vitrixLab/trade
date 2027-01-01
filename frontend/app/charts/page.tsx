import {PanelsTopLeft} from "lucide-react";
import { PairPicker } from "./pair-picker";
import { RelatedRail } from "@/app/related-rail";
import Link from "next/link";
import { notFound } from "next/navigation";
import { chartPairs } from "@/lib/chart-data";
import { PaperPanel } from "./paper-panel";
import { WorkspaceReview } from "./workspace-review";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../site-header";
import s from "./paper.module.css";
import { PairChart } from "./pair-chart";

export const metadata = { title: "Pair charts — Trade Analysis" };

export default async function PairCharts({searchParams}: {
  searchParams: Promise<{pair?: string | string[]}>;
}) {
  const {pair = "XAUUSD"} = await searchParams;
  const market = chartPairs.find(item => typeof pair === "string" && item.symbol === pair.toUpperCase());
  if (!market) notFound();
  const {symbol, label} = market;
  const access=await readAccess();
  return <>
    <SiteHeader current="/charts" access={access} />
    <main id="main" className="feed-layout">
      <div className={"feed-rail "+s.toolbar}>
        <Link className="inline-block py-3 underline" href="/market/collection">← Market feed</Link>
        <h1>Pair charts</h1>
        <PairPicker key={symbol} symbol={symbol}/>
        <a className={s.jump} href="#paper-trading"><PanelsTopLeft size={17} aria-hidden="true"/>Paper trading</a>
        <details className="my-4 rounded-xl border border-[var(--line)] bg-white px-4 text-sm leading-6">
          <summary className="cursor-pointer py-3 font-semibold">How to read a chart</summary>
          <p>Start with a line to follow closing prices. Switch to candles to see the range inside each interval.</p>
          <p className="my-3">Each candle covers one interval. Its body connects the opening and closing prices. The wicks mark the high and low. Compare open and close to tell direction without using color.</p>
          <p className="mb-4">A 1h bar covers one hour. The last candle may still be forming. Volume measures trading activity and its units depend on the source.</p>
        </details>
      </div>
      <div className="feed-stream">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-semibold">{symbol==="XAUUSD"?"Gold ":null}{label}</h2>
          <Link className="inline-block py-3 text-sm underline" href={"/charts/"+symbol.toLowerCase()}>Pair details →</Link>
        </header>
        <PairChart symbol={symbol}>
          <WorkspaceReview access={access} symbol={symbol}/>
        </PairChart>
      </div>
      <PaperPanel access={access} symbol={symbol}><RelatedRail topic="charts"/></PaperPanel>
    </main>
  </>;
}
