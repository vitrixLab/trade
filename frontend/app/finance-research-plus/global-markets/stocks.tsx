"use client";
import {useSearchParams} from "next/navigation";
import {Activity} from "@/app/chart-loading";
import {Views,Plot,setQuery} from "./charts";
import { Skeleton } from "@/app/ui-skeleton";

import { SourceLink } from "@/app/source-link";
import {useEffect, useState} from "react";
import {quoteSources, usStocks, type SpotSnapshot} from "@/lib/spot-prices";
import type marketData from "./equity-markets.json";
import styles from "./markets.module.css";

const usd = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});
const points = new Intl.NumberFormat("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});

const benchmarks = [
  ["DJIA","Dow Jones Industrial Average"], ["NASDAQ100","NASDAQ-100"],
  ["SP500","S&P 500"], ["NASDAQCOM","Nasdaq Composite"],
] as const;
type Close = {level:number;date:string};

export function Stocks({markets,demo}:{markets: typeof marketData;demo:boolean}) {
  const [extra,setExtra] = useState<Record<string,Close|null>>();
  const [indexStatus,setIndexStatus] = useState<"loading"|"ready"|"failed">(demo?"ready":"loading");
  const [snapshot,setSnapshot] = useState<SpotSnapshot>();
  const [status,setStatus] = useState<"loading"|"ready"|"failed">("loading");
  const [revision,reload] = useState(0);
  useEffect(()=>{
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),15000);
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/market/prices",{signal:controller.signal,cache:"no-store"});
        if (!response.ok) throw Error();
        const data:SpotSnapshot = await response.json();
        if (!Array.isArray(data.quotes)) throw Error();
        if (active) {
          setSnapshot(data);
          setStatus("ready");
        }
      } catch {
        if (active) setStatus("failed");
      }
    }
    const indexes = demo ? Promise.resolve() : fetch("/api/market/indexes",{signal:controller.signal,cache:"no-store"})
      .then(response=>{if (!response.ok) throw Error(); return response.json();})
      .then(data=>{
        if (!active) return;
        if (!data || typeof data!=="object" || !Object.values(data).some(Boolean)) throw Error();
        setExtra(data);
        setIndexStatus("ready");
      })
      .catch(()=>{if (active) setIndexStatus("failed");});
    void Promise.all([indexes,load()]).finally(()=>clearTimeout(timeout));
    return ()=>{active=false; clearTimeout(timeout);controller.abort();};
  },[revision,demo]);


  const pending = indexStatus==="loading"
    ? status==="loading" ? "Fetching market data" : "Fetching index closes"
    : status==="loading" ? "Fetching prices" : null;
  const stocks = usStocks.map(stock=>({...stock,quote:snapshot?.quotes.find(q=>
    q.symbol===stock.symbol && q.unit==="USD per share")}));
  return <>
    <section className={`trade-scallops ${styles.metric}`}>
      <div className={styles.top}>
        <h2>US stock indices</h2>
        <button className={styles.reset} disabled={status==="loading" || indexStatus==="loading"}
          onClick={()=>{setStatus("loading");if(!demo) setIndexStatus("loading");reload(n=>n+1);}}>Refresh</button>
      </div>
      <small>Daily closing levels in index points · FRED data cached for up to one hour</small>
      <div role="status">
        {pending && <Activity label={pending}/>}
        {indexStatus==="failed" && <p>Index update failed. {extra ? "Showing previous closes." : "Try refreshing."}</p>}
        {status==="failed" && <p>Stock price request failed. {snapshot ? "Showing the last snapshot." : "Try refreshing."}</p>}
      </div>
      <div>
        {demo && <p>Demo includes the Nasdaq Composite. Additional indices require individual access.</p>}
        {benchmarks.filter(([id])=>!demo || id==="NASDAQCOM").map(([id,name])=>{
          const composite = id==="NASDAQCOM";
          const close = composite ? snapshot?.nasdaq : extra?.[id];
          const loading = (composite ? status : indexStatus)==="loading";
          return <div key={id} className={styles.benchmark}>
            <div>
              <SourceLink href={"https://fred.stlouisfed.org/series/"+id}>{name} ↗</SourceLink>
              <small>{id.startsWith("NASDAQ") ? "Nasdaq" : "S&P Dow Jones Indices"}
                {close && <> · <time>{close.date}</time></>}</small>
            </div>
            <strong aria-busy={loading}>{close ? points.format(close.level)+" pts" : loading ? <Skeleton width="7ch" height="1em"/> : "Unavailable"}</strong>
          </div>;
        })}
      </div>
    </section>
    <WorldMarkets markets={markets}/>
    <section className={`trade-scallops ${styles.metric}`}>
      <h2>US equities</h2>
      <small>USD per share · Delayed quotes and dated fund holdings. These are not live prices.</small>
      {status==="loading" && <Activity label="Fetching prices"/>}
      {stocks.map(({symbol,label,quote})=>{
        const provider = Object.values(quoteSources).find(s=>s.name===quote?.source);
        return <div className={styles.stock} key={symbol}>
          <div className={styles.top}><strong>{symbol} · {label}</strong>
            <strong aria-busy={status==="loading"}>{quote ? usd.format(Number(quote.price)) : status==="loading" ? <Skeleton width="6ch" height="1em"/> : "Unavailable"}</strong>
          </div>
          {quote && provider && <small><SourceLink href={provider.href}>{provider.name} ↗</SourceLink> · {quote.kind} · <time dateTime={quote.observedAt}>
            {quote.observedAt.replace("T"," ").replace(/:\d\d\.\d+Z$/," UTC")}
          </time></small>}
        </div>;
      })}
    </section>
  </>;
}

