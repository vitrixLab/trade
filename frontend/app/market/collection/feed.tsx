"use client";

import { SourceLink } from "@/app/source-link";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { paginate } from "../../pagination";
import Link from "next/link";
import Image from "next/image";
import { Flame } from "lucide-react";
import { names, useActivity, rankPairs, sorts, views, type Activity } from "./activity";
import { ArrowLeft, Bookmark, Download, FileText, Link2, Newspaper, RefreshCw } from "lucide-react";
import { minuteChange, MinuteChange, collectionUrl, useCollection } from "../../market-collection";
import { displayTime, sourcePath, type Series } from "@/lib/collection";
import { chartPairs } from "@/lib/chart-data";
import { CollectionPlaceholders } from "./placeholders";
import styles from "./feed.module.css";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 8,
});
const pnlUsd = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 8, signDisplay: "exceptZero",
});
const storageKey = "trade:collection:bookmarks";
const icons: Record<string, string> = { XAUUSD: "Au", BTCUSD: "₿", ETHUSD: "Ξ", EURUSD: "€" };

const compactUsd = new Intl.NumberFormat("en-US", {
  style:"currency", currency:"USD", notation:"compact", maximumFractionDigits:2,
});

function PairLogo({symbol}: {symbol:Series["symbol"]}) {
  const [failed,setFailed] = useState(false);
  const base = symbol.slice(0,-3);
  if (failed || symbol === "XAUUSD" || symbol === "EURUSD") {
    return <span aria-hidden="true" className={styles.avatar} data-symbol={symbol}>{icons[symbol] ?? base}</span>;
  }
  return <Image src={`/coins/${base.toLowerCase()}.png`} width={46} height={46} alt=""
    className={styles.logo} onError={()=>setFailed(true)}/>;
}

function Post({ row, saved, toggle, activity, hot }: {
  row: Series; saved: boolean; toggle: () => void; activity?:Activity; hot:boolean;
}) {
  const { symbol, observation, lastAttempt, provider, unit, kind } = row;
  const percent = minuteChange(row);
  const change = percent ?? 0;
  const delta = percent === null ? null : Number(observation?.value) - Number(row.minuteBaseline);
  const movement = change > 0 ? "gain" : change < 0 ? "loss" : undefined;
  const [copy, setCopy] = useState("");
  const warning = lastAttempt?.status === "error" || lastAttempt?.status === "empty";
  async function share() {
    const href = new URL(window.location.href);
    href.search = "";
    href.hash = symbol;
    try {
      await navigator.clipboard.writeText(href.href);
      setCopy("Link copied");
    } catch {
      setCopy(href.href);
    }
  }

  return <article id={symbol} aria-labelledby={symbol + "-title"} data-movement={movement}
    className={movement ? `${styles.card} trade-scallops` : styles.card}>
    <div className={styles.byline}>
      <PairLogo symbol={symbol}/>
      <div>
        <h2 id={symbol + "-title"}>{symbol.slice(0,-3)} / USD{hot && <span className={styles.hot}><Flame aria-hidden="true" size={15}/>Hot</span>}</h2>
        <p>{observation?.provider ?? provider} · {kind}</p>
      </div>
      {chartPairs.some(p => p.symbol === symbol) && <Link className="ml-auto underline" href={"/evidence/"+symbol.toLowerCase()} prefetch={false} aria-label={"Chart for "+symbol}>Chart</Link>}
    </div>
    <div className={styles.quote}>
      <div className="text-sm">{observation ? "Last saved value" : "No saved value"}</div>
      <div className={styles.price}>
        <p>{observation ? usd.format(Number(observation.value)) : "Unavailable"}</p>
        {delta !== null && <div className={styles.pnl}>
          <span><small>1m P&amp;L / unit</small> {pnlUsd.format(delta)}</span>
          <MinuteChange row={row} plain/>
        </div>}
      </div>
      <div className="text-sm">{unit}</div>
    </div>
    {warning && <p className={styles.warning}>
      Latest retrieval {lastAttempt.status === "error" ? "failed" : "returned no data"}.{observation && " Showing the last saved value."}
    </p>}
    <div className={styles.times}>
      {activity && <p className={styles.activity}>
        <span>24h volume <strong>{compactUsd.format(activity.volume)}</strong></span>
        <span>24h change <strong data-sign={Math.sign(activity.change)}>
          {activity.change > 0 ? "+" : ""}{activity.change.toFixed(2)}%
        </strong></span>
      </p>}
      {observation && <p>Observed <time dateTime={observation.observedAt}>{displayTime(observation.observedAt)}</time></p>}
      {lastAttempt && <p>Last attempt <time dateTime={lastAttempt.retrievedAt}>{displayTime(lastAttempt.retrievedAt)}</time></p>}
    </div>
    <div className={styles.actions}>
      <button onClick={toggle} aria-pressed={saved} aria-label={(saved ? "Saved " : "Save ") + symbol}>
        <Bookmark size={17} fill={saved ? "currentColor" : "none"} />{saved ? "Saved" : "Save"}
      </button>
      <Link prefetch={false} href={sourcePath(symbol)}><FileText size={17} />Source<span className="sr-only"> for {symbol}</span></Link>
      <button onClick={share}><Link2 size={17} />Copy link<span className="sr-only"> for {symbol}</span></button>
    </div>
    <p aria-live="polite" className="break-all px-5 pb-4 text-sm empty:p-0">{copy}</p>
  </article>;
}

