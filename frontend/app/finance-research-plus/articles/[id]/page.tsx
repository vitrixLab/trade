import { SourceLink } from "@/app/source-link";
import { InstitutionMark } from "../../institution-mark";
import {requirePage} from "@/lib/server-access";
import {notFound} from "next/navigation";
import {articles} from "../../fixtures";
import {library,ResearchShell} from "../../shell";
import styles from "../../research.module.css";
import {pageQuery,type ReadingQuery} from "@/lib/reading";
import Link from "next/link";

type Props = {params:Promise<{id:string}>;searchParams:Promise<ReadingQuery>};

export async function generateMetadata({params}:Props) {
  await requirePage(library);
  const {id} = await params;
  const item = articles.find(a=>a.id===id);
  return {title:(item?.title ?? "Publication unavailable")+" | Finance Research+"};
}

export default async function Article({params,searchParams}:Props) {
  const query = await searchParams;
  const filters = new URLSearchParams();
  if (typeof query.q==="string" && query.q.trim()) filters.set("q",query.q.trim());
  for (const key of ["topic","institution"] as const) {
    const value = query[key];
    if (typeof value==="string" && articles.some(a=>a[key]===value)) filters.set(key,value);
  }
  if (typeof query.page==="string" && pageQuery(query.page)) filters.set("page",query.page);
  await requirePage(library);
  const {id} = await params;
  const item = articles.find(a=>a.id===id);
  if (!item) notFound();
  return <ResearchShell reading articleId={id}>
    <Link href={filters.size ? library+"?"+filters : library}>← {filters.size ? "Back to results" : "All financial articles"}</Link>
    <article className={styles.panel}>
      <div className={styles.byline}>
        <InstitutionMark name={item.institution}/>
        <div><strong>{item.institution}</strong><small><time>{item.date}</time> &middot; Historical release</small></div>
      </div>
      <h1>{item.title}</h1>
      <p>Published by {item.author} · {item.topic}</p>
      <SourceLink href={item.url}>Read the original {item.id.startsWith("fomc-") ? "statement" : "publication"} ↗</SourceLink>
      <h2>Publication summary</h2>
      <p>{item.summary}</p>
      <h2>{item.heading}</h2>
      <p>{item.note}</p>
      <p>Related indicator · {item.indicator}</p>
      <small>Local pilot · Summary and interpretation by OpenAI GPT-6, 18 Dec 2026. Human review pending. Source ID {item.id}.</small>
    </article>
  </ResearchShell>;
}
