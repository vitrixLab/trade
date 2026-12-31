"use client";
import {Activity} from "./chart-loading";
import { Skeleton } from "./ui-skeleton";

import { memoAccess } from "./market-memos";
import { useRef, useState, useSyncExternalStore } from "react";
import { withDestination } from "@/lib/access";
import Link from "next/link";
import { LivePair, PairFeed } from "./live-pair";
import { MarketAnalysis } from "./market-analysis";
import type { MarketSnapshot } from "@/lib/analysis-market";
import { chartPairs } from "@/lib/chart-data";
import { money, type PaperPair, type Scenario } from "@/lib/paper-scenario";
import { History, Play, Plus } from "lucide-react";
import styles from "./paper-research.module.css";

import { PairIcon, PaperResult } from "./paper-result";

export type Sample = {
  snapshot?: MarketSnapshot;
  id: string; generated_at: string;
  input: { market_context: string; research_question: string };
  output: { title: string; executive_summary: string; bull_case: string; base_case: string;
    bear_case: string; confidence: string; invalidation_conditions: string[] };
  generation: { model: string; prompt_version: string; usage?: { total_tokens?: number; cost?: number } };
};

const subscribe = () => () => {};
function previewRun(sim: Scenario, action: "history" | "reuse" | "refresh", offset: number) {
  const { symbol, label, asset, size, closes, levels } = sim;
  const key = "trade:paper-preview:v1" + (symbol === "BTCUSD" ? "" : ":" + symbol);
  const resistance = money(levels[0]);
  const saved: Sample[] = JSON.parse(sessionStorage.getItem(key) ?? "[]");
  const cached = saved.length > 0 && action !== "refresh";
  if (!cached) {
    const alternate = saved.length % 2 === 1;
    saved.unshift({
      id: "DEMO-" + crypto.randomUUID(), generated_at: new Date().toISOString(),
      input: {
        market_context: `Paper long · ${size} ${asset} at ${money(closes[1])}. One-minute closes: ${closes.map(money).join(' -> ')}. Fees: 0.10% per fill.`,
        research_question: `What changed after price moved below ${resistance}? How do fees affect P&L?`,
      },
      output: {
        title: alternate ? "Why a $1 gain leaves about $0.10" : `${label} closes below ${resistance}`,
        executive_summary: alternate ? "The two simulated fills cost $0.901 in fees on a $1 gross gain." :
          `Two closes above resistance were followed by a close ${money(levels[0]-closes[4])} below it. The short series cannot confirm a trend.`,
        bull_case: `A close back above ${resistance} would support a reclaim.`,
        base_case: `At ${money(closes[4])} the simulated exit nets about $0.10 after fees.`,
        bear_case: `An exact fill at the ${money(levels[2])} stop would lose $5.90 after fees.`,
        confidence: "Unrated demo", invalidation_conditions: [`A sustained move above ${resistance} would challenge the failed breakout interpretation.`],
      },
      generation: { model: "Local example", prompt_version: "demo-v1", usage: { total_tokens: 0, cost: 0 } },
    });
    sessionStorage.setItem(key, JSON.stringify(saved));
  }
  return action === "history" ? { samples: saved.slice(offset, offset + 5),
    next_offset: saved.length > offset + 5 ? offset + 5 : null } : { sample: saved[0], cached };
}

export function PaperResearch({ enabled, signedIn, simulation, onPair }: { simulation: Scenario; onPair: (pair: PaperPair) => void; enabled: boolean; signedIn: boolean }) {
  const { symbol, label, closes } = simulation;
  const [market, setMarket] = useState(enabled);
  const demo = !enabled || symbol !== "BTCUSD";
  const local = useSyncExternalStore(subscribe,
    () => ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname), () => false);
  return <section className={`feed-card ${styles.panel}`} aria-labelledby="journal-title">
    <div className={styles.caption}>
      <PairIcon asset={simulation.asset}/>
      <div>Trade Analysis<small>{label} · {market ? "Market analysis" : "1 min simulation"}</small></div>
      <span>{market ? (enabled ? "AI pilot" : "Market data") : demo && (local || enabled) ? "Local demo" : "Private"}</span>
    </div>
    <h2 id="journal-title">Paper Trade Journal</h2>
    <label className="mb-4 flex items-center justify-between gap-3 text-sm font-semibold">
      Trading pair
      <select className="min-h-11 rounded-lg border border-slate-300 bg-white px-3" value={symbol}
        onChange={event => onPair(event.target.value as PaperPair)}>
        {chartPairs.map(pair => <option key={pair.symbol} value={pair.symbol}>{pair.label}</option>)}
      </select>
    </label>
    <PairFeed key={symbol} symbol={symbol}>
    <LivePair/>
    <div className={styles.actions} role="group" aria-label="Analysis mode">
      <button aria-pressed={market} onClick={() => setMarket(true)}>Market analysis</button>
      <button aria-pressed={!market} onClick={() => setMarket(false)}>Simulation</button>
    </div>
    {market ? <MarketAnalysis key={symbol} simulation={simulation} enabled={enabled}/> : <>
    <div className={`${styles.preview} trade-scallops`}>
      <div>Simulated exit<strong>{money(closes[4])}</strong><small>+$0.10 net after fees</small></div>
    </div>
    {enabled || local ? <JournalRuns key={demo ? symbol : "live"} simulation={simulation} demo={demo} /> : <>
      <p>{signedIn ? "Pilot access required." :
        <><Link className="underline" href={withDestination("/login", "/research#journal-title")}>Sign in</Link> with the pilot account.</>}</p>
      <div className={styles.actions}>
        <button disabled>Saved runs</button>
        <button disabled>Run or reuse</button>
        <button disabled>Generate fresh</button>
      </div>
    </>}
    </>}
    </PairFeed>
  </section>;
}

