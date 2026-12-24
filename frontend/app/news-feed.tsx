"use client";
import { ReadingReturn } from "./reading-return";
import { Skeleton } from "./ui-skeleton";

import { paginate, Pagination } from "./pagination";
import { NewsImage } from "./news-image";
import Link from "next/link";
import { Bookmark, Heart, Link2, Newspaper } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { NewsStory } from "@/lib/headlines";

type Snapshot = {stories: NewsStory[]; available:number; total:number};

const subscribe = () => () => {};

export function Actions({url,title,sharePath=url}: {url:string;title:string;sharePath?:string}) {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const [message,setMessage] = useState("");
  const key = "trade:reading:" + url;
  const [marks,setMarks] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  });

  function toggle(name:string) {
    const next = marks.includes(name) ? marks.filter(m => m !== name) : [...marks,name];
    setMarks(next);
    try {
      localStorage.setItem(key,JSON.stringify(next));
      setMessage(name === "Save" ? (next.includes(name) ? "Saved on this browser." : "Removed from saved items.") : (next.includes(name) ? "Liked on this browser." : "Like removed."));
    } catch { setMessage("Changes last for this visit."); }
  }

  async function copy() {
    const link = new URL(sharePath,location.origin).href;
    try { await navigator.clipboard.writeText(link); setMessage("Link copied"); }
    catch { setMessage(link); }
  }

  return <>
    <div role="group" aria-label={title} className="mt-3 flex flex-wrap justify-between border-t text-sm font-semibold text-[var(--green)]">
      {["Like","Save"].map((name,i) => {
        const Icon = i ? Bookmark : Heart;
        const active = ready && marks.includes(name);
        return <button key={name} aria-pressed={active} onClick={()=>toggle(name)}
          className="flex min-h-11 items-center gap-1 rounded-lg px-2 hover:bg-green-50 aria-pressed:bg-green-100">
          <Icon size={16} fill={active ? "currentColor" : "none"}/>{name}
        </button>;
      })}
      <button onClick={copy} className="flex min-h-11 items-center gap-1 px-2"><Link2 size={16}/>Copy link</button>
    </div>
    <p aria-live="polite" aria-atomic="true" className="break-all text-sm">{message}</p>
  </>;
}

export function useNews() {
  const [data,setData] = useState<Snapshot | null>();
  const [attempt,retry] = useState(0);
  useEffect(()=>{
    const controller = new AbortController();
    fetch("/api/news",{signal:controller.signal}).then(r=> {
      if (!r.ok) throw Error();
      return r.json();
    }).then(snapshot=>{if (!controller.signal.aborted) setData(snapshot);})
      .catch(()=>{if (!controller.signal.aborted) setData(null);});
    return ()=>controller.abort();
  },[attempt]);

  return {data, reload:()=>{setData(undefined);retry(x=>x+1);}};
}

const newsCard = "flex min-w-0 flex-col rounded-2xl border bg-white p-4 shadow-sm";

export function NewsPlaceholder({detail=false}:{detail?:boolean}) {
  return <div aria-hidden="true" className={detail ? "feed-card space-y-4" : newsCard}>
    <div className={detail ? "flex h-5 items-center" : "mb-3 flex h-5 items-center"}><Skeleton width="60%"/></div>
    {detail && <Skeleton width="84%" height={38}/>}
    <Skeleton variant="block" className="mb-3 aspect-video w-full"/>
    <Skeleton width="72%" height={detail ? 20 : 25}/>
    {detail && <>
      <div className="grid gap-3 py-2"><Skeleton/><Skeleton width="88%"/></div>
      <Skeleton variant="block" width="48%" height={48}/>
    </>}
    <div className="mt-3 flex h-11 items-center justify-between border-t">
      {[1,2,3].map(i=><Skeleton key={i} width="20%"/>)}
    </div>
  </div>;
}

export function NewsFeed({limit,page}: {limit?:number;page?:string|string[]}) {
  const {data,reload} = useNews();
  const {current,pages,entries} = paginate(data?.stories ?? [],page,limit ?? 9);
  return <section aria-label="Finance news" className="my-6 min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-2xl font-semibold">Finance news</h2>
      <div className="flex flex-wrap gap-4 text-sm underline">
        {limit && <Link className="py-3" href="/news">All headlines</Link>}
        <Link className="py-3" href="/blog">Research blog</Link>
      </div>
    </div>
    <p className="text-sm text-[var(--muted)]">Likes and saves stay on this browser.</p>
    <p aria-live="polite" aria-atomic="true" className="mb-4 text-sm text-[var(--muted)]">
      {data === undefined ? "Loading headlines…" : !data?.stories.length ? "Headlines unavailable." :
        `${data.available} of ${data.total} feeds available.` + (!limit ? ` Page ${current} of ${pages}.` : "")}
    </p>
    {!limit && <ReadingReturn ready={data!==undefined}/>}
    {data !== undefined && !data?.stories.length ?
      <button className="min-h-11 px-3 underline" onClick={reload}>Retry</button> :
      <div aria-busy={data===undefined} className={limit === 3 ? "grid gap-4 md:grid-cols-3" : "grid gap-4"}>
        {data===undefined && Array.from({length:limit ?? 1},(_,i)=><NewsPlaceholder key={i}/>)}
        {entries.map((story,index)=>
          <article aria-label={story.title} key={story.url} className={newsCard}>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
              <Newspaper aria-hidden="true" size={17}/><strong>{story.source}</strong>
              <time className="text-xs text-[var(--muted)]" dateTime={new Date(story.date).toISOString()}>
                {new Date(story.date).toISOString().slice(0,16).replace("T"," ")} UTC
              </time>
            </div>
            <Link id={limit ? undefined : "read-"+story.id} href={"/news/"+story.id+(!limit && current>1 ? "?page="+current : "")} prefetch={false} className="grow hover:underline">
              <NewsImage path={story.photoPath} lead={!limit && index === 0}/>
              <h3 className="break-words text-lg font-semibold leading-snug">{story.title}</h3>
            </Link>
            <Actions title={story.title} url={story.url} sharePath={`/news/${story.id}`}/>
          </article>)}
      </div>}
    {!limit && <Pagination path="/news" current={current} pages={pages}/>}
  </section>;
}
