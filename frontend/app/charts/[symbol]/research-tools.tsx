"use client";

import { useState } from "react";
import { allCryptoPairs } from "@/lib/spot-prices";
import { formatDemoTime } from "@/lib/demo-plans";
import type { Bar, Interval } from "@/lib/chart-data";
import styles from "./chart.module.css";

const seconds = {"5m":300,"15m":900,"1h":3600,"4h":14400,"1d":86400};
const iso = (time:number) => new Date(time*1000).toISOString();
const percent = (bar:Bar) => ((bar.close/bar.open-1)*100).toFixed(4)+"%";

export function ResearchTools({symbol, interval, bars, capturedAt}:{
  symbol:string; interval:Interval; bars:Bar[]; capturedAt:number;
}) {
  const pairs = allCryptoPairs.filter(p => p.symbol !== symbol);
  const [other,setOther] = useState<string>(pairs[0].symbol);
  const [comparison,setComparison] = useState<{bars:Bar[]; capturedAt:number}>();
  const [pending,setPending] = useState(false);
  const [failed,setFailed] = useState(false);
  const end = (b:Bar) => b.time + seconds[interval];
  const reference = new Map(comparison?.bars.map(b=>[b.time,b]));
  const matched = bars.flatMap(b => {
    const second = reference.get(b.time);
    return second && comparison && end(b)*1000 <= Math.min(capturedAt,comparison.capturedAt) ? [[b,second]] : [];
  });
  const missing = bars.slice(1).filter((bar,i)=>bar.time!==end(bars[i])).length;
  const snapshotTime = new Date(capturedAt).toISOString();

  async function compare() {
    setPending(true);
    setFailed(false);
    setComparison(undefined);
    try {
      const res = await fetch("/api/market/candles?"+new URLSearchParams({symbol:other,interval}),{cache:"no-store"});
      if (!res.ok) throw new Error();
      const result = await res.json();
      if (result.symbol!==other || result.interval!==interval || !result.bars?.length) throw new Error();
      setComparison({bars:result.bars,capturedAt:result.capturedAt ?? Date.now()});
    } catch { setFailed(true); }
    finally { setPending(false); }
  }

  function download() {
    if (!window.confirm("Download this paused research snapshot as JSON?")) return;
    const generatedAt = new Date().toISOString();
    const payload = {
      generatedAt,provider:"Binance.US",timezone:"UTC",symbol,interval,priceCurrency:"USD",
      capturedAt:new Date(capturedAt).toISOString(), volumeUnit:symbol.slice(0,-3),
      gaps:missing, bars:bars.map(b=>({...b,start:iso(b.time),endExclusive:iso(end(b)),incomplete:end(b)*1000>capturedAt})),
      comparison: comparison && {
        symbol:other, capturedAt:new Date(comparison.capturedAt).toISOString(),volumeUnit:other.slice(0,-3),
        alignedClosedBars:matched.map(([,b])=>({...b,start:iso(b.time),incomplete:false})),
      },
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));
    const link = document.createElement("a");
    link.href=url;
    link.download=symbol+"-"+interval+"-"+generatedAt.replace(/[:.]/g,"-")+".json";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  return <details>
    <summary className="min-h-11 cursor-pointer py-3 font-semibold">Compare and export</summary>
    <p className="flex flex-wrap gap-x-2">
      <strong>Paused snapshot</strong>
      <time dateTime={snapshotTime}>{formatDemoTime(snapshotTime)}</time>
      <span>{missing} {missing === 1 ? "gap" : "gaps"} between bars</span>
    </p>
    <p className="my-2">Compare open-to-close changes for matching completed UTC intervals. Missing bars are excluded.</p>
    <label htmlFor="compare-pair">Compare {symbol} with</label>
    <div className="my-2 flex flex-wrap gap-2">
      <select id="compare-pair" className="min-h-11 rounded-lg border p-2" disabled={pending} value={other}
        onChange={e=>{setOther(e.target.value);setComparison(undefined);setFailed(false);}}>
        {pairs.map(p=><option key={p.symbol} value={p.symbol}>{p.label}</option>)}
      </select>
      <button disabled={pending} className="bg-[#edf5ef]" onClick={compare}>{pending?"Loading…":"Compare"}</button>
    </div>
    {failed && <p role="alert">Comparison unavailable. Your primary snapshot is unchanged.</p>}
    {comparison && <p aria-live="polite">{matched.length} matching {matched.length === 1 ? "interval" : "intervals"}</p>}
    {!!matched.length && <div className={`${styles.table} ${styles.comparison}`} role="region" aria-label="Comparison results" tabIndex={0}>
      <table>
        <caption>Bar change · {interval} · Binance.US</caption>
        <thead><tr><th scope="col">Start (UTC)</th><th scope="col">{symbol}</th><th scope="col">{other}</th></tr></thead>
        <tbody>{matched.slice().reverse().map(([a,b])=><tr key={a.time}>
          <th scope="row">{iso(a.time).slice(0,16).replace("T"," ")}</th><td>{percent(a)}</td><td>{percent(b)}</td>
        </tr>)}</tbody>
      </table>
    </div>}
    <button className="underline" onClick={download}>Download snapshot JSON</button>
  </details>;
}
