import { ArrowRight, History, LoaderCircle, Play, Plus } from "lucide-react";
import { Activity } from "./chart-loading";
import { clearMarketMemos, openMarketMemos } from "./market-memos";
import { useEffect, useRef, useState } from "react";
import type { Scenario } from "@/lib/paper-scenario";
import type { Sample } from "./paper-research";
import { PaperResult } from "./paper-result";
import styles from "./paper-research.module.css";

const actions = [
  { key: "history", label: "Saved runs", icon: History },
  { key: "reuse", label: "Run or reuse", icon: Play },
  { key: "refresh", label: "Generate fresh", icon: Plus },
] as const;
export type RunAction = typeof actions[number]["key"];

export function RunButtons({ load, loading = null }: {
  load?: (action: RunAction) => void;
  loading?: RunAction | "detail" | null;
}) {
  return <div className={styles.actions}>
    {actions.map(({ key, label, icon: Icon }) =>
      <button key={key} type="button" disabled={!load || loading !== null}
        aria-busy={loading === key} onClick={() => load?.(key)}>
        {loading === key ? <LoaderCircle className="motion-safe:animate-spin" aria-hidden size={17}/> :
          <Icon aria-hidden size={17}/>}
        {label}
      </button>)}
  </div>;
}

export function MarketAnalysis({ simulation, enabled }: { simulation: Scenario; enabled: boolean }) {
  const { symbol, label } = simulation;
  const [runs, setRuns] = useState<Sample[]>([]);
  const [selected, select] = useState<Sample | null>(null);
  const [loading, setLoading] = useState<RunAction | "detail" | null>(null);
  const busy = loading !== null;
  const [status, setStatus] = useState("");
  const url = "/api/pair-analysis?symbol=" + symbol;
  const pending = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!enabled) clearMarketMemos();
    const cancel = () => pending.current?.abort();
    window.addEventListener("pagehide", cancel);
    return () => { cancel(); window.removeEventListener("pagehide", cancel); };
  }, [enabled, symbol]);

  async function load(action: RunAction, id?: string) {
    if (busy || !enabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    pending.current = controller;
    setLoading(id !== undefined ? "detail" : action);
    setStatus("");
    let wait: ReturnType<typeof setTimeout> | undefined;
    try {
      const store = await openMarketMemos(symbol, signal);
      const saved = await store.read();
      signal.throwIfAborted();
      if (id !== undefined) {
        setRuns(saved);
        select(saved.find(run => run.id === id) ?? null);
        return;
      }
      if (action === "history" || (action === "reuse" && saved.length)) {
        setRuns(saved);
        if (action === "reuse") {
          select(saved[0]);
          setStatus("Reopened the latest saved analysis. No new charge.");
        } else if (!saved.length) setStatus("No analyses saved for " + label + " in this tab.");
        return;
      }
      if (!window.confirm("Spend OpenRouter credits on a new " + label + " analysis?")) return;
      setStatus("Preparing " + label + " analysis…");
      wait = setTimeout(() => setStatus("Still waiting for the " + label + " report…"), 8000);
      const response = await fetch(url, { cache: "no-store",
        method: "POST", signal, headers: { "X-Paper-Action": "generate", "X-Memo-Scope": store.scope },
      });
      const data = await response.json();
      if (data?.error === "quote") {
        setStatus("No recent quote available for " + label + ". No AI request was made.");
        return;
      }
      if (!response.ok) throw new Error();
      if (data.snapshot?.symbol !== symbol) throw new Error();
      // A report may arrive after the session that paid for it has ended.
      const active = await openMarketMemos(symbol, signal);
      if (active.scope !== store.scope) throw Error();
      const next = [data, ...saved];
      try {
        await active.save(next);
        setStatus("Saved in this tab.");
      } catch { setStatus("Analysis complete. Browser storage is full, so this run cannot be reused."); }
      signal.throwIfAborted();
      setRuns(next);
      select(data);
    } catch {
      setRuns([]);
      select(null);
      if (signal.aborted) return;
      setStatus("Could not verify the analysis. Check usage before retrying.");
    } finally { clearTimeout(wait); setLoading(null); }
  }

  return <>
    <p role="status">{busy && status ? <Activity label={status}/> : status}</p>
    {enabled ? <>
      <RunButtons load={load} loading={loading}/>
      <small>New analyses use OpenRouter credits. Reuse opens the last saved report for this pair in this tab and sign-in session, even if prices have changed.</small>
      {runs.map(run => <button key={run.id} className={styles.run} onClick={() => load("history", run.id)} disabled={busy}>
        <span>{run.output.title}<time dateTime={run.generated_at}>{new Date(run.generated_at).toLocaleString()}</time></span>
        <ArrowRight aria-hidden size={17}/>
      </button>)}
      {selected && <PaperResult simulation={simulation} sample={selected} runs={runs} select={run => load("history", run.id)} demo={false} close={() => select(null)}/>}
    </> : <p>AI scenarios and saved analyses require a configured pilot account. Quote checks are free.</p>}
  </>;
}
