"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, ChartPie, Check, ClipboardCheck, FileText, Layers, Sparkles, UserRound, Wallet } from "lucide-react";
import type { DashboardSample } from "@/lib/dashboard-sample";
import { setReviewed, useReviewMarker } from "@/lib/review-markers";
import { NewsFeed } from "../news-feed";
import styles from "./dashboard.module.css";

export function DashboardView({ sample }: { sample: DashboardSample }) {
  const marker = useReviewMarker(sample.edition);
  const [announceChanges, setAnnounceChanges] = useState(false);
  const scope = marker?.temporary ? "this tab only" : "this browser";
  const date = new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(new Date(sample.date + "T00:00:00Z"));
  const cash = sample.facts.find(([label]) => label === "Available cash")?.[1];
  const cost = sample.facts.find(([label]) => label === "Average cost per share")?.[1];

  return <>
    <nav className={`feed-rail ${styles.nav}`} aria-label="Portfolio navigation">
      <Link href="/"><ArrowLeft/>Back to overview</Link>
      <Link href="/dashboard" aria-current="page"><ChartPie/>Portfolio</Link>
      <Link href="/approvals"><ClipboardCheck/>Transaction plans</Link>
      <Link href="/research"><Sparkles/>AI research</Link>
      <Link href="/account"><UserRound/>Account</Link>
    </nav>
    <div className={`feed-stream ${styles.stream}`}>
      <article className="feed-card">
        <header><span><Wallet/></span><div><strong>Portfolio review</strong>
          <time dateTime={sample.date}>{date} · USD</time></div></header>
        <h1>{sample.title}</h1>
        <ul aria-label="Snapshot status" className={styles.badges}>
          <li>Illustrative sample</li><li>{sample.sourceStatus}</li><li>Market value unknown</li>
        </ul>
        <section aria-label="Snapshot summary">
          <ul className={styles.metrics}>
            <li className="trade-scallops"><span><Wallet/>Available cash</span>
              <strong>{cash ?? "Unknown"}</strong></li>
            <li className="trade-scallops"><span><Layers/>Reported holding</span>
              <strong>{sample.reportedHolding}</strong><small>{cost} avg. cost per share</small></li>
            <li className="trade-scallops"><span><ChartPie/>Market value</span>
              <strong>{sample.marketValue}</strong><small>No dated market price is attached to this snapshot.</small></li>
          </ul>
          <div className={styles.review}>
            <div><strong>{!marker ? "Checking…" : marker.reviewed ? "Reviewed" : "Not reviewed"}</strong>
              <p id="review-note">{marker?.temporary ? "Changes last until you reload this tab." :
                "Saved on this browser only. Team decisions are separate."}</p>
              {marker?.reviewed && <small id="review-toggle-hint">Press again to clear the marker.</small>}
            </div>
            <button type="button" disabled={!marker} aria-pressed={marker?.reviewed}
              aria-describedby={marker?.reviewed ? "review-toggle-hint" : "review-note"}
              onClick={() => {
                if (!marker) return;
                setAnnounceChanges(true);
                setReviewed(sample.edition, !marker.reviewed);
              }}>
              <Check/>{!marker ? "Checking review…" : "Mark as reviewed"}
            </button>
          </div>
          <p className="sr-only" role="status">
            {announceChanges && marker && (marker.reviewed
              ? `Snapshot marked as reviewed in ${scope}.`
              : `Snapshot review marker cleared in ${scope}.`)}
          </p>
        </section>
      </article>
      <section className={styles.checks}>
        <h2><ClipboardCheck/>What needs checking</h2>
        {sample.checklist.map((step,index) => <details key={step.title}>
          <summary>{index+1}. {step.title}</summary><p>{step.detail}</p>
        </details>)}
      </section>
      <section className={styles.source}>
        <h2><FileText/>Source and gaps</h2>
        <p role="note"><strong>Sample boundary.</strong> Fictional holding. No broker verification or live orders.</p>
        <Link href="/dashboard/sample">{sample.source.name}<ArrowRight/></Link>
      </section>
      <NewsFeed limit={2}/>
    </div>
  </>;
}
