"use client";

import { createContext, useContext, useId, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChartLoading } from "./chart-loading";
import { Skeleton } from "./ui-skeleton";
import { RefreshCw } from "lucide-react";
import { money, type PaperPair } from "@/lib/paper-scenario";
import styles from "./live-pair.module.css";

type Point = { time: number; price: number };
type Feed = { source: string; points: Point[] };
const hour = 3600000;
const goldCacheKey = "trade:gold-spot:1h";

function readGoldFeed(source: string): Feed | undefined {
  try {
    const cached = JSON.parse(sessionStorage.getItem(goldCacheKey) ?? "null");
    if (cached?.source !== source || !Array.isArray(cached.points)) return;
    const points: Point[] = cached.points;
    // Match the quote API's clock tolerance so a bad cached time cannot block fresh observations.
    const latestAllowed = Date.now() + 5 * 60_000;
    if (!points.every((point, index) => Number.isSafeInteger(point?.time) &&
      point.time > 0 && point.time <= latestAllowed && Number.isFinite(point.price) &&
      point.price > 0 && (!index || point.time > points[index - 1].time))) return;
    return { source, points };
  } catch { /* Storage may be unavailable or contain invalid JSON. */ }
}

function merge(previous: Feed | undefined, source: string, history: Point[], latest: Point, span: number) {
  const prior = previous?.source === source ? previous.points : [];
  if (prior.length && prior[prior.length - 1].time > latest.time) return previous;
  const values = new Map<number, number>();
  // Retain actual ticks between completed candles. Never join different exchanges.
  for (const point of [...history, ...prior, latest]) {
    if (point.time >= latest.time - span && point.time <= latest.time &&
        Number.isFinite(point.price) && point.price > 0) values.set(point.time, point.price);
  }
  const points = Array.from(values, ([time, price]) => ({ time, price })).sort((a,b) => a.time - b.time);
  return { source, points };
}

function stamp(time: number, daily: boolean) {
  const iso = new Date(time).toISOString();
  return daily ? iso.slice(0, 10) : iso.slice(5, 19).replace("T", " ") + " UTC";
}

// Align the previous shape to the new timestamps, including the incoming tick.
// Only the presentation interpolates. The crosshair always reads provider values.
function useLineMotion(points: Point[], line: string, windowSize: number) {
  const plot = useRef<SVGSVGElement>(null);
  const previous = useRef<{ times: number[]; coords: string[]; windowSize: number } | null>(null);
  useLayoutEffect(() => {
    const old = previous.current;
    const times = points.map(p => p.time);
    const coords = line.slice(1).split("L");
    previous.current = { times, coords, windowSize };
    if (!plot.current || !old?.times.length || old.windowSize !== windowSize ||
        old.times.at(-1)! < times[0] || old.coords.join("L") === coords.join("L") ||
        matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let i = 0;
    const start = "M" + times.map(t => {
      while (i + 1 < old.times.length && old.times[i + 1] <= t) i++;
      return old.coords[i];
    }).join("L");
    for (const path of plot.current.querySelectorAll<SVGPathElement>("path[data-motion]")) {
      const suffix = path.dataset.motion ?? "";
      path.animate([{ d: 'path("' + start + suffix + '")' }, { d: 'path("' + line + suffix + '")' }],
        { duration: 650, easing: "cubic-bezier(.55, .02, .9, .48)" });
    }
  }, [line, points, windowSize]);
  return plot;
}

function useSeries(symbol: PaperPair) {
  const daily = symbol === "EURUSD";
  const gold = symbol === "XAUUSD";
  const windows = daily ? [7, 14, 30] : gold ? [5, 15, 60] : [1, 6, 24];
  const unit = daily ? 24 * hour : gold ? 60000 : hour;
  const suffix = daily ? "D" : gold ? "m" : "H";
  const span = windows[2] * unit;
  const [windowSize, setWindowSize] = useState(windows[2]);
  const [feed, setFeed] = useState<Feed>();
  const [error, setError] = useState(false);
  const [manual, setManual] = useState(false);
  const [slow, setSlow] = useState(false);
  const [revision, refresh] = useState(0);
  const label = symbol.slice(0, -3) + "/USD";

  // Persist only the series accepted by merge, including its source and newest timestamp.
  useEffect(() => {
    if (!gold || !feed) return;
    try {
      sessionStorage.setItem(goldCacheKey, JSON.stringify(feed));
    } catch { /* In-memory ticks still work when storage is disabled. */ }
  }, [feed, gold]);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let loading = false;
    let patience: ReturnType<typeof setTimeout>;
    async function poll() {
      if (loading || document.hidden || controller.signal.aborted) return;
      clearTimeout(timer);
      loading = true;
      patience = setTimeout(() => setSlow(true), 3000);
      try {
        const response = await fetch("/api/pair-analysis?chart=1&symbol=" + symbol,
          { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error();
        const data = await response.json();
        const latest = { time: Date.parse(data.observedAt), price: data.price };
        if (data.symbol !== symbol || !Number.isFinite(latest.time) || !Number.isFinite(latest.price) ||
            latest.price <= 0 || !data.source) throw new Error();
        if (controller.signal.aborted) return;
        const saved = gold ? readGoldFeed(data.source) : undefined;
        setFeed(old => merge(old ?? saved, data.source, data.history ?? [], latest, span));
        setError(false);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        clearTimeout(patience);
        loading = false;
        if (!controller.signal.aborted) {
          setSlow(false);
          setManual(false);
          timer = setTimeout(poll, daily ? 900000 : 10000);
        }
      }
    }
    void poll();
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearTimeout(timer);
      clearTimeout(patience);
      controller.abort();
      document.removeEventListener("visibilitychange", poll);
    };
  }, [daily, gold, revision, span, symbol]);

  const all = feed?.points ?? [];
  const last = all.at(-1);
  const points = last ? all.filter(p => p.time >= last.time - windowSize * unit) : [];
  return { daily, gold, windows, suffix, windowSize, setWindowSize, feed, error, manual, setManual,
    slow, refresh, label, setError, last, points };
}