function downloadCollection() {
  if (!window.confirm("Download the market collection as market-collection.json?")) return;
  const link = document.createElement("a");
  link.href = collectionUrl;
  link.download = "market-collection.json";
  link.click();
}

export function CollectionFeed() {
  const { series, failed, loading, refresh } = useCollection();
  const [saved, setSaved] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
      return Array.isArray(data) ? data.filter(item => typeof item === "string") : [];
    } catch { return []; }
  });
  const query = useSearchParams();
  const onlySaved = query.has("saved");
  const {tickers,retry} = useActivity();
  const view = query.get("view") ?? "all";
  const sort = query.get("sort") ?? "newest";
  const [search,setSearch] = useState(() => query.get("q") ?? "");
  useEffect(() => {
    const restore = () => setSearch(new URL(window.location.href).searchParams.get("q") ?? "");
    window.addEventListener("popstate",restore);
    return () => window.removeEventListener("popstate",restore);
  }, []);
  const unavailable = tickers && !Object.keys(tickers).length;
  function filter(params:Record<string,string>) {
    const url = new URL(window.location.href);
    url.hash = "";
    url.searchParams.delete("page");
    for (const [key,value] of Object.entries(params)) {
      if (value) url.searchParams.set(key,value);
      else url.searchParams.delete(key);
    }
    if (params.q !== undefined) setSearch(params.q);
    window.history.replaceState(null,"",url);
    setTarget("");
  }
  const [target,setTarget] = useState("");
  const [temporary, setTemporary] = useState(false);
  const savedFilter = useRef<HTMLButtonElement>(null);
  const ready = Boolean(series?.length);
  useEffect(() => {
    const sync = () => setTarget(window.location.hash.slice(1));
    sync();
    window.addEventListener("hashchange",sync);
    return () => window.removeEventListener("hashchange",sync);
  }, []);

  function navigate(page: number, bookmarks = onlySaved) {
    const url = new URL(window.location.href);
    url.hash = "";
    if (bookmarks) url.searchParams.set("saved","1");
    else url.searchParams.delete("saved");
    if (page === 1) url.searchParams.delete("page");
    else url.searchParams.set("page",String(page));
    window.history.pushState(null,"",url);
    setTarget("");
    const heading = document.getElementById("updates-title");
    heading?.focus({preventScroll:true});
    heading?.scrollIntoView({block:"start"});
  }

  function toggle(symbol: string) {
    const next = saved.includes(symbol) ? saved.filter(s => s !== symbol) : [...saved, symbol];
    // Removing a card from the Saved view also removes its focused button.
    if (onlySaved) savedFilter.current?.focus();
    setSaved(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { setTemporary(true); }
  }
  const ranked = rankPairs(series ?? [],tickers ?? {},view,sort,search);
  const posts = ranked.posts.filter(row=>!onlySaved || saved.includes(row.symbol));
  const filtered = search || view !== "all" || sort !== "newest";
  const size = 4;
  const index = posts.findIndex(row => row.symbol === target);
  const requested = index < 0 ? query.get("page") ?? "1" : String(1 + Math.floor(index / size));
  const {entries,current,pages} = paginate(posts,requested,size);
  useEffect(() => {
    if (ready && target) document.getElementById(target)?.scrollIntoView();
  }, [ready,target,current]);

  return <div className={`feed-layout ${styles.layout}`}>
    <div className={styles.sidebar}>
      <Link href="/research"><ArrowLeft />Research</Link>
      <h1>Market data collection</h1>
      <Link className="mb-2 px-3 underline" href="/evidence">Pair charts</Link>
      <div className={styles.filters}>
        <button aria-pressed={!onlySaved} onClick={() => navigate(1,false)}><Newspaper />Feed</button>
        <button ref={savedFilter} aria-pressed={onlySaved} onClick={() => navigate(1,true)}><Bookmark />Saved</button>
        <button type="button" onClick={downloadCollection}><Download />Raw JSON</button>
      </div>
      <SourceLink className="underline" href="https://cryptologos.cc/logos/">Logos by CryptoLogos</SourceLink>
      <p>Bookmarks follow instruments {temporary ? "for this visit only" : "on this browser"}.</p>
    </div>
    <section aria-label="Market updates" className="min-w-0 space-y-4">
      <div className={styles.toolbar}>
        <div>
          <h2 id="updates-title" tabIndex={-1} className="scroll-mt-5">{onlySaved ? "Saved instruments" : "Latest observations"}</h2>
          <p role="status">{loading ? "Reading storage…" : failed ? "Storage unavailable. " + (ready ? "Showing the previous snapshot." : "Try refreshing.") :
            !ready ? "No observations collected yet." : `${posts.length} ${posts.length === 1 ? "pair" : "pairs"} · Updates every minute`}</p>
        </div>
        <button disabled={loading} onClick={()=>{ refresh(); retry(); }}><RefreshCw size={16}/> Refresh</button>
      </div>
      <div className={styles.controls}>
        <div className={styles.inputs}>
          <input type="search" aria-label="Search pairs" placeholder="Search coin or pair" value={search}
            onChange={event=>filter({q:event.target.value})}/>
          <select aria-label="Sort pairs" value={sort} onChange={event=>filter({sort:event.target.value})}>
            {Object.entries(sorts).map(([key,label])=><option value={key} key={key}>{label}</option>)}
          </select>
        </div>
        <div role="group" aria-label="Market filters" className={styles.views}>
          {Object.entries(views).map(([key,label])=><button key={key} aria-pressed={view===key}
            onClick={()=>filter({view:key==="all" ? "" : key,
              sort:key==="hot" ? "volume" : key==="up" ? "rise" : key==="down" ? "fall" : ""})}>
            {key==="hot" && <Flame size={16} aria-hidden="true"/>}{label}
          </button>)}
        </div>
        <div className={styles.hint}>
          <span>{unavailable ? "24h activity unavailable. Retry with Refresh." :
            !tickers ? "Loading 24h activity…" : view==="up" || view==="down" ?
            "Binance.US · 24h change. Cards show 1m P&L." :
            "Hot · Top 5 crypto pairs by Binance.US 24h USD volume"}</span>
          {filtered && <button onClick={()=>filter({q:"",view:"",sort:""})}>Reset</button>}
        </div>
      </div>
      {loading && series === null && <CollectionPlaceholders />}
      {ready && !posts.length && (view==="all" || tickers) && <p aria-live="polite" className="rounded-xl bg-white p-5">
        {onlySaved && !saved.length ? "Choose Save on a feed post to follow that instrument here." :
          "No matching pairs. Try another filter or search."}
      </p>}
      {entries.map(row => <Post key={row.symbol} row={row} saved={saved.includes(row.symbol)}
        activity={tickers?.[row.symbol]} hot={ranked.hot.includes(row.symbol)} toggle={() => toggle(row.symbol)} />)}
      {pages > 1 && <nav aria-label="Pagination" className={styles.pages}>
        <button disabled={current === 1} onClick={() => navigate(current-1)}>Previous</button>
        {Array.from({length:pages},(_,i) => <button key={i} aria-label={`Page ${i+1}`}
          aria-current={current === i+1 ? "page" : undefined} onClick={() => navigate(i+1)}>{i+1}</button>)}
        <button disabled={current === pages} onClick={() => navigate(current+1)}>Next</button>
      </nav>}
    </section>
  </div>;
}
