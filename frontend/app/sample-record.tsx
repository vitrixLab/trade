import Link from "next/link";
import { RelatedRail } from "./related-rail";
import { SiteHeader } from "./site-header";
import type { SiteAccess } from "@/lib/server-access";

type Props = {
  access: SiteAccess;
  parent: string;
  back: string;
  title: string;
  summary: string;
  data: object;
  measures: [string,string][];
};

export function SampleRecord({access,parent,back,title,summary,data,measures}:Props) {
  return <>
    <SiteHeader current={parent + "/source"} access={access}/>
    <main id="main" className="feed-layout">
      <nav className="feed-rail" aria-label="Source navigation">
        <Link className="inline-block py-3 underline" href={parent}>&larr; {back}</Link>
      </nav>
      <article className="feed-stream min-w-0">
        <header className="feed-card space-y-3">
          <small className="font-semibold uppercase tracking-wider">Sample record</small>
          <h1 className="text-4xl" style={{fontFamily:"var(--display)"}}>{title}</h1>
          <p>{summary}</p>
        </header>
        <dl className="paper-check grid gap-4 sm:grid-cols-2">
          {measures.map(([label,value])=><div key={label}>
            <dt className="text-sm">{label}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
          </div>)}
        </dl>
        <section className="feed-card min-w-0">
          <h2 className="mb-3 text-lg font-semibold">Full record (JSON)</h2>
          <pre className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{JSON.stringify(data,null,2)}</pre>
        </section>
      </article>
      <RelatedRail topic={parent.startsWith("/dashboard") ? "portfolio" : "charts"}/>
    </main>
  </>;
}
