import { RelatedRail } from "@/app/related-rail";
import { marketQuery } from "@/lib/market-return";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ChartCandlestick } from "lucide-react";
import { SiteHeader } from "../../../site-header";
import { Skeleton } from "../../../ui-skeleton";
import { readAccess } from "@/lib/server-access";
import { PairLogo } from "../../collection/quote";
import { names } from "../../collection/names";
import { SourceQuote } from "../source-quote";
import { collectionSymbols, displayTime } from "@/lib/collection";
import { readCollection } from "@/lib/collection-server";
import { lastTrade } from "@/lib/last-trade";

export async function generateMetadata({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  return { title: symbol.toUpperCase() + " market source — Trade Analysis" };
}

function PendingRows({trade=false}:{trade?:boolean}) {
  const fields = trade ? ["Price","Quantity","Trade time","Trade ID"] :
    ["Source value","Observed","Saved from retrieval","Last collection attempt"];
  return <div role="status" aria-busy="true">
    <span className="sr-only">{trade ? "Loading latest trade" : "Loading saved observation"}</span>
    {!trade && <Skeleton className="mt-3" width="40%"/>}
    {!trade && <div className="my-4 grid gap-3 rounded-2xl border p-5" aria-hidden="true">
      <Skeleton width="32%"/><div className="flex min-h-14 items-center justify-between">
        <Skeleton width="52%" height={38}/><Skeleton width="28%" height={42} variant="block"/>
      </div><Skeleton width="24%"/>
    </div>}
    <div className={trade ? "divide-y" : "divide-y text-sm"} aria-hidden="true">
      {fields.map(label=><div key={label} className={label==="Price" ? "flex items-center justify-between p-4 text-xl" : "flex items-center justify-between gap-2 py-3"}>
        {label}<Skeleton width={label==="Trade ID"?"30%":"44%"}/>
      </div>)}
    </div>
    {!trade && <Skeleton width="40%" className="mt-4"/>}
  </div>;
}

async function SavedObservation({ symbol }: { symbol: (typeof collectionSymbols)[number] }) {
  const snapshot = await readCollection().catch(() => null);
  const row = snapshot?.series.find(item => item.symbol === symbol);
  const quote = row?.observation;
  const attempt = row?.lastAttempt;
  return (
    <>
      <p className="mt-2 text-sm text-[var(--muted)]">{quote?.provider ?? row?.provider} {row && "· " + row.kind}</p>
      {row ? <>
        {quote ? <SourceQuote row={row}/> : <p className="my-4">No observation saved for this pair yet.</p>}
        <dl className="divide-y text-sm tabular-nums">
          {quote && <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt>Source value</dt><dd className="font-semibold">{quote.value} USD</dd>
          </div>}
          {([["Observed",quote?.observedAt],["Saved from retrieval",quote?.retrievedAt],
            ["Last collection attempt",attempt?.retrievedAt]] as const).map(([label,time])=>time &&
            <div key={label} className="flex flex-wrap justify-between gap-2 py-3">
              <dt>{label}</dt><dd><time dateTime={time}>{displayTime(time)}</time></dd>
            </div>)}
        </dl>
        {attempt && <p className="border-t pt-3 text-sm">Collection status · <strong>{attempt.status}</strong></p>}
      </> : <p>{snapshot ? "No collection record for this pair yet." : "Collection storage is unavailable."}</p>}
    </>
  );
}

async function LatestTrade({ symbol, base }: { symbol: Parameters<typeof lastTrade>[0]; base: string }) {
  const trade = await lastTrade(symbol).catch(() => null);
  return (
    <>
      {trade ? <dl className="divide-y">
        {[["Price", trade.price + " USD"], ["Quantity", trade.qty + " " + base],
          ["Trade time", new Date(trade.time).toISOString().replace("T", " ").replace("Z", " UTC")], ["Trade ID", String(trade.id)]].map(([name, value]) =>
          <div className={name==="Price" ? "trade-scallops rounded-xl p-4 flex flex-wrap items-center justify-between gap-2 text-xl" : "flex flex-wrap justify-between gap-2 py-3"} key={name}><dt>{name}</dt><dd className="font-semibold tabular-nums">{value}</dd></div>)}
      </dl> : <p>Latest trade unavailable.</p>}
    </>
  );
}

export default async function SourcePage({ params, searchParams }: {
  params: Promise<{ symbol: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = marketQuery(await searchParams);
  const { symbol: slug } = await params;
  const symbol = collectionSymbols.find(item => item.toLowerCase() === slug);
  if (!symbol) notFound();
  const access = await readAccess();
  const crypto = symbol !== "XAUUSD" && symbol !== "EURUSD";
  const base = symbol.slice(0, -3);

  return <>
    <SiteHeader current={"/market/source/" + slug} access={access} />
    <main className="feed-layout" id="main">
      <div className="feed-rail">
        <Link className="inline-flex items-center gap-2 py-3" href={"/market/collection" + filters + "#" + symbol}>
          <ArrowLeft size={16} /> Market feed
        </Link>
        <p className="mt-4 text-sm font-semibold uppercase tracking-widest text-[var(--green)]">Market source</p>
        <h1>{base} / USD</h1>
        <p className="mt-2 text-[var(--muted)]">{names[symbol]}</p>
        <Link className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-[#e1eee6] px-4 font-semibold text-[#234833]" href="/market/source">All sources</Link>
      </div>
      <div className="feed-stream">
        <section aria-label="Saved observation">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <PairLogo symbol={symbol}/>
              <h2 className="text-xl font-semibold">Saved observation</h2>
            </div>
            <Link href={"/evidence/" + symbol.toLowerCase() + filters} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--green)] px-4 py-3 text-white">
              <ChartCandlestick size={18} aria-hidden="true" /> View chart
              <span className="sr-only">for {symbol.slice(0, -3)} / USD</span>
            </Link>
          </header>
          <Suspense fallback={<PendingRows/>}>
            <SavedObservation symbol={symbol} />
          </Suspense>
        </section>
        {crypto && <section aria-label="Latest trade">
          <h2 className="text-xl font-semibold">Latest trade · Binance.US</h2>
          <p className="my-3 text-sm text-[var(--muted)]">Fetched on page load. This trade may differ from the saved price.</p>
          <Suspense fallback={<PendingRows trade/>}>
            <LatestTrade symbol={symbol} base={base} />
          </Suspense>
        </section>}
      </div>
      <RelatedRail topic="markets"/>
    </main>
  </>;
}
