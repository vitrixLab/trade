"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { displayTime, sourcePath, type Series } from "@/lib/collection";
import { isUsdCollection } from "@/lib/usd-collection";
import { ArrowRight } from "lucide-react";
import { Skeleton } from "./ui-skeleton";

export const collectionUrl = "/api/market/collection";

export function useCollection() {
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [series, setSeries] = useState<Series[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      setLoading(true);
      try {
        const response = await fetch(collectionUrl, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Unavailable");
        const snapshot = await response.json();
        if (!isUsdCollection(snapshot)) throw new Error("Invalid USD collection");
        if (!controller.signal.aborted) {
          if (!Array.isArray(snapshot.series)) throw new Error("Invalid collection");
          setSeries(snapshot.series);
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          setFailed(true);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
        if (!controller.signal.aborted) timer = setTimeout(load, 60_000);
      }
    }
    void load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [revision]);
  return { series, failed, loading, refresh: () => setRevision(n => n + 1) };
}

export function minuteChange(row: Series) {
  const previous = Number(row.minuteBaseline);
  const current = Number(row.observation?.value);
  const change = 100 * (current - previous) / previous;
  if (!(previous > 0 && current > 0) || !Number.isFinite(change) ||
      !["saved", "unchanged"].includes(row.lastAttempt?.status ?? "")) return null;
  return change;
}

export function MinuteChange({row, plain = false}: {row: Series; plain?: boolean}) {
  const change = minuteChange(row);
  if (change === null) return null;
  const direction = change > 0 ? "Up" : change < 0 ? "Down" : "Unchanged";
  const magnitude = Math.abs(change);
  const amount = magnitude > 0 && magnitude < 0.01 ? "<0.01" : magnitude.toFixed(2);
  const tone = plain ? "" : change > 0 ? "text-green-800 bg-green-100" :
    change < 0 ? "text-red-800 bg-red-100" : "text-slate-700 bg-slate-100";
  return <span className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${plain ? "" : "rounded-full px-2 py-1"} ${tone}`}>
    <span aria-hidden="true">{change > 0 ? "▲" : change < 0 ? "▼" : "—"}</span>
    <span className="sr-only">{direction} </span>{amount}%
    <span aria-hidden="true">1m</span><span className="sr-only"> over one minute</span>
  </span>;
}

export function MarketCollection() {
  const { series, failed, refresh, loading } = useCollection();

  return (
    <aside className="note-mat" aria-label="Saved market observations">
      <div className="source-note collection">
        <h2>Market data collection</h2>
        {failed && <div>
          <p role="status">{loading ? "Retrying collection…" : "Collection storage is unavailable."}
            {series?.length ? " Showing the last saved observations." : ""}</p>
          <button className="min-h-11 underline" type="button" disabled={loading} onClick={refresh}>Retry collection</button>
        </div>}
        {!failed && !series && (
          <div className="market-loading" role="status" aria-label="Loading observations">
            <Skeleton width="46%" />
            <Skeleton variant="value" />
            <Skeleton width="72%" />
            <Skeleton width="58%" />
          </div>
        )}
        {series?.length === 0 && <p>No observations collected yet.</p>}
        {series?.filter(row => ["XAUUSD","EURUSD","BTCUSD","ETHUSD"].includes(row.symbol)).map(row => {
          const quote = row.observation;
          const amount = quote && new Intl.NumberFormat("en-US", {
            style: "currency", currency: "USD", maximumFractionDigits: row.symbol === "EURUSD" ? 6 : 2,
          }).format(Number(quote.value));
          return (
            <div className="collection-series" key={row.symbol}>
              <div className="collection-value"><strong>{row.symbol.slice(0, -3)} / USD</strong>
                <span>{amount || "Unavailable"}{amount && row.symbol === "XAUUSD" && " / troy oz"}</span>
              </div>
              <MinuteChange row={row}/>
              <small><Link prefetch={false} href={sourcePath(row.symbol)}>{quote?.provider ?? row.provider}</Link> · {row.kind}</small>
              {quote && <small>{row.kind === "daily reference" ? "Rate date" : row.kind === "spot" ? "Provider update" : "Trade time"} · <time dateTime={quote.observedAt}>{displayTime(quote.observedAt)}</time></small>}
              {row.lastAttempt && ["empty", "error"].includes(row.lastAttempt.status) && (
                <small>Latest retrieval {row.lastAttempt.status === "empty" ? "was empty" : "failed"}. {quote && "Showing last saved value."}</small>
              )}
            </div>
          );
        })}
        <Link className="source-link" href="/market/collection">Collection data <ArrowRight size={15} aria-hidden="true" /></Link>
      </div>
    </aside>
  );
}
