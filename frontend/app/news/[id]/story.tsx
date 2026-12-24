"use client";

import { useEffect } from "react";
import { ArrowUpRight } from "lucide-react";
import { NewsImage } from "../../news-image";
import { Actions, NewsPlaceholder, useNews } from "../../news-feed";

export function Story({id}:{id:string}) {
  const {data,reload} = useNews();
  const story = data?.stories.find(item=>item.id===id);
  useEffect(()=>{
    if (data!==undefined) document.title = (story?.title ?? "Summary unavailable")+" | Trade Analysis";
  },[data,story]);
  if (data === undefined) return <div>
    <span className="sr-only" role="status">Loading news summary…</span>
    <div aria-busy="true"><NewsPlaceholder detail/></div>
  </div>;
  if (!story) return <section className="feed-card">
    <h1 className="text-2xl font-semibold">Summary unavailable</h1>
    <p>{data ? "This story is no longer in the current headlines or its feed is unavailable." : "We couldn’t load the news feed."}</p>
    <button className="min-h-11 underline" onClick={reload}>Retry</button>
  </section>;

  const published = new Date(story.date).toISOString();
  return <article className="feed-card space-y-4">
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <strong className="text-[var(--green)]">{story.source}</strong>
      <time className="text-[var(--muted)]" dateTime={published}>{published.slice(0,16).replace("T"," ")} UTC</time>
    </div>
    <h1 className="text-3xl leading-tight font-semibold">{story.title}</h1>
    <NewsImage path={story.photoPath} lead/>
    <h2 className="text-sm font-bold text-[var(--green)]">Publisher summary</h2>
    <p className="text-lg leading-relaxed">{story.summary && story.summary !== story.title
      ? story.summary : "The publisher didn’t include a separate summary with this headline."}</p>
    <a href={story.url} target="_blank" rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--green)] px-4 py-3 font-semibold text-white">
      Read more at {story.source} <ArrowUpRight size={18} aria-hidden="true"/>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
    <Actions title={story.title} url={story.url} sharePath={`/news/${story.id}`}/>
  </article>;
}
