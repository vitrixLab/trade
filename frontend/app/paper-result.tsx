import { LivePair, usePairFeed } from "./live-pair";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ChartNoAxesColumnIncreasing, CheckCircle2, FileText, Lightbulb, Calculator, ShieldCheck, Sparkles, Star, TrendingUp, X, LockKeyhole, ChartCandlestick } from "lucide-react";
import { QuoteSummary } from "./quote-summary";
import { PostActions } from "./post-actions";
import type { Sample } from "./paper-research";
import s from "./paper-result.module.css";

import { money, type Scenario } from "@/lib/paper-scenario";

export function PairIcon({ asset, size = 44 }: { asset: string; size?: number }) {
  if (asset === "XAU" || asset === "EUR") return <b aria-hidden className="inline-grid place-items-center rounded-full bg-slate-100 text-blue-900"
    style={{ width: size, height: size }}>{asset === "XAU" ? "Au" : "€"}</b>;
  return <Image src={`/coins/${asset.toLowerCase()}.png`} alt="" width={size} height={size}/>;
}
const colors = ["#069955", "#1671ee", "#e43945"];

// Only show saved performance for the known paper fixture.
function readTrade(text: string) {
  const clean = text.replace(/[$,]/g, "");
  const closes = clean.match(/One-minute closes(?: \(USD\))?: ([\d →>-]+)/)?.[1].match(/\d+/g)?.map(Number);
  const size = clean.match(/([\d.]+) BTC at (\d+)/);
  const fee = clean.match(/Fees?: ([\d.]+)%/);
  const stop = clean.match(/Stop at (\d+)/);
  const resistance = clean.match(/Resistance: (\d+)/);
  if (closes?.join() !== "44980,45000,45180,45200,45100" || !size || !fee ||
      Number(size[1]) !== 0.01 || Number(size[2]) !== 45000 || Number(fee[1]) !== 0.1 ||
      Number(stop?.[1] ?? 44500) !== 44500 || Number(resistance?.[1] ?? 45150) !== 45150) return null;
  const gross = (closes[4] - closes[1]) * Number(size[1]);
  const fees = (closes[4] + closes[1]) * Number(size[1]) * Number(fee[1]) / 100;
  return { closes, gross, fees, net: gross - fees, levels: [45150, closes[4], 44500] };
}
type Trade = NonNullable<ReturnType<typeof readTrade>>;

// Keep the simulated percentage moves, but anchor each illustration at the latest quote.
function ScenarioLine({ trade, index }: { trade: Trade; index: number }) {
  const { points, last, error } = usePairFeed();
  if (!last) return <small>{error ? "Quote unavailable" : "Waiting for price"}</small>;
  const anchor = trade.closes[trade.closes.length - 1];
  const levels = trade.levels.map(level => last.price * level / anchor);
  const digits = last.price >= 100 ? 2 : last.price >= 1 ? 4 : 6;
  const displayed = money(Number(levels[index].toFixed(digits)));
  const prices = points.map(p => p.price);
  const low = Math.min(...prices, ...levels);
  const high = Math.max(...prices, ...levels);
  const y = (price: number) => 53 - 48 * (price - low) / (high - low || 1);
  const duration = last.time - points[0].time;
  const line = points.map((p, i) => {
    const x = duration ? 2 + 74 * (p.time - points[0].time) / duration : 76;
    return (i ? "L" : "M") + x + " " + y(p.price);
  }).join(" ");
  return <>
    <b>{displayed}</b>
    <small>{["Reclaim", "Unchanged", "Stop"][index]}</small>
    <svg aria-hidden="true" viewBox="0 0 100 58" stroke={colors[index]} fill="none" strokeWidth="2">
      <path d={line} strokeLinejoin="round"/>
      <circle cx="76" cy={y(last.price)} r="2" fill={colors[index]}/>
      <path d={`M76 ${y(last.price)}L98 ${y(levels[index])}`} strokeDasharray="3 2"/>
    </svg>
  </>;
}

