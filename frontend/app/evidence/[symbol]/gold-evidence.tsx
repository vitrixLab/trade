import Link from "next/link";
import { ArrowLeft, ArrowUpRight, ChartCandlestick, ClipboardCheck, CodeXml, Layers, Scale, Sparkles, TrendingUp } from "lucide-react";
import { SourceLink } from "@/app/source-link";
import { PostActions } from "@/app/post-actions";
import { chartPairs } from "@/lib/chart-data";
import { type DemoPlan, demoPlans, formatDemoTime } from "@/lib/demo-plans";
import feed from "@/app/research-feed.module.css";
import s from "./gold-evidence.module.css";

export function GoldEvidence({ plan }: { plan: DemoPlan }) {
  const sample = plan.evidence;
  const bid = Math.round(Number(sample.record.bid) * 1000);
  const ask = Math.round(Number(sample.record.ask) * 1000);
  const usd = (mills: number) => (mills / 1000).toLocaleString("en-US", {
    style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 3,
  });
  return <main id="main" className={`feed-layout ${feed.layout}`}>
    <nav className={`feed-rail ${feed.nav}`} aria-label="Evidence navigation">
      <Link href="/"><ArrowLeft/>Overview</Link>
      <Link href="/evidence/usgold" aria-current="page"><Layers/>Gold evidence</Link>
      <Link href="/research"><Sparkles/>AI research</Link>
      <Link href="/market/collection"><ChartCandlestick/>Market collection</Link>
    </nav>
    <div className={`feed-stream ${s.stream}`}>
      <article className={`feed-card ${s.post}`} aria-labelledby="gold-title">
        <header>
          <span className={s.gold}>Au</span>
          <div><strong>Trade Analysis · USGOLD</strong>
            <time dateTime={sample.observedAt}>{formatDemoTime(sample.observedAt)}</time>
          </div>
          <span className={s.tag}>Synthetic</span>
        </header>
        <h1 id="gold-title">{sample.name}</h1>
        <p>Fixed paper replay · USD per troy ounce</p>
        <section aria-label="Paper replay" className={`paper-check ${s.replay}`}>
          <dl>{sample.measures.map(([label,value]) => <div key={label}>
            <dt>{label}</dt><dd>{value}</dd>
          </div>)}</dl>
          <div className={s.range} aria-hidden="true"><i/><i/><i/></div>
          <div className={s.stats}>
            <span>Spread <strong>{usd(ask - bid)}</strong></span>
            <span>Midpoint <strong>{usd((ask + bid)/2)}</strong></span>
          </div>
        </section>
        <PostActions id={sample.symbol + "-" + sample.observedAt} gold/>
      </article>
      <section className={s.pairs}>
        <h2><ChartCandlestick/>USD market pairs</h2>
        <div>{chartPairs.map(pair => <Link key={pair.symbol} prefetch={false}
          href={"/evidence/"+pair.symbol.toLowerCase()}>{pair.label}</Link>)}</div>
      </section>
      <details className={s.raw}>
        <summary>Inspect sample JSON</summary>
        <pre tabIndex={0}>{JSON.stringify(sample.record, null, 2)}</pre>
        <SourceLink href={sample.fixture}>View original fixture on GitHub <ArrowUpRight size={16}/></SourceLink>
      </details>
    </div>
    <aside className={`${feed.side} ${s.side}`} aria-label="Replay details">
      <section>
        <h2><ClipboardCheck/>Review plan</h2>
        <p>{plan.thesis}</p>
        <Link className={s.review} href={"/workspace?status=all&plan="+plan.id+"#plan-detail"}>Review plan <ArrowUpRight/></Link>
      </section>
      <section>
        <h2><Scale/>Synthetic samples</h2>
        {demoPlans.map(({evidence}) => <Link key={evidence.symbol} href={"/evidence/"+evidence.symbol.toLowerCase()}
          aria-current={evidence.symbol === sample.symbol ? "page" : undefined}>
          <strong>{evidence.symbol}</strong><span aria-hidden="true">{evidence.name}</span>
        </Link>)}
      </section>
      <section>
        <h2><TrendingUp/>Related tools</h2>
        <Link href="/evidence"><ChartCandlestick/>Pair charts</Link>
        <Link href="/evidence/xauusd"><TrendingUp/>XAU / USD market chart</Link>
        <Link href="/api-tester"><CodeXml/>API tester</Link>
      </section>
    </aside>
  </main>;
}
