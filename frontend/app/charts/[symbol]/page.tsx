import { ChartCandlestick, ListFilter, Activity } from "lucide-react";
import rail from "./quote-rail.module.css";
import { PaperPanel } from "../paper-panel";
import { WorkspaceReview } from "../workspace-review";
import { RelatedRail } from "@/app/related-rail";
import Link from "next/link";
import { notFound } from "next/navigation";
import { demoPlans, formatDemoTime } from "@/lib/demo-plans";
import { chartPairs as pairs } from "@/lib/chart-data";
import { PairChart } from "../pair-chart";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../../site-header";
import { marketQuery } from "@/lib/market-return";
import { PairQuote } from "./pair-quote";
import { GoldEvidence } from "./gold-evidence";


type Props = { searchParams: Promise<Record<string,string | string[] | undefined>>; params: Promise<{ symbol: string }> };

export async function generateMetadata({ params }: Props) {
  const symbol = (await params).symbol.toUpperCase();
  const sample = demoPlans.find(plan => plan.evidence.symbol === symbol)?.evidence;
  return {
    title: (sample ? symbol + " paper scenario" : (pairs.find(pair => pair.symbol === symbol)?.label ?? symbol) + " chart and details") + " â€” Trade Analysis",
    description: sample
      ? `Review the synthetic ${sample.name} sample and the evidence behind its practice trade plan.`
      : `Explore the ${symbol} chart and check the source of its market observations.`,
  };
}

export default async function EvidencePage({ params, searchParams }: Props) {
  const filters = marketQuery(await searchParams);
  const { symbol } = await params;
  const plan = demoPlans.find(p => p.evidence.symbol.toLowerCase() === symbol);
  const pair = pairs.find(p => p.symbol.toLowerCase() === symbol);
  if (!plan && !pair) notFound();
  const sample = plan?.evidence;
  if (plan && sample?.symbol === "USGOLD") return <>
    <SiteHeader current={"/charts/" + symbol} access={await readAccess()} />
    <GoldEvidence plan={plan}/>
  </>;
  const access=await readAccess();
  return <>
    <SiteHeader current={"/charts/" + symbol} access={access} />
    <main id="main" className="feed-layout">
      <div className={"feed-rail "+rail.rail}>
        <header>
          <p className={rail.kicker}><Activity size={15} aria-hidden="true"/>
            {sample ? "Synthetic evidence" : "Market quote"} &middot; {sample?.symbol ?? pair?.symbol}
          </p>
          <h1>{sample?.name ?? pair?.label}</h1>
        </header>
        <nav aria-label="Pair shortcuts" className={rail.links}>
          <Link href={pair ? "/charts?pair="+pair.symbol : "/charts"}><ChartCandlestick size={16} aria-hidden="true"/>Pair charts</Link>
          {pair && <Link href={"/market/collection"+filters+"#"+pair.symbol}><ListFilter size={16} aria-hidden="true"/>Market feed</Link>}
        </nav>
        {pair && pair.symbol !== "EURUSD" && <PairQuote key={pair.symbol} symbol={pair.symbol} />}
      </div>
      <div className="feed-stream">
      {plan && sample ? <>
        <p>{plan.thesis}</p>
        <section aria-label="Paper replay" className="paper-check my-6 text-[var(--green)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Paper replay Â· {sample.symbol}</h2>
            <time className="text-sm" dateTime={sample.observedAt}>{formatDemoTime(sample.observedAt)}</time>
          </div>
          <dl className="mt-5 flex flex-wrap gap-6">
            {sample.measures.map(([label,value]) => <div key={label} className="grow basis-52">
              <dt className="text-sm">{label}</dt>
              <dd className="mt-2 text-4xl tabular-nums">{value}</dd>
            </div>)}
          </dl>
        </section>
        <p>This fixed sample is for review only. It does not track current prices.</p>
        <details className="my-4 rounded-xl border border-[var(--line)] bg-white p-4">
          <summary className="cursor-pointer font-semibold">Inspect sample JSON</summary>
          <pre className="mt-3 overflow-auto text-sm" tabIndex={0}>{JSON.stringify(sample.record, null, 2)}</pre>
          <Link className="inline-block py-3 underline" href={sample.fixture}>View full sample record</Link>
        </details>
        <div className="flex flex-wrap items-center gap-5">
          <Link className="rounded-full bg-[var(--green)] px-5 py-3 text-white" href={"/workspace?status=all&plan="+plan.id+"#plan-detail"}>Review plan</Link>
          <Link className="py-3 underline" href="/api-tester">API tester</Link>
        </div>
      </> : pair && <>
        <PairChart symbol={pair.symbol}>
          <WorkspaceReview access={access} symbol={pair.symbol}/>
        </PairChart>
      </>}
      {[
        {title:"Synthetic samples", items:demoPlans.map(p => p.evidence)},
        {title:"USD market pairs", items:pairs}
      ].map(group => <section key={group.title} className="mt-8 border-t border-[var(--line)] pt-5">
        <h2 className="mb-3 font-semibold">{group.title}</h2>
        <ul className="flex flex-wrap gap-2">{group.items.map(item => {
          const slug = item.symbol.toLowerCase();
          return <li key={slug}><Link href={"/charts/"+slug} prefetch={false}
            aria-current={slug === symbol ? "page" : undefined}
            className="inline-block rounded-full border border-[var(--line)] px-4 py-3 text-sm aria-[current=page]:bg-[#dae7d8] hover:underline">
            {"label" in item ? item.label : item.symbol}
          </Link></li>;
        })}</ul>
      </section>)}
    </div>
      {pair ? <PaperPanel access={access} symbol={pair.symbol}><RelatedRail topic="charts"/></PaperPanel> : <RelatedRail topic="charts"/>}
    </main>
  </>;
}
