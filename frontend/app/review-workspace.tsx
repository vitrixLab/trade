"use client";

import { useState } from "react";
import { scenario, money, type PaperPair } from "@/lib/paper-scenario";
import { JumpLink } from "@/app/skip-link";
import { RelatedRail } from "@/app/related-rail";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Check, FileText } from "lucide-react";
import { setReviewed, useReviewMarker, useReviews } from "@/lib/review-markers";
import type { ReviewRecord } from "@/lib/review-records";
import { demoPlans } from "@/lib/demo-plans";
import { NewsFeed } from "./news-feed";
import { PaperResearch } from "./paper-research";
import { ChartCandlestick, ClipboardCheck, SlidersHorizontal, Sparkles, TrendingUp } from "lucide-react";
import research from "./research-feed.module.css";
import order from "./order-review.module.css";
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
        <Link className="source-link" href={record.source.href}>
          {record.source.name} <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
}

function RecordDate({ record }: { record: ReviewRecord }) {
  return <time dateTime={record.date}>{formatRecordDate(record.date)}</time>;
}

export function ReviewHome({ records, team }: { team: { href: string; label: string } | null; records: ReviewRecord[] }) {
  const reviewed = useReviews(records);
  const remaining = records.filter(record => !reviewed.includes(record.edition));
  const next = remaining[0];

  return (
    <>
      <main className="frame" id="main">
        <section className="workspace-entry" aria-labelledby="workspace-title">
          <div>
            <div className="eyebrow"><span className="short-rule" /> {team ? "Team reviews" : "Simulation"}</div>
            <h1 id="workspace-title">{team ? <>Research <em>workspace</em></> : <>Practice <em>trading</em></>}</h1>
            <p className="intro">{team ? "Open your team queue or practice with a simulated plan." : "Try a trade without real money. Choose a market, enter example prices and see what you keep after fees."}</p>
            <nav className="entry-actions page-shortcuts" aria-label="Quick links">
              {team && <Link href={team.href} className="primary-action">
                {team.label} <ArrowRight size={17} aria-hidden="true" />
              </Link>}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Native fragment navigation focuses the panel. Next Link leaves focus on body. */}
              <a href="/charts#paper-trading" className={team ? "quiet-link gap-2" : "primary-action"}>
                <ChartCandlestick size={17} aria-hidden="true" /> Try paper trading
                {!team && <ArrowRight size={17} aria-hidden="true" />}
              </a>
              {team?.href !== "/workspace?status=pending" && <Link className="quiet-link" href="/workspace?status=pending">Try review demo</Link>}
              <JumpLink target="spot-heading" className="quiet-link">Market prices</JumpLink>
              <JumpLink target="list-title" className="quiet-link">Review list</JumpLink>
              <Link href="/market/collection" className="quiet-link">Market feed</Link>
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
            <h2 className="brief-title" id="brief-title">
              {!reviewed.length ? <>Start your <em>review</em></> :
                next ? <>Continue your <em>review</em></> : <>Your review <em>summary</em></>}
            </h2>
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
        <RelatedRail topic="research"/>
      </main>
    </>
  );
}

export function ReviewDetail({ record, paperPilot, signedIn }: {
  record: ReviewRecord; paperPilot?: boolean; signedIn?: boolean;
}) {
  const [pair, setPair] = useState<PaperPair>("BTCUSD");
  const simulation = scenario(pair);
  const marker = useReviewMarker(record.edition);
  const reviewed = marker?.reviewed ?? false;
  const controls = <>
    <button type="button" className="primary-action" disabled={!marker} aria-pressed={reviewed} aria-describedby="review-scope"
      onClick={() => setReviewed(record.edition, !reviewed)}>
      <Check size={16} aria-hidden="true" /> {reviewed ? "Reviewed" : "Mark as reviewed"}
    </button>
    <p id="review-scope" className="storage-note" role="status">
      {marker?.temporary ? "Storage unavailable. Review status lasts only in this tab." : "Saved in this browser."}
    </p>
  </>;
  if (record.path === "/research") return (
    <main id="main" className={`feed-layout ${research.layout}`}>
      <nav className={`feed-rail ${research.nav}`} aria-label="Research navigation">
        <Link href="/"><ArrowLeft/>Overview</Link>
        <Link href="/research" aria-current="page"><Sparkles/>AI research</Link>
        <Link href="/market/collection"><ChartCandlestick/>Market feed</Link>
        <Link href={"/charts/" + pair.toLowerCase()}><TrendingUp/>{simulation.label} chart</Link>
      </nav>
      <div className={`feed-stream ${research.stream}`}>
        <h1 className="sr-only">AI research</h1>
        <PaperResearch simulation={simulation} onPair={setPair} enabled={!!paperPilot} signedIn={!!signedIn} />
        <MarketCollection dashboard/>
      </div>
      <aside className={research.side} aria-label="Research details">
        <section>
          <h2><SlidersHorizontal/>Simulation inputs</h2>
          <dl>
            <div><dt>Position</dt><dd>Long · {simulation.size} {simulation.asset}</dd></div>
            <div><dt>Entry price</dt><dd>{money(simulation.closes[1])}</dd></div>
            <div><dt>Resistance</dt><dd>{money(simulation.levels[0])}</dd></div>
            <div><dt>Stop</dt><dd>{money(simulation.levels[2])}</dd></div>
            <div><dt>Fee per fill</dt><dd>0.10%</dd></div>
          </dl>
        </section>
        <section>
          <h2><ClipboardCheck/>Market data review</h2>
          <details><summary>Source notes</summary><p>{record.nextStep}</p></details>
          {controls}
        </section>
      </aside>
    </main>
  );
  return <main className={`feed-layout ${order.page}`} id="main">
    <nav className={`feed-rail ${order.nav}`} aria-label="Plan navigation">
      <Link href="/"><ArrowLeft/>Back to overview</Link>
      <Link href="/dashboard"><ChartCandlestick/>Portfolio</Link>
      <Link href="/approvals" aria-current="page"><ClipboardCheck/>Transaction plans</Link>
      <Link href="/research"><Sparkles/>AI research</Link>
    </nav>
    <article className={`feed-stream ${order.stream}`} aria-labelledby="detail-title">
      <div className="feed-card">
        <header><span><ClipboardCheck/></span><div><strong>{record.section}</strong><RecordDate record={record}/></div>
          <small>Simulation</small></header>
        <h1 id="detail-title">{record.title}</h1>
        <p>{record.summary}</p>
        <aside aria-label="Supporting evidence" className={`trade-scallops ${order.ticket}`}>
          <h2>{record.evidenceTitle}</h2>
          <dl>{record.facts.map(([name,value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        </aside>
        <Link href={record.source.href}>{record.source.name}<ArrowRight/></Link>
      </div>
      <section>
        <h2>Personal review</h2>
        <p>{record.nextStep}</p>
        <div className={order.marker}>{controls}</div>
        <p>Review only. No approval or order is sent.</p>
      </section>
      <Link className={order.demo} href="/workspace?status=pending">Try the public review demo <ArrowRight/></Link>
    </article>
    <RelatedRail topic="portfolio"/>
  </main>;
}
