"use client";
import { Skeleton } from "./ui-skeleton";

import Link from "next/link";
import { NewsImage } from "./news-image";
import { EditorialImage } from "./editorial-image";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Dropdown } from "./nav-dropdown";
import type { NewsStory } from "@/lib/headlines";
import styles from "./media-menu.module.css";

type Article = {slug:string; title:string; topic:string};

function Preview({photo,label,title}:{photo?:string; label:string; title:string}) {
  return <>
    {photo && !photo.startsWith("/api/news-photo/") ?
      <EditorialImage id={photo} size="menu" alt=""/> : <NewsImage menu path={photo}/>}
    <span><small>{label}</small><strong>{title}</strong></span>
  </>;
}

function FeaturedNews() {
  const [stories,setStories] = useState<NewsStory[]>();
  useEffect(()=>{
    const controller = new AbortController();
    fetch("/api/news",{signal:controller.signal})
      .then(response=>response.ok ? response.json() : {stories:[]})
      .then(({stories})=>setStories(stories.slice(0,2)))
      .catch(()=>{ if (!controller.signal.aborted) setStories([]); });
    return ()=>controller.abort();
  },[]);
  if (!stories) return <div role="status" aria-label="Loading headlines">
    {[1,2].map(i=><div key={i} className="flex items-center gap-3 py-2">
      <Skeleton width={84} height={64} variant="block"/>
      <span className="grid flex-1 gap-2"><Skeleton width="50%"/><Skeleton/></span>
    </div>)}
  </div>;
  if (!stories.length) return <p role="status">Headlines unavailable. Open News to retry.</p>;
  return stories.map(story=><Link key={story.url} href={`/news/${story.id}`} prefetch={false}>
    <Preview photo={story.photoPath} title={story.title} label={story.source}/>
    <ArrowRight size={15} aria-hidden="true"/>
  </Link>);
}

export function MediaMenu({articles,current}:{articles:Article[]; current:string}) {
  return <Dropdown id="media-panel" label="News Media" current={current.startsWith("/news") || current.startsWith("/blog")}>
        <section aria-label="Featured news">
          <Link className={styles.heading} href="/news" aria-current={current==="/news"?"page":current.startsWith("/news/")?"location":undefined}>News <ArrowRight size={18}/></Link>
          <FeaturedNews/>
        </section>
        <section aria-label="Featured blog articles">
          <Link className={styles.heading} href="/blog" aria-current={current==="/blog"?"page":current.startsWith("/blog/")?"location":undefined}>Blog <ArrowRight size={18}/></Link>
          {articles.map(post=><Link key={post.slug} href={"/blog/"+post.slug}>
            <Preview photo={post.slug} label={post.topic} title={post.title}/>
          </Link>)}
        </section>
  </Dropdown>;
}
