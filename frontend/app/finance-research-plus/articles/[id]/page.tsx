import { SourceLink } from "@/app/source-link";
import { InstitutionMark } from "../../institution-mark";
import {notFound} from "next/navigation";
import {articles} from "../../fixtures";
import {library,ResearchShell} from "../../shell";
import styles from "../../research.module.css";
import Link from "next/link";

export default async function Article({params}:{params:Promise<{id:string}>}) {
  const {id} = await params;
  const item = articles.find(a=>a.id===id);
  if (!item) notFound();
  return <ResearchShell reading articleId={id}>
    <Link href={library}>← All financial articles</Link>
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
