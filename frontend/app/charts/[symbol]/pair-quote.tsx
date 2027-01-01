"use client";
import { Clock3, Braces, ChevronDown } from "lucide-react";
import rail from "./quote-rail.module.css";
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
    <div role="status" aria-label="Pair quote" className={rail.quote}>
      {quote && quote.symbol === symbol ? <>
        <p className={rail.source}>{quote.source} &middot; {quote.kind}</p>
        <p className={rail.price}>{quote.price.replace(/(\.\d{2,}?)0+$/, "$1")} <span>{quote.unit}</span></p>
        <time dateTime={quote.observedAt}><Clock3 size={14} aria-hidden="true"/>{formatDemoTime(quote.observedAt)}</time>
      </> : quote === null ? "Quote unavailable for this pair." : <>
        <span className="sr-only">Loading quoteâ€¦</span>
        <div aria-busy="true" className="grid gap-2">
          <Skeleton width="46%" height={20}/><Skeleton width="70%" height={32}/><Skeleton width="54%" height={20}/>
        </div>
      </>}
    </div>
    <p className={rail.delay}>Provider prices may be delayed.</p>
    {quote?.symbol === symbol && <details className={rail.json}>
      <summary><Braces size={16} aria-hidden="true"/>Inspect quote JSON<ChevronDown size={16} aria-hidden="true"/></summary>
      <pre className="mt-3 max-h-48 overflow-auto text-sm" tabIndex={0}>{JSON.stringify(quote, null, 2)}</pre>
    </details>}
  </>;
}
