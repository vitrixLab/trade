"use client";

import { JumpLink } from "../skip-link";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowRight, Check, ChevronRight, Clock3, History, Inbox, RotateCcw, ListChecks, Link2, X } from "lucide-react";
import styles from "./workspace.module.css";
import {
  analyst, demoPlans, formatDemoTime, inQueue, planStatus, reviewer, statusLabels,
  type Decision, type DemoPlan, type Progress, type QueueFilter,
} from "@/lib/demo-plans";
import { EvidenceCard } from "./evidence";

type DemoEvent = { plan: string; at: string } & (
  { kind: "submitted"; note: string } | { kind: Decision["outcome"]; reason: string }
);
type PlanProgress = Progress & { note?: string };
const storageKey = "trade-analysis:public-demo:v1";
const changeEvent = "trade-analysis-demo-change";
let memorySnapshot: string | undefined;

function subscribe(listener: () => void) {
  window.addEventListener(changeEvent, listener);
  return () => window.removeEventListener(changeEvent, listener);
}

function snapshot() {
  if (memorySnapshot !== undefined) return memorySnapshot;
  try { return sessionStorage.getItem(storageKey) ?? ""; }
  catch { return ""; }
}

function save(events: DemoEvent[]) {
  const serialized = JSON.stringify(events);
  try {
    sessionStorage.setItem(storageKey, serialized);
    memorySnapshot = undefined;
  } catch { memorySnapshot = serialized; }
  window.dispatchEvent(new Event(changeEvent));
}

function readEvents(raw: string | null): DemoEvent[] {
  if (!raw) return [];
  try {
    const entries: unknown = JSON.parse(raw);
    if (!Array.isArray(entries)) return [];
    return entries.filter((e): e is DemoEvent => e && typeof e.plan === "string" &&
      typeof e.at === "string" && Number.isFinite(Date.parse(e.at)) &&
      (e.kind === "submitted" ? typeof e.note === "string" :
        (e.kind === "approved" || e.kind === "rejected") && typeof e.reason === "string"));
  } catch { return []; }
}

function progressFor(plan: DemoPlan, events: DemoEvent[]): PlanProgress {
  const result: PlanProgress = { ...plan.initial };
  for (const event of events) {
    if (event.plan !== plan.id) continue;
    if (event.kind === "submitted") {
      if (!result.submittedAt) {
        result.submittedAt = event.at;
        result.note = event.note;
      }
    } else if (result.submittedAt && !result.decision) {
      result.decision = { at: event.at, outcome: event.kind, reason: event.reason };
    }
  }
  return result;
}

const filters: [QueueFilter, string][] = [
  ["all", "All"], ["pending", "Awaiting review"], ["draft", "Drafts"], ["decided", "Decided"],
];
function queueUrl(filter: QueueFilter, plan?: string) {
  const params = new URLSearchParams({ status: filter });
  if (plan) params.set("plan", plan);
  return "/workspace?" + params;
}

function HistoryList({ progress }: { progress: PlanProgress }) {
  return (
    <section className="plan-history" aria-label="Plan history" id="plan-history" tabIndex={-1}>
      <h3><History size={17} aria-hidden="true" /> Plan history</h3>
      {progress.submittedAt ? <ol>
        <li><strong>Submitted for review</strong><span>{analyst} · Analyst</span>
          <time dateTime={progress.submittedAt}>{formatDemoTime(progress.submittedAt)}</time>
          {progress.note && <p>{progress.note}</p>}
        </li>
        {progress.decision && <li>
          <strong>{statusLabels[progress.decision.outcome]}</strong><span>{reviewer} · Reviewer</span>
          <time dateTime={progress.decision.at}>{formatDemoTime(progress.decision.at)}</time>
          <p>{progress.decision.reason}</p>
        </li>}
      </ol> : <p className="field-hint">History begins when the analyst submits the plan.</p>}
    </section>
  );
}

// Public simulations only. A fresh tab gets its own map, even from an opener.
type Note = {message:string; outcome?:Decision["outcome"]};
const notes = new Map<string, Note>();
const blank:Note = {message:""};

function ActionForm({ plan, progress, ready, record }: {
  plan: DemoPlan; progress: PlanProgress; ready: boolean; record: (event: DemoEvent) => void;
}) {
  const draft = !progress.submittedAt;
  const key = plan.id + ":" + planStatus(progress);
  const [note,setNote] = useState<Note>(()=>notes.get(key) ?? blank);
  const {message,outcome} = note;
  function change(next:Note) {
    if (!next.message && !next.outcome) notes.delete(key);
    else notes.set(key,next);
    setNote(next);
  }
  if (progress.decision) return null;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!message.trim() || (!draft && !outcome)) return;
    const base = { plan: plan.id, at: new Date().toISOString() };
    if (draft) record({ ...base, kind: "submitted", note: message.trim() });
    else if (outcome) record({ ...base, kind: outcome, reason: message.trim() });
  }

  return (
    <form className="plan-form" onSubmit={submit}>
      <h3>{draft ? "Submit this plan" : "Review this plan"}</h3>
      <p className="field-hint">Demo {draft ? "analyst · " + analyst : "reviewer · " + reviewer}</p>
      {!draft && <fieldset className="decision-choice flex-wrap">
        <legend>Decision</legend>
        {(["approved", "rejected"] as const).map(value => (
          <label className="min-h-11" key={value}>
            <input type="radio" required name="outcome" value={value} checked={outcome === value}
              onChange={() => change({...note,outcome:value})} />
            {value === "approved" ? "Approve" : "Reject"}
          </label>
        ))}
      </fieldset>}
      <small>Simulation only. Unsent notes clear on reload.</small>
      <label htmlFor="plan-message">{draft ? "Analyst note" : "Reason for decision"}</label>
      <textarea id="plan-message" aria-describedby="plan-hint" rows={2} required maxLength={600} value={message}
        onChange={e => change({...note,message:e.target.value})}
        placeholder={draft ? "What should the reviewer check?" : "What did the evidence show?"} />
      <p className="field-hint" id="plan-hint">Required · {message.length} of 600 characters</p>
      {(message || outcome) && <button type="button" className="min-h-11 underline"
        onClick={()=>{
          change(blank);
          document.getElementById("plan-message")?.focus();
        }}>Discard draft</button>}
      <button className="primary-action" disabled={!ready || !message.trim() || (!draft && !outcome)} type="submit">
        {draft ? "Submit for review" : "Record decision"} <ArrowRight size={16} aria-hidden="true" />
      </button>
    </form>
  );
}

