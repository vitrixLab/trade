"use client";
import { Skeleton } from "../../ui-skeleton";

import { useEffect, useState } from "react";
import { formatDemoTime } from "@/lib/demo-plans";
import type { SpotQuote, SpotSnapshot } from "@/lib/spot-prices";

export function PairQuote({ symbol }: { symbol: string }) {
  const [quote, setQuote] = useState<SpotQuote | null>();
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let active = true;
    fetch("/api/market/prices", { signal: controller.signal, cache: "no-store" })
      .then(response => response.json())
      .then((data: SpotSnapshot) => {
        if (active) setQuote(data.quotes.find(q => q.symbol === symbol) ?? null);
      })
      .catch(() => { if (active) setQuote(null); })
      .finally(() => clearTimeout(timer));
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [symbol]);
  return <>
    <div role="status" aria-label="Pair quote" className="my-2 space-y-2 rounded-2xl border border-[var(--line)] bg-white p-4 text-sm shadow-sm">
      {quote && quote.symbol === symbol ? <>
        <p>{quote.source} · {quote.kind}</p>
        <p className="text-2xl">{quote.price} <span className="text-base">{quote.unit}</span></p>
        <time dateTime={quote.observedAt}>{formatDemoTime(quote.observedAt)}</time>
      </> : quote === null ? "Quote unavailable for this pair." : <>
        <span className="sr-only">Loading quote…</span>
        <div aria-busy="true" className="grid gap-2">
          <Skeleton width="46%" height={20}/><Skeleton width="70%" height={32}/><Skeleton width="54%" height={20}/>
        </div>
      </>}
    </div>
    <p>Provider prices may be delayed.</p>
    {quote?.symbol === symbol && <details className="mt-4 rounded-xl border border-[var(--line)] bg-white p-4">
      <summary className="cursor-pointer font-semibold">Inspect quote JSON</summary>
      <pre className="mt-3 max-h-48 overflow-auto text-sm" tabIndex={0}>{JSON.stringify(quote, null, 2)}</pre>
    </details>}
  </>;
}