const SeriesContext = createContext<ReturnType<typeof useSeries> | null>(null);

export function PairFeed({ symbol, children }: { symbol: PaperPair; children: React.ReactNode }) {
  const series = useSeries(symbol);
  return <SeriesContext.Provider value={series}>{children}</SeriesContext.Provider>;
}

export function usePairFeed() {
  const series = useContext(SeriesContext);
  if (!series) throw new Error("PairFeed is required");
  return series;
}

export function LivePair() {
  const { daily, gold, windows, suffix, windowSize, setWindowSize, feed, error, manual, setManual,
    slow, refresh, label, setError, last, points } = usePairFeed();
  const gradient = useId();
  const [cursor, setCursor] = useState<number>();
  const first = points[0];
  const prices = points.map(p => p.price);
  const min = Math.min(...prices), max = Math.max(...prices);
  const x = (p: Point) => 8 + 584 * (p.time - first.time) / ((last?.time ?? 0) - first.time || 1);
  const y = (p: Point) => max === min ? 88 : 158 - 140 * (p.price - min) / (max - min);
  const line = points.map((p,i) => (i ? "L" : "M") + x(p) + " " + y(p)).join(" ");
  const plot = useLineMotion(points, line, windowSize);
  function inspect(event: React.PointerEvent<SVGSVGElement>) {
    if (!last) return;
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = ((event.clientX - box.left) / box.width * 600 - 8) / 584;
    setCursor(first.time + ratio * (last.time - first.time));
  }
  const index = cursor === undefined ? points.length - 1 : points.reduce((best,p,i) =>
    Math.abs(p.time - cursor) < Math.abs(points[best].time - cursor) ? i : best, 0);
  const focus = points[index];
  const delta = last ? last.price - first.price : 0;
  const direction = delta > 0 ? "up" : delta < 0 ? "down" : "flat";

  const pending = !last && !error;
  const message = pending && slow ? "Taking longer than usual. You can still switch pairs."
    : error ? (last ? "Update failed. Showing the last observation." : "Price feed unavailable. Try again.")
    : manual ? (slow ? "Still checking the feed…" : "Refreshing " + label + "…")
    : daily ? "Checks every 15 minutes for new ECB rates." : "Checks every 10 seconds. Prices move on new observations.";
  return <section aria-label={label + " market chart"} data-direction={direction}
    className={`${styles.card} trade-scallops`}>
    <div className={styles.row}>
      <b>{label} · {daily ? "Daily reference" : "Market price"}</b>
      <button type="button" disabled={pending || manual} aria-busy={pending || manual}
        onClick={() => { setManual(true); setError(false); refresh(v => v + 1); }}
        aria-label={"Check " + label + " quote"}>
        <RefreshCw size={15}/> {error ? "Retry" : "Refresh"}
      </button>
    </div>
    <div aria-busy={pending || manual}>
      <div className={styles.row}>
        {last ? <strong key={last.price}>{money(last.price)}</strong> :
          <strong className={styles.placeholder}>{pending ? <Skeleton width="5em" height=".85em"/> : "—"}</strong>}
        {pending && <Skeleton width="8rem"/>}
        {points.length > 1 && <b className={styles.change}>
          {delta > 0 ? "▲ +" : delta < 0 ? "▼ −" : ""}{money(Math.abs(delta))}
          {" ("}{(100 * delta / first.price).toFixed(2)}%)
        </b>}
      </div>
      <small className={styles.source}>{last ? feed?.source + " · " + stamp(last.time, daily)
        : pending ? <Skeleton width="65%"/> : "No current quote"}</small>
      <div className={styles.row}>
        <div role="group" aria-label="Chart window">
          {windows.map(n => <button key={n} aria-pressed={windowSize === n}
            onClick={() => { setWindowSize(n); setCursor(undefined); }}>{n}{suffix}</button>)}
        </div>
        <small>{daily ? "Daily rates" : gold ? "Tab history" : "5 min closes + trades"}</small>
      </div>
      {last && points.length > 1 ? <>
        <div className={styles.readout}>{cursor === undefined
          ? "Low " + money(min) + " · High " + money(max)
          : money(focus.price) + " · " + stamp(focus.time, daily)}</div>
        <svg ref={plot} viewBox="0 0 600 176" preserveAspectRatio="none" className={styles.plot}
          role="slider" tabIndex={0} aria-label={"Inspect " + label + " price history"}
          aria-valuemin={0} aria-valuemax={points.length - 1} aria-valuenow={index}
          aria-valuetext={money(focus.price) + " at " + stamp(focus.time, daily)}
          onPointerDown={inspect} onPointerMove={inspect}
          onPointerLeave={event => { if (event.pointerType !== "touch") setCursor(undefined); }}
          onBlur={() => setCursor(undefined)}
          onKeyDown={event => {
            const targets: Record<string, number> = { ArrowLeft: index - 1, ArrowDown: index - 1,
              ArrowRight: index + 1, ArrowUp: index + 1, Home: 0, End: points.length - 1 };
            if (event.key === "Escape") setCursor(undefined);
            if (Object.hasOwn(targets, event.key)) {
              event.preventDefault();
              setCursor(points[Math.max(0, Math.min(points.length - 1, targets[event.key]))].time);
            }
          }}>
          <defs><linearGradient id={gradient} x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".22"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/>
          </linearGradient></defs>
          {[18, 88, 158].map(h => <path key={h} d={`M8 ${h}H592`} stroke="currentColor" opacity=".15" strokeDasharray="4 5"/>)}
          <g key={windowSize} className={styles.reveal}>
            <path data-motion="V176H8Z" d={line + "V176H8Z"} fill={`url(#${gradient})`}/>
            <path data-motion="" d={line} vectorEffect="non-scaling-stroke"
              stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" fill="none"/>
            <circle key={last.price} cx={x(last)} cy={y(last)} r="6" fill="currentColor" className={styles.tick}/>
          </g>
          {cursor !== undefined && <>
            <path d={`M${x(focus)} 0V176`} stroke="currentColor" strokeDasharray="5 3"/>
            <circle cx={x(focus)} cy={y(focus)} r="6" fill="white" stroke="currentColor" strokeWidth="3"/>
          </>}
        </svg>
        <div className={styles.row}><small>{stamp(first.time, daily)}</small><small>{stamp(last.time, daily)}</small></div>
      </> : <div className={styles.empty}>
        {pending ? <>
          <Skeleton width="42%"/>
          <ChartLoading shape="line" className={styles.loading}
            label={slow ? "Still waiting for " + label + " prices…" : "Loading " + label + " prices…"}/>
          <div className={styles.row}><Skeleton width="24%"/><Skeleton width="24%"/></div>
        </> : <p>{last ? "First price received. The line starts with the next observation."
          : "No price history to display."}</p>}
      </div>}
    </div>
    <small role="status">{message}</small>
  </section>;
}
