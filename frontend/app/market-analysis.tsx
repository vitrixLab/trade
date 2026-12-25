import { Activity } from "./chart-loading";
import { useState } from "react";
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
  const key = "trade:market-memos:v1:" + symbol;

  async function load(action: "history" | "reuse" | "refresh") {
    if (busy || !enabled) return;
    setBusy(true);
    setStatus("");
    let wait: ReturnType<typeof setTimeout> | undefined;
    try {
      const saved: Sample[] = JSON.parse(sessionStorage.getItem(key) ?? "[]");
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
        method: "POST", headers: { "X-Paper-Action": "generate" },
      });
      const data = await response.json();
      if (data?.error === "quote") {
        setStatus("No recent quote available for " + label + ". No AI request was made.");
        return;
      }
      if (!response.ok) throw new Error();
      if (data.snapshot?.symbol !== symbol) throw new Error();
      const next = [data, ...saved];
      setRuns(next);
      select(data);
      try {
        sessionStorage.setItem(key, JSON.stringify(next));
        setStatus("Saved in this tab.");
      } catch { setStatus("Analysis complete. Browser storage is full, so this run cannot be reused."); }
    } catch {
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
      <small>New analyses use OpenRouter credits. Reuse opens the last saved report for this pair in this tab, even if prices have changed.</small>
      {runs.map(run => <button key={run.id} className={styles.run} onClick={() => select(run)}>
        <span>{run.output.title}<time dateTime={run.generated_at}>{new Date(run.generated_at).toLocaleString()}</time></span>
      </button>)}
      {selected && <PaperResult simulation={simulation} sample={selected} runs={runs} select={select} demo={false} close={() => select(null)}/>}
    </> : <p>AI scenarios and saved analyses require a configured pilot account. Quote checks are free.</p>}
  </>;
}
