"use client";

import { useState } from "react";
import styles from "./paper-research.module.css";

type Sample = {
  id: string; generated_at: string;
  input: { market_context: string; research_question: string };
  output: { title: string; executive_summary: string; bull_case: string; base_case: string;
    bear_case: string; confidence: string; invalidation_conditions: string[] };
  generation: { model: string; prompt_version: string; usage?: { total_tokens?: number; cost?: number } };
};

function Memo({ sample }: { sample: Sample }) {
  const { input, output, generation } = sample;
  return <details className={styles.memo}>
    <summary>{new Date(sample.generated_at).toLocaleString()} · {generation.model}</summary>
    <h3>{output.title}</h3>
    <p>{output.executive_summary}</p>
    <p><strong>Bull</strong> {output.bull_case}</p>
    <p><strong>Base</strong> {output.base_case}</p>
    <p><strong>Bear</strong> {output.bear_case}</p>
    <h3>What would change the analysis?</h3>
    <ul>{output.invalidation_conditions.map((item, i) => <li key={i}>{item}</li>)}</ul>
    <details><summary>Original input and run details</summary>
      <pre>{input.market_context}</pre>
      <p>{input.research_question}</p>
      <p>Model confidence · {output.confidence}<br />Prompt · {generation.prompt_version}
        <br />Tokens · {generation.usage?.total_tokens ?? "Unavailable"}
        <br />Generation cost · {generation.usage?.cost != null ? "$" + generation.usage.cost : "Unavailable"}
        <br />{sample.id}</p>
    </details>
  </details>;
}

export function PaperResearch() {
  const [runs, setRuns] = useState<Sample[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  async function load(action: "history" | "reuse" | "refresh", offset = 0) {
    if (busy) return;
    const history = action === "history";
    if (action === "refresh" && !window.confirm("Spend OpenRouter credits to save a new analysis?")) return;
    setBusy(true);
    setStatus(history ? "Loading saved runs…" : "Checking the research API…");
    try {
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
      setNext(history ? data.next_offset : null);
      setStatus(history ? (samples.length ? "Saved runs, newest first." : "No saved runs yet.") :
        data.cached ? "Reused a saved run. No new charge." : "New analysis saved.");
    } catch {
      setStatus("Couldn’t verify the result. Check saved runs before generating again.");
    } finally { setBusy(false); }
  }
  return <section className={`feed-card ${styles.panel}`} aria-label="Paper trade research">
    <div className="eyebrow">Simulation · 1 minute · BTC/USD</div>
    <h2>Paper trade journal</h2>
    <p>Compare AI interpretations of the same breakout. Human review required. No live orders.</p>
    <div className={styles.actions}>
      <button disabled={busy} onClick={() => load("history")}>Saved runs</button>
      <button disabled={busy} onClick={() => load("reuse")}>Run or reuse</button>
      <button disabled={busy} onClick={() => load("refresh")}>Generate fresh</button>
    </div>
    <small>New runs use OpenRouter credits. Viewing history and reusing results are free.</small>
    <p role="status">{status}</p>
    {runs.map(sample => <Memo key={sample.id} sample={sample} />)}
    {next != null && <button disabled={busy} onClick={() => load("history", next)}>Load older runs</button>}
  </section>;
}
