"use client";

import { SourceLink } from "@/app/source-link";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, FileText } from "lucide-react";
import { setReviewed, useReviewMarker, useReviews } from "@/lib/review-markers";
import type { ReviewRecord } from "@/lib/review-records";
import { demoPlans } from "@/lib/demo-plans";
import { NewsFeed } from "./news-feed";
import { PaperResearch } from "./paper-research";
import { SpotPrices } from "./spot-prices";
import { MarketCollection } from "./market-collection";
import { EvidenceCard } from "./workspace/evidence";

function formatRecordDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date + "T00:00:00Z"));
}

function EvidenceNote({ record }: { record: ReviewRecord }) {
  if (record.path === "/research") return <MarketCollection />;
  return (
    <aside className="note-mat" aria-label="Supporting evidence">
      <div className="source-note">
        <div className="note-caption">
          <FileText size={15} aria-hidden="true" /> Source note
          <RecordDate record={record} />
        </div>
        <h2>{record.evidenceTitle}</h2>
        <dl className="facts">
          {record.facts.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
        <SourceLink className="source-link" href={record.source.href}>
          {record.source.name} <ArrowUpRight size={15} aria-hidden="true" />
        </SourceLink>
      </div>
    </aside>
  );
}

function RecordDate({ record }: { record: ReviewRecord }) {
  return <time dateTime={record.date}>{formatRecordDate(record.date)}</time>;
}

export function ReviewHome({ records }: { records: ReviewRecord[] }) {
  const reviewed = useReviews(records);
  const remaining = records.filter(record => !reviewed.includes(record.edition));
  const next = remaining[0];

  return (
    <>
      <main className="frame" id="main">
        <section className="workspace-entry" aria-labelledby="workspace-title">
          <div>
            <div className="eyebrow"><span className="short-rule" /> Team workspace demo</div>
            <h1 id="workspace-title">Research <em>workspace</em></h1>
            <p className="intro">Follow a sample plan from dated evidence to a reviewer’s decision.</p>
            <nav className="entry-actions page-shortcuts" aria-label="Quick links">
              <Link href="/workspace?status=pending" className="primary-action">
                Open review queue <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <a href="#spot-heading" className="quiet-link">Market prices</a>
              <a href="#list-title" className="quiet-link">Review list</a>
              <Link href="/market/collection" className="quiet-link">Collection data</Link>
              <Link href="/api-tester" className="quiet-link">API tester</Link>
            </nav>
          </div>
          <EvidenceCard evidence={demoPlans[0].evidence} />
        </section>
        <SpotPrices />
        <NewsFeed limit={3} />
        <section className="brief" aria-labelledby="brief-title">
          <div className="brief-copy">
            <div className="eyebrow"><span className="short-rule" /> Research brief</div>
            <h2 className="brief-title" id="brief-title">Since your<br /><em>last review</em></h2>
            <p className="intro">{next ? next.summary : "You’ve reviewed every record in this brief. You can revisit the sources below."}</p>
            {next && (
              <Link href={next.path} className="primary-action">
                {next.action} <ArrowRight size={17} aria-hidden="true" />
              </Link>
            )}
          </div>
          {next ? <EvidenceNote record={next} /> : (
            <div className="complete-note">
              <BookOpen size={28} strokeWidth={1.3} aria-hidden="true" />
              <h2>Review complete</h2>
              <p>{records.length} of {records.length} records reviewed</p>
            </div>
          )}
        </section>
        <section className="record-list" aria-labelledby="list-title">
          <div className="list-heading">
            <h2 id="list-title" tabIndex={-1}>Review list</h2>
            <span>{remaining.length} to review</span>
          </div>
          <ul>
            {records.map(record => (
              <li key={record.path}>
                <Link href={record.path} className="record-row">
                  <span className="row-section">{record.section}</span>
                  <span className="row-title">{record.title}</span>
                  <span className="row-meta">
                    {reviewed.includes(record.edition) && (
                      <span className="reviewed-label"><Check size={13} aria-hidden="true" /> Reviewed</span>
                    )}
                    <RecordDate record={record} />
                  </span>
                  <ArrowRight className="row-arrow" size={18} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}

export function ReviewDetail({ record, paperPilot }: { record: ReviewRecord; paperPilot?: boolean }) {
  const marker = useReviewMarker(record.edition);
  const reviewed = marker?.reviewed ?? false;
  return (
    <>
      <main className="feed-layout detail-page" id="main">
        <div className="feed-rail">
        <Link className="back-link" href="/"><ArrowLeft size={15} aria-hidden="true" /> Back to overview</Link>
          <div className="brief-copy">
            <div className="eyebrow">{record.section}<span aria-hidden="true">/</span><RecordDate record={record} /></div>
            <h1 id="detail-title">{record.title}</h1>
          </div></div>
          <article className="feed-stream" aria-labelledby="detail-title">
          {paperPilot && <PaperResearch />}
          <div className="feed-card">
            <p className="intro">{record.summary}</p>
            <p className="next-step">{record.nextStep}</p>
            {record.path === "/approvals" && (
              <p className="team-queue-link"><Link href="/workspace?status=pending">Open the team review demo <ArrowRight size={15} aria-hidden="true" /></Link></p>
            )}
            <button type="button" className="primary-action" disabled={!marker} aria-pressed={reviewed} aria-describedby="review-scope"
              onClick={() => setReviewed(record.edition, !reviewed)}>
              <Check size={16} aria-hidden="true" /> {reviewed ? "Reviewed" : "Mark as reviewed"}
            </button>
            <p id="review-scope" className="storage-note" role="status">
              {marker?.temporary ? "Storage unavailable. Review status lasts only in this tab." : "Review status is personal to this browser."}
            </p>
          </div>
          <EvidenceNote record={record} />
        </article>
      </main>
    </>
  );
}
