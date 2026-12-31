import { Activity } from "./chart-loading";
import { clearMarketMemos, openMarketMemos } from "./market-memos";
import { useEffect, useRef, useState } from "react";
import type { Scenario } from "@/lib/paper-scenario";
import type { Sample } from "./paper-research";
import { PaperResult } from "./paper-result";
import styles from "./paper-research.module.css";

export function MarketAnalysis({ simulation, enabled }: { simulation: Scenario; enabled: boolean }) {
  const { symbol, label } = simulation;
  const [runs, setRuns] = useState<Sample[]>([]);
  const [selected, select] = useState<Sample | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const url = "/api/pair-analysis?symbol=" + symbol;
  const pending = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!enabled) clearMarketMemos();
    const cancel = () => pending.current?.abort();
    window.addEventListener("pagehide", cancel);
    return () => { cancel(); window.removeEventListener("pagehide", cancel); };
  }, [enabled, symbol]);

  async function load(action: "history" | "reuse" | "refresh", id?: string) {
    if (busy || !enabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    pending.current = controller;
    setBusy(true);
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
    } finally { clearTimeout(wait); setBusy(false); }
  }

  return <>
    <p role="status">{busy && status ? <Activity label={status}/> : status}</p>
    {enabled ? <>
      <div className={styles.actions}>
        <button disabled={busy} onClick={() => load("history")}>Saved runs</button>
        <button disabled={busy} onClick={() => load("reuse")}>Run or reuse</button>
        <button disabled={busy} onClick={() => load("refresh")}>Generate fresh</button>
      </div>
      <small>New analyses use OpenRouter credits. Reuse opens the last saved report for this pair in this tab and sign-in session, even if prices have changed.</small>
      {runs.map(run => <button key={run.id} className={styles.run} onClick={() => load("history", run.id)} disabled={busy}>
        <span>{run.output.title}<time dateTime={run.generated_at}>{new Date(run.generated_at).toLocaleString()}</time></span>
      </button>)}
      {selected && <PaperResult simulation={simulation} sample={selected} runs={runs} select={run => load("history", run.id)} demo={false} close={() => select(null)}/>}
    </> : <p>AI scenarios and saved analyses require a configured pilot account. Quote checks are free.</p>}
  </>;
}