export function PaperResult({ simulation, sample, close, demo, runs, select }: {
  simulation: Scenario; sample: Sample; close: () => void; demo: boolean; runs: Sample[]; select: (run: Sample) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { input, output, generation } = sample;
  const { label, symbol, asset } = simulation;
  const trade = sample.snapshot ? null : demo ? simulation : readTrade(input.market_context);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return createPortal(<dialog ref={dialog} className={s.screen} aria-labelledby="result-heading"
    onClose={event => { if (!event.currentTarget.open) close(); }}>
    <header className={s.bar}>
      <button onClick={close}><ArrowLeft/>Paper Trade Journal</button>
      <span>{demo ? "Local demo" : generation.model} · {sample.snapshot ? "Market analysis" : "Simulation"}</span>
      <button aria-label="Close analysis" onClick={close}><X/></button>
    </header>
    <div className={`feed-layout ${s.layout}`}>
      <nav className={`feed-rail ${s.nav}`} aria-label="Research">
        <strong><Star fill="#ffd143"/>AI Analysis</strong>
        <Link href="/market/collection"><ChartCandlestick/>Market collection</Link>
        <Link href={"/evidence/" + symbol.toLowerCase()}><TrendingUp/>{label} chart</Link>
        {runs.length > 1 && <div className={s.recent}>
          <h3>Saved runs</h3>
          {runs.map(run => <button key={run.id} aria-current={run.id === sample.id ? "true" : undefined}
            onClick={() => { select(run); dialog.current?.scrollTo(0,0); }}>
            <span>{run.output.title}<time dateTime={run.generated_at}>{new Date(run.generated_at).toLocaleString()}</time></span>
          </button>)}
        </div>}
      </nav>
      <div className={s.main} key={sample.id}>
        <article className={`${s.post} ${s.box}`} aria-labelledby="result-heading">
        <header className={s.author}>
          <PairIcon asset={asset} size={44}/>
          <div><strong>Trade Analysis <span>· {label}</span></strong>
            <small><time dateTime={sample.generated_at}>{new Date(sample.generated_at).toLocaleString()}</time> · <LockKeyhole size={13}/> Private</small>
          </div>
          <span className={s.badge}><Sparkles/>{demo ? "Demo" : "AI"}</span>
        </header>
        <div className={s.hero}>
          <div>
            <h2 id="result-heading">{trade ? "A small gain after fees" : output.title}</h2>
            <p>{trade ? `Fees absorbed ${Math.round(trade.fees / trade.gross * 100)}% of the gross profit.` : output.executive_summary}</p>
          </div>
          {trade && <div className={`${s.gain} trade-scallops`}>
            <div><b>+${trade.net.toFixed(2)}</b>Net simulated result</div>
            <div><strong><CheckCircle2/>Marginal profit</strong>Exit at {money(trade.closes[4])}</div>
          </div>}
        </div>
        {sample.snapshot && <QuoteSummary data={sample.snapshot}/>}
        <PostActions id={sample.id}/>
        </article>
        <div className={s.market}><LivePair/></div>
        <section className={s.box}>
          <h3><ChartNoAxesColumnIncreasing/>Market scenarios</h3>
          {trade && <p className={s.caption}>Solid lines track market prices. Dashed lines apply simulated percentage moves to the latest quote. Saved results stay fixed.</p>}
          <div className={s.scenarios}>
            {[output.bull_case, output.base_case, output.bear_case].map((description,i) =>
              <details key={i}>
                <summary><span><i style={{background:colors[i]}}/>{["Bull","Base","Bear"][i]} scenario</span>
                  {trade && <ScenarioLine trade={trade} index={i}/>}
                </summary>
                <p>{trade && <>Saved simulation at {money(trade.levels[i])}. </>}{description}</p>
              </details>)}
          </div>
        </section>
        {trade && <section className={s.box}>
            <h3><Calculator/>Saved simulation performance</h3>
            <dl className={s.totals}>
              <div><dt>Gross profit</dt><dd>+${trade.gross.toFixed(2)}</dd></div>
              <div><dt>Trading fees</dt><dd>−${trade.fees.toFixed(3)}</dd></div>
              <div className="trade-scallops"><dt>Net profit</dt><dd>+${trade.net.toFixed(3)}</dd></div>
            </dl>
        </section>}
        <section className={s.box}>
          <h3><Lightbulb/>Key insights</h3>
          <ul>{output.invalidation_conditions.map((line,i)=><li key={i}><CheckCircle2/>{line}</li>)}</ul>
        </section>
        <details className={s.box}>
          <summary>Methodology &amp; assumptions</summary>
          <p>{output.executive_summary}</p>
          <p>{sample.snapshot ? "Market research only." : "Simulated fills only."} Review required. No live orders.</p>
        </details>
      </div>
      <aside className={s.side}>
        <section className={s.box}>
          <h3><FileText/>Analysis details</h3>
          {trade && <dl className={s.facts}>
            <div><dt>Instrument</dt><dd><PairIcon asset={asset} size={23}/> {label}</dd></div>
            <div><dt>Position size</dt><dd>{simulation.size} {asset}</dd></div>
            <div><dt>Entry price</dt><dd>{money(trade.closes[1])}</dd></div>
            <div><dt>Fees per fill</dt><dd>0.10%</dd></div>
          </dl>}
          <h3><ShieldCheck/>Model confidence</h3><p>{output.confidence}</p>
          <details><summary>Original inputs</summary><pre>{input.market_context}</pre><p>{input.research_question}</p></details>
          <details><summary>Model &amp; usage</summary>
            <p>{generation.model}<br/>{generation.prompt_version}<br/>Tokens · {generation.usage?.total_tokens ?? "Unavailable"}
              <br/>Cost · {generation.usage?.cost != null ? "$"+generation.usage.cost : "Unavailable"}<br/>{sample.id}</p>
          </details>
        </section>
        <section className={s.box}>
          <h3><TrendingUp/>Related research</h3>
          <Link href={"/evidence/" + symbol.toLowerCase()}>{label} chart →</Link>
          <div className={s.done}><strong><CheckCircle2/>Analysis complete</strong>
            <time dateTime={sample.generated_at}>{new Date(sample.generated_at).toUTCString()}</time>
          </div>
        </section>
      </aside>
    </div>
  </dialog>, document.body);
}
