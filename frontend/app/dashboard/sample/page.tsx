import { RelatedRail } from "@/app/related-rail";
import { SourceLink } from "@/app/source-link";
import Link from "next/link";
import { dashboardSample as sample } from "@/lib/dashboard-sample";
import { requirePage } from "@/lib/server-access";
import { SiteHeader } from "../../site-header";

export const metadata = { title: "Sample portfolio snapshot — Trade Analysis" };

export default async function SamplePortfolioPage() {
  const access = await requirePage("/dashboard", "/dashboard/sample");
  return <>
    <SiteHeader current="/dashboard" access={access} />
    <main id="main" className="feed-layout">
      <div className="feed-rail">
      <Link className="inline-block py-3 underline" href="/dashboard">← Back to dashboard</Link>
      <header className="space-y-3">
        <p className="text-sm font-semibold uppercase tracking-widest text-[var(--green)]">Illustrative sample · {sample.sourceStatus}</p>
        <h1 className="text-5xl" style={{fontFamily:"var(--display)"}}>{sample.source.name}</h1>
        <p>As of <time dateTime="2026-11-19T15:30:00-05:00">19 Nov 2026, 15:30 UTC−5</time> · US dollar (USD)</p>
      </header>
      </div>
      <div className="feed-stream">
      <dl className="evidence-card grid gap-6 sm:grid-cols-2">
        {[["Cash balance","USD 15,000.00"],["Reported holding",sample.reportedHolding]].map(([key,value]) =>
          <div key={key} className="grow basis-60"><dt>{key}</dt><dd className="mt-2 text-2xl sm:text-3xl">{value}</dd></div>)}
      </dl>
      <section className="paper-check">
        <h2 className="mb-4 text-xl font-semibold">DEMO position</h2>
        <dl className="divide-y">
          {[["Reported average cost per share","USD 100.00"],["Market price","Unknown"],["Market value",sample.marketValue],["Unrealized gain or loss","Unknown"],["Open orders","None"]].map(([key,value]) =>
            <div className="flex flex-wrap justify-between gap-3 py-3" key={key}><dt>{key}</dt><dd className="font-semibold">{value}</dd></div>)}
        </dl>
      </section>
      <p>No dated price is available for DEMO, so the total portfolio value is unknown. {sample.nextStep}</p>
      <SourceLink className="inline-block py-3 underline" href={sample.source.href}>View source JSON on GitHub</SourceLink>
    </div>
      <RelatedRail topic="portfolio"/>
    </main>
  </>;
}
