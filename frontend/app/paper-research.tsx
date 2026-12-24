"use client";
import motion from "@/app/chart-loading.module.css";
import {Activity} from "./chart-loading";
import { Skeleton } from "./ui-skeleton";

import { useState, useSyncExternalStore } from "react";
import { withDestination } from "@/lib/access";
import Link from "next/link";
import Image from "next/image";
import { History, Play, Plus } from "lucide-react";
import styles from "./paper-research.module.css";

import { PaperResult } from "./paper-result";

export type Sample = {
  id: string; generated_at: string;
  input: { market_context: string; research_question: string };
  output: { title: string; executive_summary: string; bull_case: string; base_case: string;
    bear_case: string; confidence: string; invalidation_conditions: string[] };
  generation: { model: string; prompt_version: string; usage?: { total_tokens?: number; cost?: number } };
};

const subscribe = () => () => {};
function previewRun(action: "history" | "reuse" | "refresh", offset: number) {
  const key = "trade:paper-preview:v1";
  const saved: Sample[] = JSON.parse(sessionStorage.getItem(key) ?? "[]");
  const cached = saved.length > 0 && action !== "refresh";
  if (!cached) {
    const alternate = saved.length % 2 === 1;
    saved.unshift({
      id: "DEMO-" + crypto.randomUUID(), generated_at: new Date().toISOString(),
      input: {
        market_context: "Paper long · 0.01 BTC at $45,000. One-minute closes: $44,980 → $45,000 → $45,180 → $45,200 → $45,100. Fees: 0.10% per fill.",
        research_question: "What changed after price moved below $45,150? How do fees affect P&L?",
      },
      output: {
        title: alternate ? "Why a $1 gain leaves about $0.10" : "BTC/USD closes below $45,150",
        executive_summary: alternate ? "The two simulated fills cost $0.901 in fees on a $1 gross gain." :
          "Two closes above resistance were followed by a close $50 below it. The short series cannot confirm a trend.",
        bull_case: "A close back above $45,150 would support a reclaim.",
        base_case: "At $45,100 the simulated exit nets about $0.10 after fees.",
        bear_case: "An exact fill at the $44,500 stop would lose $5.90 after fees.",
        confidence: "Unrated demo", invalidation_conditions: ["A sustained move above $45,150 would challenge the failed breakout interpretation."],
      },
      generation: { model: "Local example", prompt_version: "demo-v1", usage: { total_tokens: 0, cost: 0 } },
    });
    sessionStorage.setItem(key, JSON.stringify(saved));
  }
  return action === "history" ? { samples: saved.slice(offset, offset + 5),
    next_offset: saved.length > offset + 5 ? offset + 5 : null } : { sample: saved[0], cached };
}

export function PaperResearch({ enabled, signedIn }: { enabled: boolean; signedIn: boolean }) {
  const local = useSyncExternalStore(subscribe,
    () => ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname), () => false);
  return <section className={`feed-card ${styles.panel}`} aria-labelledby="journal-title">
    <div className={styles.caption}>
      <Image src="/coins/btc.png" width={44} height={44} alt=""/>
      <div>Trade Analysis<small>BTC/USD · 1 min · Simulation</small></div>
      <span>{local && !enabled ? "Local demo" : "Private"}</span>
    </div>
    <h2 id="journal-title">Paper Trade Journal</h2>
    <div className={`${styles.preview} trade-scallops`}>
      <div>Simulated exit<strong>$45,100</strong><small>+$0.10 net after fees</small></div>
      <svg className={motion.draw} viewBox="0 0 240 80" role="img" aria-label="Simulated closes in USD: 44,980, 45,000, 45,180, 45,200, 45,100">
        <defs><linearGradient id="paper-area" x2="0" y2="1"><stop stopColor="#1a995b" stopOpacity=".25"/><stop offset="1" stopColor="#1a995b" stopOpacity="0"/></linearGradient></defs>
        <path d="M4 69 62 63 120 12 178 6 236 35V80H4Z" fill="url(#paper-area)"/>
        <path d="M4 69 62 63 120 12 178 6 236 35" fill="none" stroke="#137347" strokeWidth="2.5"/>
        {[[4,69],[62,63],[120,12],[178,6],[236,35]].map(([x,y])=><circle key={x} cx={x} cy={y} r="3.5" fill="#137347"/>)}
      </svg>
    </div>
    {enabled || local ? <JournalRuns key={enabled ? "live" : "demo"} demo={!enabled} /> : <>
      <p>{signedIn ? "Pilot access required." :
        <><Link className="underline" href={withDestination("/login", "/research#journal-title")}>Sign in</Link> with the pilot account.</>}</p>
      <div className={styles.actions}>
        <button disabled>Saved runs</button>
        <button disabled>Run or reuse</button>
        <button disabled>Generate fresh</button>
      </div>
    </>}
  </section>;
}

function JournalRuns({ demo }: { demo: boolean }) {
  const [selected, select] = useState<Sample | null>(null);
  const [runs, setRuns] = useState<Sample[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  async function load(action: "history" | "reuse" | "refresh", offset = 0) {
    if (busy) return;
    const history = action === "history";
    if (action === "refresh" && !window.confirm(demo ? "Save another local example? No credits will be used." :
      "Spend OpenRouter credits to save a new analysis?")) return;
    setBusy(true);
    setStatus(demo ? "Loading examples…" : history ? "Loading saved runs…" : "Checking the research API…");
    try {
      if (demo) {
        const result = previewRun(action, offset);
        const examples = result.samples ?? [result.sample!];
        setRuns(old => offset ? [...old, ...examples] : examples);
        if (!history) select(examples[0]);
        setNext(result.next_offset ?? null);
        setStatus(history ? "" : result.cached ? "Latest example reused." : "Example saved.");
        return;
      }
      const response = await fetch("/api/paper-trades?" + (history ? "offset=" + offset : "action=" + action),
        { cache: "no-store", ...(!history && { method: "POST", headers: { "X-Paper-Action": "generate" } }) });
      if (!response.ok) {
        if ([401, 403].includes(response.status)) {
          setRuns([]); setNext(null); setStatus("Sign in with the pilot account to continue."); return;
        }
        throw new Error();
      }
      const data = await response.json();
      const samples: Sample[] = history ? data.samples : [data.sample];
      if (!Array.isArray(samples) || samples.some(s => !s?.output?.title ||
        !Array.isArray(s.output.invalidation_conditions) || !s.input || !s.generation)) throw new Error();
      setRuns(old => offset ? [...old, ...samples.filter(s => !old.some(r => r.id === s.id))] : samples);
      if (!history) select(samples[0]);
      setNext(history ? data.next_offset : null);
      setStatus(history ? (samples.length ? "" : "No saved runs yet.") :
        data.cached ? "Reused a saved run. No new charge." : "New analysis saved.");
    } catch {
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
    {runs.map(sample => <button className={styles.run} key={sample.id} onClick={() => select(sample)}>
      <span>{sample.output.title}<time dateTime={sample.generated_at}>{new Date(sample.generated_at).toLocaleString()} · {sample.generation.model}</time></span>
      <span aria-hidden>→</span>
    </button>)}
    {selected && <PaperResult sample={selected} runs={runs} select={select} demo={demo} close={() => select(null)} />}
    {next != null && <button disabled={busy} onClick={() => load("history", next)}>Load older runs</button>}
  </>;
}
