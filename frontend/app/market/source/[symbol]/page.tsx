import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ChartCandlestick } from "lucide-react";
import { SiteHeader } from "../../../site-header";
import { Skeleton } from "../../../ui-skeleton";
import { readAccess } from "@/lib/server-access";
import { collectionSymbols } from "@/lib/collection";
import { readCollection } from "@/lib/collection-server";
import { lastTrade } from "@/lib/last-trade";

export async function generateMetadata({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  return { title: symbol.toUpperCase() + " market source — Trade Analysis" };
}

function SectionSkeleton({ title, detail = false }: { title: string; detail?: boolean }) {
  return (
    <section aria-label={title} aria-busy="true" className="source-progress-section">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="mt-4 space-y-3" role="status">
        <span className="sr-only">Loading {title.toLowerCase()}</span>
        {detail ? <><Skeleton variant="value" width="48%" height={38} /><Skeleton width="72%" /><Skeleton width="58%" /></> :
          <><Skeleton width="86%" /><Skeleton width="68%" /></>}
      </div>
    </section>
  );
}

async function SavedObservation({ symbol }: { symbol: (typeof collectionSymbols)[number] }) {
  const snapshot = await readCollection().catch(() => null);
  const row = snapshot?.series.find(item => item.symbol === symbol);
  const quote = row?.observation;
  const attempt = row?.lastAttempt;
  return (
    <section aria-label="Saved observation" aria-busy="false">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Saved observation</h2>
        <Link href={"/evidence/" + symbol.toLowerCase()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--green)] px-4 py-3 text-white">
          <ChartCandlestick size={18} aria-hidden="true" /> View chart
          <span className="sr-only">for {symbol.slice(0, -3)} / USD</span>
        </Link>
      </header>
      {row ? <>
        <p className="mt-1 text-sm text-[var(--muted)]">{quote?.provider ?? row.provider} · {row.kind}</p>
        {quote ? <>
          <div className="paper-check my-5 rounded-xl border border-[var(--line)] p-5 text-[#234833]">
            <p className="break-all text-3xl font-semibold tabular-nums">{quote.value}</p>
            <p>{row.unit}</p>
          </div>
          <p>Observed <time dateTime={quote.observedAt}>{quote.observedAt.replace("T", " ").replace(/(?:\.\d+)?Z$/, " UTC")}</time></p>
          {quote.retrievedAt && <p>Saved from retrieval at <time dateTime={quote.retrievedAt}>{quote.retrievedAt.replace("T", " ").replace(/(?:\.\d+)?Z$/, " UTC")}</time></p>}
        </> : <p className="my-4">No observation saved for this pair yet.</p>}
        {attempt && <p className="mt-4 border-t pt-4 text-sm">Last collection attempt · {attempt.status} · <time dateTime={attempt.retrievedAt}>{attempt.retrievedAt.replace("T", " ").replace(/(?:\.\d+)?Z$/, " UTC")}</time></p>}
      </> : <p>{snapshot ? "No collection record for this pair yet." : "Collection storage is unavailable."}</p>}
    </section>
  );
}

async function LatestTrade({ symbol, base }: { symbol: Parameters<typeof lastTrade>[0]; base: string }) {
  const trade = await lastTrade(symbol).catch(() => null);
  return (
    <section aria-label="Latest trade" aria-busy="false">
      <h2 className="text-xl font-semibold">Latest trade · Binance.US</h2>
      <p className="my-3 text-sm text-[var(--muted)]">Fetched separately when you open this page. The price may differ from the saved observation.</p>
      {trade ? <dl className="divide-y">
        {[["Price", trade.price + " USD"], ["Quantity", trade.qty + " " + base],
          ["Trade time", new Date(trade.time).toISOString().replace("T", " ").replace("Z", " UTC")], ["Trade ID", String(trade.id)]].map(([name, value]) =>
          <div className="flex flex-wrap justify-between gap-2 py-3" key={name}><dt>{name}</dt><dd className="font-semibold tabular-nums">{value}</dd></div>)}
      </dl> : <p>Latest trade unavailable.</p>}
    </section>
  );
}

export default async function SourcePage({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol: slug } = await params;
  const symbol = collectionSymbols.find(item => item.toLowerCase() === slug);
  if (!symbol) notFound();
  const access = await readAccess();
  const crypto = symbol !== "XAUUSD" && symbol !== "EURUSD";
  const base = symbol.slice(0, -3);

  return <>
    <SiteHeader current="/research" access={access} />
    <main className="feed-layout" id="main">
      <div className="feed-rail">
        <Link className="inline-flex items-center gap-2 py-3" href={"/market/collection#" + symbol}>
          <ArrowLeft size={16} /> Market feed
        </Link>
        <p className="mt-4 text-sm font-semibold uppercase tracking-widest text-[var(--green)]">Market source</p>
        <h1>{base} / USD</h1>
      </div>
      <div className="feed-stream">
        <Suspense fallback={<SectionSkeleton title="Saved observation" detail />}>
          <SavedObservation symbol={symbol} />
        </Suspense>
        {crypto && <Suspense fallback={<SectionSkeleton title="Latest trade" />}>
          <LatestTrade symbol={symbol} base={base} />
        </Suspense>}
      </div>
    </main>
  </>;
}
