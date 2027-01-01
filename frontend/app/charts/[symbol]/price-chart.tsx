"use client";
import {PlotLoading} from "./plot-loading";
import { Skeleton } from "../../ui-skeleton";

import { useEffect, useRef, useState } from "react";
import { CandlestickSeries, ColorType, createChart, HistogramSeries, LineSeries, type UTCTimestamp } from "lightweight-charts";
import { CandlestickChart, ChartLine, Scan } from "lucide-react";
import { intervals, type Bar, type Interval } from "@/lib/chart-data";
import { ResearchTools } from "./research-tools";
import { PaperCheck } from "./paper-check";
import styles from "./chart.module.css";

const green = "#097b63", red = "#c04350";
const clock = (time:number) => new Date(time*1000).toISOString().slice(0,16).replace("T"," ")+" UTC";
const number = new Intl.NumberFormat("en-US",{maximumFractionDigits:8});

function Plot({bars, line}: {bars:Bar[]; line:boolean}) {
  const inspect = useRef<(index:number) => void>(() => {});
  const [announcement, announce] = useState("");
  const host = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState<number>();
  const [reset, setReset] = useState(0);
  const latest = bars[bars.length-1];
  const selected = bars.find(b => b.time === cursor) ?? latest;
  const precision = latest.close < 1 ? 6 : latest.close < 100 ? 4 : 2;
  const price = (v:number) => v.toLocaleString("en-US",{minimumFractionDigits:precision, maximumFractionDigits:precision});
  const change = (selected.close / selected.open - 1) * 100;
  const data = useRef(bars);
  useEffect(() => { data.current = bars; }, [bars]);

  const update = useRef<(rows:Bar[]) => void>(() => {});
  useEffect(() => {
    const node = host.current!;
    const chart = createChart(node, {
      autoSize:true, layout:{background:{type:ColorType.Solid,color:"#ffffff"},textColor:"#556760",fontSize:11},
      grid:{vertLines:{color:"#f0f3f2"},horzLines:{color:"#e9eeec"}},
      rightPriceScale:{borderVisible:false,scaleMargins:{top:0.09,bottom:0.24}},
      timeScale:{timeVisible:true,secondsVisible:false,borderColor:"#dae4df",rightOffset:3},
      kineticScroll:{touch:!window.matchMedia("(prefers-reduced-motion: reduce)").matches, mouse:false},
      handleScroll:{vertTouchDrag:false},
    });
    const priceFormat = {type:"price" as const,precision,minMove:10 ** -precision};
    const prices = line ? chart.addSeries(LineSeries,{color:green,lineWidth:2,priceFormat})
      : chart.addSeries(CandlestickSeries,{upColor:green,downColor:red,wickUpColor:green,wickDownColor:red,borderVisible:false,priceFormat});
    const volumes = chart.addSeries(HistogramSeries,{priceScaleId:"volume",priceFormat:{type:"volume"},lastValueVisible:false,priceLineVisible:false});
    volumes.priceScale().applyOptions({scaleMargins:{top:0.82,bottom:0}});
    update.current = rows => {
      prices.setData(rows.map(b => ({...b,time:b.time as UTCTimestamp,value:b.close})));
      volumes.setData(rows.map(b => ({time:b.time as UTCTimestamp,value:b.volume,color:b.close >= b.open ? "#9ad8c6" : "#edb2b8"})));
    };
    update.current(data.current);
    const count = data.current.length;
    chart.timeScale().setVisibleLogicalRange({from:Math.max(0,count-(node.clientWidth<420?32:70)),to:count+2});
    inspect.current = index => {
      const bar = data.current[index];
      const scale = chart.timeScale();
      const range = scale.getVisibleLogicalRange();
      if (range && (index < range.from || index > range.to)) {
        const width = range.to - range.from;
        const from = Math.max(0, Math.min(index - width / 2, data.current.length - width));
        scale.setVisibleLogicalRange({from, to:from+width});
      }
      chart.setCrosshairPosition(bar.close, bar.time as UTCTimestamp, prices);
      setCursor(bar.time);
      announce(clock(bar.time)+", open "+bar.open+", high "+bar.high+", low "+bar.low+", close "+bar.close+", volume "+bar.volume);
    };
    chart.subscribeCrosshairMove(event => setCursor(typeof event.time === "number" ? event.time : undefined));
    return () => { chart.remove(); };
  }, [line,precision,reset]);
  useEffect(() => { update.current(bars); }, [bars]);

  return <>
    <div className={styles.legend}>
      <time dateTime={new Date(selected.time*1000).toISOString()}>{clock(selected.time)}</time>
      <strong style={{color:change<0?red:green}}>{change>0?"+":""}{change.toFixed(2)}% per bar</strong>
    </div>
    <dl className={styles.values}>
      {(["open","high","low","close","volume"] as const).map(key =>
        <div key={key}><dt>{key}</dt><dd>{key==="volume"?number.format(selected.volume):price(selected[key])}</dd></div>)}
    </dl>
    <p aria-live="polite" aria-atomic="true" className="sr-only">{announcement}</p>
    <div className={styles.plot} ref={host} tabIndex={0} role="group" aria-label="Price and volume. Use left and right arrows to inspect bars."
      onKeyDown={event => {
        if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
        event.preventDefault();
        const next = bars.indexOf(selected)+(event.key==="ArrowLeft"?-1:1);
        const index = event.key === "Home" ? 0 : event.key === "End" ? bars.length-1 : next;
        if (bars[index]) inspect.current(index);
      }} />
    <PlotHelp reset={() => {setCursor(undefined); announce("Latest bar selected"); setReset(n => n+1);}}/>
  </>;
}