export function PlanQueue({ filter, selectedId }: { filter: QueueFilter; selectedId?: string }) {
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const events = readEvents(raw);
  const [resetVersion,setResetVersion] = useState(0);
  const [notice, setNotice] = useState("");
  const rows = demoPlans.map(plan => ({ plan, progress: progressFor(plan, events) }));
  const visible = rows.filter(row => inQueue(filter, planStatus(row.progress)));
  const selected = visible.find(row => row.plan.id === selectedId) ?? visible[0];

  async function copyPlan(id: string) {
    const url = location.origin + queueUrl("all", id) + "#plan-detail";
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Sample link copied. Review notes stay in this tab.");
    } catch {
      setNotice(url);
    }
  }

  function record(event: DemoEvent) {
    if (!selected || event.plan !== selected.plan.id) return;
    const current = readEvents(snapshot());
    const status = planStatus(progressFor(selected.plan, current));
    if (status !== (event.kind === "submitted" ? "draft" : "pending")) return;
    notes.delete(event.plan + ":" + status);
    save([...current, event]);
    const nextFilter = event.kind === "submitted" ? "pending" : "decided";
    setNotice(event.kind === "submitted" ? "Submitted. The sample plan is awaiting review." : "Decision recorded in this tab.");
    router.replace(queueUrl(nextFilter, event.plan), { scroll: false });
  }

  return (
    <>
      <div className="queue-toolbar">
        <nav id="plan-filters" tabIndex={-1} className="queue-filters" aria-label="Filter plans">
          {filters.map(([key, label]) => (
            <Link key={key} href={queueUrl(key)} scroll={false} aria-current={filter === key ? "page" : undefined}>
              {label} <span>{rows.filter(row => inQueue(key, planStatus(row.progress))).length}</span>
            </Link>
          ))}
        </nav>
        {events.length > 0 && <button type="button" className="reset-demo" onClick={() => {
          notes.clear(); setResetVersion(v=>v+1);
          save([]); setNotice("Demo reset to the original samples."); router.replace(queueUrl("all"), { scroll: false });
        }}><RotateCcw size={14} aria-hidden="true" /> Reset demo</button>}
      </div>
      <p className="queue-notice" role="status">{notice}</p>
      {selected ? <div className="queue-body">
        <aside aria-label="Plan queue" className="queue-list">
          <h2><ListChecks size={19} aria-hidden/>Plan queue</h2>
          <ul>{visible.map(({ plan, progress }) => {
            const status = planStatus(progress);
            return <li key={plan.id}>
              <Link href={queueUrl(filter, plan.id) + "#plan-detail"} aria-current={selected.plan.id === plan.id ? "true" : undefined}>
                <div className="queue-row-head"><span>{plan.evidence.symbol}</span><ChevronRight size={16} aria-hidden="true" /></div>
                <strong>{plan.title}</strong>
                <span className="plan-status" data-status={status}>{statusLabels[status]}</span>
              </Link>
            </li>;
          })}</ul>
        </aside>
        <article className="plan-detail" id="plan-detail" aria-labelledby="selected-plan" tabIndex={-1}>
          <div className={styles.post}>
          <div className="plan-detail-head">
            <div className={styles.author}>
              <span aria-hidden="true">MS</span>
              <div><strong>{analyst}</strong><small>Analyst · {selected.plan.evidence.symbol}</small></div>
            </div>
            <span className="detail-status" data-status={planStatus(selected.progress)}>
              {selected.progress.decision?.outcome === "rejected" ? <X size={15} aria-hidden/> :
                selected.progress.decision ? <Check size={15} aria-hidden/> : <Clock3 size={15} aria-hidden/>}
              {statusLabels[planStatus(selected.progress)]}
            </span>
          </div>
          <h2 id="selected-plan">{selected.plan.title}</h2>
          <p className="plan-thesis">{selected.plan.thesis}</p>
          <EvidenceCard evidence={selected.plan.evidence} />
          <div className={styles.actions}>
            <JumpLink target="plan-history"><History/>History</JumpLink>
            <button type="button" onClick={() => copyPlan(selected.plan.id)}><Link2/>Copy link</button>
          </div>
          </div>
          <ActionForm key={selected.plan.id + planStatus(selected.progress) + resetVersion} plan={selected.plan}
            progress={selected.progress} ready={raw !== null} record={record} />
          <HistoryList progress={selected.progress} />
        </article>
      </div> : <div className="queue-empty" id="plan-detail" tabIndex={-1}><Inbox size={26} aria-hidden="true" />
        <h2>No plans in this view</h2><Link href={queueUrl("all")}>View all plans <ArrowRight size={15} aria-hidden="true" /></Link>
      </div>}
    </>
  );
}
