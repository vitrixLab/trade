import { SourceLink } from "@/app/source-link";
import { paginate, Pagination } from "../../pagination";
import { InstitutionMark } from "../institution-mark";
import { Actions } from "../../news-feed";
import { ReadingReturn } from "../../reading-return";
import Link from "next/link";
import {articles} from "../fixtures";
import {library,ResearchShell} from "../shell";
import styles from "../research.module.css";

export const metadata = {title:"Financial Articles · Finance Research+"};
export default async function Library({searchParams}:{searchParams:Promise<{q?:string;topic?:string;institution?:string;page?:string}>}) {
  const params = await searchParams;
  const q = typeof params.q==="string" ? params.q.trim() : "";
  const topic = typeof params.topic==="string" ? params.topic : "";
  const institution = typeof params.institution==="string" ? params.institution : "";
  const institutions = [...new Set(articles.map(a=>a.institution))].sort();
  const topics = [...new Set(articles.map(a=>a.topic))].sort();
  const aliases:Record<string,string> = {
    "International Monetary Fund":"IMF","Bank for International Settlements":"BIS",
    "Bank of England":"BoE","European Central Bank":"ECB","Financial Stability Board":"FSB",
    "Reserve Bank of Australia":"RBA","Federal Reserve":"FOMC Fed","Bank of Canada":"BoC",
  };
  const hits = articles.filter(a=>(!institution || a.institution===institution) &&(!topic || a.topic===topic) &&
    [a.title,a.summary,a.author,a.institution,a.date,a.indicator,a.topic,aliases[a.institution]].join(" ").toLowerCase().includes(q.toLowerCase()));
  const {entries,current,pages} = paginate(hits,params.page,5);
  const filters = new URLSearchParams();
  if (q) filters.set("q",q);
  if (topic) filters.set("topic",topic);
  if (institution) filters.set("institution",institution);
  const path = filters.size ? library+"?"+filters : library;
  if (current>1) filters.set("page",String(current));
  const context = filters.size ? "?"+filters : "";
  return <ResearchShell reading>
    <h1>Financial Articles</h1>
    <p>Local pilot · {articles.length} releases from {institutions.length} institutions. AI-assisted notes. Human review pending.</p>
    <form className={`feed-card ${styles.filters}`} action={library}>
      <label>Search publications<input name="q" type="search" defaultValue={q} placeholder="Title, date or IMF"/></label>
      <label>Institution<select name="institution" defaultValue={institution}>
        <option value="">All institutions</option>
        {institutions.map(name=><option key={name}>{name}</option>)}
      </select></label>
      <label>Topic<select name="topic" defaultValue={topic}>
        <option value="">All topics</option>
        {topics.map(name=><option key={name}>{name}</option>)}
      </select></label>
      <button>Search</button><Link href={library}>Clear</Link>
    </form>
    <ReadingReturn/>
    {!hits.length && <p role="status">No matching publications. Try a different search.</p>}
    {hits.length>0 && <small role="status">Showing {(current-1)*5+1}–{(current-1)*5+entries.length} of {hits.length} · Newest first</small>}
    {entries.map(a=><article key={a.id} className={`feed-card trade-scallops ${styles.post}`}>
      <div className={styles.byline}>
        <InstitutionMark name={a.institution}/>
        <div><strong>{a.institution}</strong><small>{a.author!==a.institution && a.author+" · "}<time>{a.date}</time></small></div>
      </div>
      <h2><Link id={"read-"+a.id} href={library+"/"+a.id+context}>{a.title}</Link></h2>
      <p>{a.summary}</p>
      <small>{a.indicator} · {a.topic}</small>
      <SourceLink href={a.url}>Original publication ↗</SourceLink>
      <Actions title={a.title} url={library+"/"+a.id}/>
    </article>)}
    <Pagination path={path} current={current} pages={pages}/>
  </ResearchShell>;
}