function PlotHelp({reset}:{reset?:()=>void}) {
  return <div className={styles.legend}>
      <span>Drag to pan · Scroll or pinch to zoom</span>
      <span>Arrow keys inspect bars. Home and End jump to the first and latest.</span>
      <button disabled={!reset} onClick={reset}><Scan size={16}/> Reset view</button>
    </div>;
}

function History({symbol,interval,line}:{symbol:string;interval:Interval;line:boolean}) {
  const [bars,setBars] = useState<Bar[]>([]);
  const [failed,setFailed] = useState(false);
  const [retry,setRetry] = useState(0);
  const [capturedAt,setCapturedAt] = useState(0);
  const [paused,setPaused] = useState(false);
  const [table,setTable] = useState(false);
  useEffect(() => {
    if (paused) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const res = await fetch("/api/market/candles?"+new URLSearchParams({symbol,interval}),{cache:"no-store",signal:controller.signal});
        if (!res.ok) throw new Error();
        const result = await res.json();
        if (result.symbol !== symbol || result.interval !== interval || !result.bars?.length) throw new Error();
        if (!controller.signal.aborted) {setBars(result.bars);setCapturedAt(result.capturedAt ?? Date.now());setFailed(false);}
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        if (!controller.signal.aborted) timer=setTimeout(load,60000);
      }
    }
    void load();
    return () => {controller.abort();clearTimeout(timer);};
  },[symbol,interval,retry,paused]);
  return <>
    {failed && <p role="alert" className={styles.warning}>History unavailable. {bars.length>0 && "Showing previous bars."} <button onClick={()=>{if(!bars.length) setFailed(false);setPaused(false);setRetry(n=>n+1);}}>Retry</button></p>}
    {(bars.length > 0 || !failed) && <>
      <div className={styles.tools}>
        <button disabled={!bars.length} aria-pressed={table} onClick={()=>setTable(!table)}>{table ? "Back to chart" : "Data table"}</button>
        <button disabled={!bars.length} onClick={()=>setPaused(!paused)}>{paused ? "Resume updates" : "Pause updates"}</button>
      </div>
      <PaperCheck symbol={symbol} interval={interval}>
        {paused ? <ResearchTools symbol={symbol} interval={interval} bars={bars} capturedAt={capturedAt}/>
          : <p className={styles.note}>Pause updates to compare pairs or export a snapshot.</p>}
      </PaperCheck>
      {table && <div className={styles.table} role="region" aria-label="Scrollable bar history" tabIndex={0}>
        <table>
          <caption>{symbol} / {interval} / USD prices / Volume in {symbol.slice(0,-3)} / Newest first</caption>
          <thead><tr>{["Start (UTC)","Open","High","Low","Close","Volume"].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{bars.slice().reverse().map(b=><tr key={b.time}>
            <th scope="row">{clock(b.time).slice(0,16)}</th>
            {[b.open,b.high,b.low,b.close,b.volume].map((value,i)=><td key={i}>{number.format(value)}</td>)}
          </tr>)}</tbody>
        </table>
      </div>}
    </>}
    {bars.length ? !table && <Plot key={String(line)} bars={bars} line={line}/> : !failed &&
      <div role="group" aria-label="Loading chart" aria-busy="true">
        <div className={styles.legend}><Skeleton width="42%" height={18}/><Skeleton width="25%" height={18}/></div>
        <div className={styles.values} aria-hidden="true">{[0,1,2,3,4].map(i=><div key={i} className={styles.metric}><Skeleton width="72%" height={7}/><Skeleton width="100%" height={10}/></div>)}</div>
        <div className={styles.plot}><PlotLoading line={line} label="Fetching price history"/></div>
        <PlotHelp/>
      </div>}
  </>;
}

export function PriceChart({symbol,children}:{children?:React.ReactNode;symbol:string}) {
  const [interval,setInterval] = useState<Interval>("1h");
  const [line,setLine] = useState(false);
  return <section className={styles.panel} aria-label={symbol+" chart"}>
    <div className={styles.controls}>
      <div role="group" aria-label="Bar interval">{intervals.map(i=><button key={i} aria-pressed={interval===i} onClick={()=>setInterval(i)}>{i}</button>)}</div>
      <div role="group" aria-label="Chart style">
        <button aria-label="Candlesticks" title="Candlesticks" aria-pressed={!line} onClick={()=>setLine(false)}><CandlestickChart size={18}/> Candlesticks</button>
        <button aria-label="Line chart" title="Line chart" aria-pressed={line} onClick={()=>setLine(true)}><ChartLine size={18}/> Line</button>
      </div>
    </div>
    <History key={symbol+interval} symbol={symbol} interval={interval} line={line}/>
    {children}
  </section>;
}