const shortUsd = new Intl.NumberFormat("en-US", {style:"currency",currency:"USD",notation:"compact",maximumFractionDigits:2});
function display(value:number|null) {
  return value == null ? "N/A" : shortUsd.format(value);
}

function WorldMarkets({markets}:{markets: typeof marketData}) {
  const params=useSearchParams();
  const sort=params.get("rank")==="traded"?"traded":"cap";
  const expanded=params.get("all")==="1";
  const ranked = [...markets].sort((a,b)=>(b[sort] ?? -1)-(a[sort] ?? -1));
  return <section className={`trade-scallops ${styles.metric}`}>
    <h2>Global equity markets</h2>
    <small>2025 · USD by economy across exchanges. N/A indicates an unpublished value in this snapshot.</small>
    <div className={styles.controls}>
      <label>Rank markets by<select value={sort} onChange={e=>setQuery({rank:e.target.value})}>
        <option value="cap">Market capitalization</option><option value="traded">Annual trading value</option>
      </select></label>
    </div>
    <Views name="Equity markets" param="equities" modes={["Table","Columns","Bubbles","Treemap"]}>{mode=>{
      const visible=ranked.slice(0,expanded?ranked.length:6);
      const metric=sort==="cap"?"Market cap":"Annual trading value";
      if(mode!=="Table") return <Plot mode={mode} title={"2025 "+(mode==="Treemap"?metric:"Equity markets")}
        labels={mode==="Treemap"?[metric]:["Market cap","Annual trading value"]}
        rows={visible.map((r,i)=>({code:String(i+1),name:r.name,values:mode==="Treemap"?[r[sort]]:[r.cap,r.traded]}))}/>;
      return <table className={styles.markets}>
      <caption className="sr-only">2025 stock market capitalization and trading value in US dollars</caption>
      <thead><tr><th scope="col">Economy</th><th scope="col">Market cap</th><th scope="col">Traded</th></tr></thead>
      <tbody>{ranked.slice(0,expanded ? ranked.length : 6).map(row=>
        <tr key={row.name}><th scope="row">{row.name}</th><td>{display(row.cap)}</td><td>{display(row.traded)}</td></tr>)}</tbody>
    </table>;
    }}</Views>
    <button className={styles.reset} aria-expanded={expanded} onClick={()=>setQuery({all:expanded?"":"1"})}>
      {expanded ? "Show fewer" : `Show all ${markets.length} economies`}
    </button>
    <small>World Federation of Exchanges via World Bank · Updated 16 Dec 2026</small>
    <small><SourceLink href="https://data.worldbank.org/indicator/CM.MKT.LCAP.CD">Market cap ↗</SourceLink> · <SourceLink href="https://data.worldbank.org/indicator/CM.MKT.TRAD.CD">Trading value ↗</SourceLink> · <SourceLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</SourceLink></small>
  </section>;
}
