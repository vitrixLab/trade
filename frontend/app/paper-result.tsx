import {ChartReveal} from "./chart-loading";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ChartNoAxesColumnIncreasing, ChartSpline, CheckCircle2, FileText, Lightbulb, Calculator, ShieldCheck, Sparkles, Star, TrendingUp, X, LockKeyhole, ChartCandlestick } from "lucide-react";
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

// Only attach the fixed scenario chart to the known paper fixture.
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

function Movement({ trade, factor }: { trade: Trade; factor: number }) {
  const y = (p: number) => 15 + (45300 - p * factor) * .14;
  const path = trade.closes.map((p,i) => (i ? "L" : "M") + (68 + i*68) + " " + y(p)).join(" ");
  return <section className={s.box}>
    <h3><ChartSpline/>Price movement</h3>
    <ChartReveal shape="line"><svg viewBox="-40 0 580 158" className={s.chart} role="img" aria-label={`One-minute closes: ${trade.closes.join(", ")} USD. Dashed lines lead to the three hypothetical levels.`}>
      <defs><linearGradient id="price-fill" x2="0" y2="1"><stop stopColor="#1671ee" stopOpacity=".18"/><stop offset="1" stopColor="#1671ee" stopOpacity="0"/></linearGradient></defs>
      {[45300,45000,44700,44400].map(n => n / factor).map(p => <g key={p}>
        <text x="-38" y={y(p)+4} fontSize="12" fill="#465572">{money(p)}</text>
        <path d={`M65 ${y(p)}H498`} stroke="#e4e9ef"/>
      </g>)}
      <path d={path+" V142 H68 Z"} fill="url(#price-fill)"/>
      <path d={path} stroke={colors[1]} strokeWidth="2.5" fill="none"/>
      {trade.closes.map((p,i)=><circle key={i} cx={68+i*68} cy={y(p)} r="4" fill={colors[1]}><title>{money(p)}</title></circle>)}
      {trade.levels.map((p,i)=><g key={p} fill={colors[i]}>
        <path d={`M340 ${y(trade.closes[4])} L431 ${y(p)}`} stroke={colors[i]} strokeWidth="2" strokeDasharray="5 4"/>
        <circle cx="431" cy={y(p)} r="3.5"/>
        <text x="440" y={y(p)+[0,12,4][i]} fill="#142643" fontSize="11">{money(p)}</text>
      </g>)}
    </svg></ChartReveal>
    <p className={s.caption}>1 min closes · Dashed lines show scenarios</p>
  </section>;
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
        <section className={s.box}>
          <h3><ChartNoAxesColumnIncreasing/>Market scenarios</h3>
          <div className={s.scenarios}>
            {[output.bull_case, output.base_case, output.bear_case].map((description,i) =>
              <details key={i}>
                <summary><span><i style={{background:colors[i]}}/>{["Bull","Base","Bear"][i]} scenario</span>
                  {trade && <><b>{money(trade.levels[i])}</b><small>{["Reclaim","Exit","Stop"][i]} level</small>
                  <svg aria-hidden viewBox="0 0 100 58">
                    <defs><linearGradient id={"shade"+i} x2="0" y2="1"><stop stopColor={colors[i]} stopOpacity=".24"/><stop offset="1" stopColor={colors[i]} stopOpacity="0"/></linearGradient></defs>
                    <path d={`M1 39 L16 36 32 12 48 9 64 23 98 ${[16,23,54][i]} V58 H1Z`} fill={`url(#shade${i})`}/>
                    <path d={`M1 39 L16 36 32 12 48 9 64 23 98 ${[16,23,54][i]}`} fill="none" stroke={colors[i]} strokeWidth="2"/>
                  </svg></>}
                </summary>
                <p>{description}</p>
              </details>)}
          </div>
        </section>
        {trade && <div className={s.charts}>
          <section className={s.box}>
            <h3><Calculator/>Trade performance</h3>
            <dl className={s.totals}>
              <div><dt>Gross profit</dt><dd>+${trade.gross.toFixed(2)}</dd></div>
              <div><dt>Trading fees</dt><dd>−${trade.fees.toFixed(3)}</dd></div>
              <div className="trade-scallops"><dt>Net profit</dt><dd>+${trade.net.toFixed(3)}</dd></div>
            </dl>
          </section>
          <Movement trade={trade} factor={simulation.factor}/>
        </div>}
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