function JournalRuns({ demo, simulation }: { demo: boolean; simulation: Scenario }) {
  const [selected, select] = useState<Sample | null>(null);
  const [runs, setRuns] = useState<Sample[]>([]);
  const scope = useRef<string | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  function discard() {
    scope.current = null;
    setRuns([]); select(null); setNext(null);
    setStatus("Session changed or unavailable. Reopen saved runs.");
  }
  async function show(sample: Sample) {
    if (!demo) {
      try {
        if ((await memoAccess()).scope !== scope.current) return discard();
      } catch { return discard(); }
    }
    select(sample);
  }
  async function load(action: "history" | "reuse" | "refresh", offset = 0) {
    if (busy) return;
    const history = action === "history";
    if (action === "refresh" && !window.confirm(demo ? "Save another local example? No credits will be used." :
      "Spend OpenRouter credits to save a new analysis?")) return;
    setBusy(true);
    setStatus(demo ? "Loading examples…" : history ? "Loading saved runs…" : "Checking the research API…");
    try {
      if (demo) {
        const result = previewRun(simulation, action, offset);
        const examples = result.samples ?? [result.sample!];
        setRuns(old => offset ? [...old, ...examples] : examples);
        if (!history) select(examples[0]);
        setNext(result.next_offset ?? null);
        setStatus(history ? "" : result.cached ? "Latest example reused." : "Example saved.");
        return;
      }
      const current = (await memoAccess()).scope;
      if (scope.current && current !== scope.current) return discard();
      scope.current = current;
      const response = await fetch("/api/paper-trades?" + (history ? "offset=" + offset : "action=" + action),
        { cache: "no-store", method: history ? "GET" : "POST",
          headers: { "X-Memo-Scope": current, ...(!history && { "X-Paper-Action": "generate" }) } });
      if (!response.ok) {
        if ([401, 403].includes(response.status)) {
          setRuns([]); setNext(null); setStatus("Sign in with the pilot account to continue."); return;
        }
        throw new Error();
      }
      const data = await response.json();
      if ((await memoAccess()).scope !== current) return discard();
      const samples: Sample[] = history ? data.samples : [data.sample];
      if (!Array.isArray(samples) || samples.some(s => !s?.output?.title ||
        !Array.isArray(s.output.invalidation_conditions) || !s.input || !s.generation)) throw new Error();
      setRuns(old => offset ? [...old, ...samples.filter(s => !old.some(r => r.id === s.id))] : samples);
      if (!history) select(samples[0]);
      setNext(history ? data.next_offset : null);
      setStatus(history ? (samples.length ? "" : "No saved runs yet.") :
        data.cached ? "Reused a saved run. No new charge." : "New analysis saved.");
    } catch {
      if (!demo) { setRuns([]); select(null); setNext(null); }
      setStatus(demo ? "Enable browser storage to test local runs." : "Couldn’t verify the result. Check saved runs before generating again.");
    } finally { setBusy(false); }
  }
  return <>
    <div className={styles.actions}>
      <button disabled={busy} onClick={() => load("history")}><History aria-hidden size={17}/>Saved runs</button>
      <button disabled={busy} onClick={() => load("reuse")}><Play aria-hidden size={16}/>Run or reuse</button>
      <button disabled={busy} onClick={() => load("refresh")}><Plus aria-hidden size={18}/>Generate fresh</button>
    </div>
    <small>{demo ? "Free examples · Saved in this tab" :
      "New runs use OpenRouter credits. Review required."}</small>
    <p role="status">{busy ? <Activity label={status}/> : status || (runs.length ? `${runs.length} ${demo ? "sample" : "saved"} run${runs.length === 1 ? "" : "s"}` : "")}</p>
    {busy && !runs.length && <div aria-busy="true" className={styles.run}>
      <div className="grid flex-1 gap-2 py-1"><Skeleton width="80%"/><Skeleton width="55%"/></div>
    </div>}
    {runs.map(sample => <button className={styles.run} key={sample.id} onClick={() => show(sample)}>
      <span>{sample.output.title}<time dateTime={sample.generated_at}>{new Date(sample.generated_at).toLocaleString()} · {sample.generation.model}</time></span>
      <span aria-hidden>→</span>
    </button>)}
    {selected && <PaperResult simulation={simulation} sample={selected} runs={runs} select={show} demo={demo} close={() => select(null)} />}
    {next != null && <button disabled={busy} onClick={() => load("history", next)}>Load older runs</button>}
  </>;
}
