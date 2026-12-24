"use client";
import { Skeleton } from "./ui-skeleton";

import Link from "next/link";
import { NewsImage } from "./news-image";
import { EditorialImage } from "./editorial-image";
import { ChartCandlestick, FlaskConical, Newspaper, Braces, BookOpen, ChevronDown, ArrowRight } from "lucide-react";
import { createContext, useContext, type ReactNode, useEffect, useRef, useState } from "react";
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

const MenuContext = createContext<{
  active:string | null;
  select:(id:string | null)=>void;
}>({active:null, select:()=>{} });

export function WorkspaceNav({children}:{children:ReactNode}) {
  const [active,select] = useState<string|null>(null);
  return <MenuContext.Provider value={{active,select}}>
    <nav aria-label="Workspace">{children}</nav>
  </MenuContext.Provider>;
}

function Dropdown({id,label,current,children}:{
  id:string; label:string; current:boolean; children:ReactNode
}) {
  const {active,select} = useContext(MenuContext);
  const open = active === id;
  const pinned = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const cancel = ()=>window.clearTimeout(timer.current);
  useEffect(()=>{
    if (!open) return;
    function dismiss(event:PointerEvent) {
      if (!root.current?.contains(event.target as Node)) select(null);
    }
    function escape(event:KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (root.current?.contains(document.activeElement)) trigger.current?.focus();
      select(null);
    }
    document.addEventListener("pointerdown",dismiss);
    document.addEventListener("keydown",escape);
    return ()=>{
      pinned.current = false;
      cancel();
      document.removeEventListener("pointerdown",dismiss);
      document.removeEventListener("keydown",escape);
    };
  },[open,select]);
  return <div ref={root} className={styles.menu}
    onPointerEnter={event=>{
      cancel();
      if (event.pointerType==="mouse") select(id);
    }}
    onPointerLeave={event=>{
      if (open && event.pointerType==="mouse" && !root.current?.contains(document.activeElement)) {
        timer.current = window.setTimeout(()=>select(null),300);
      }
    }}
    onBlur={event=>{if (open && !event.currentTarget.contains(event.relatedTarget)) select(null);}}>
    <button ref={trigger} type="button" aria-expanded={open} aria-controls={id}
      data-active={current}
      onClick={event=>{
        cancel();
        pinned.current = !open || (!pinned.current && event.detail > 0);
        select(pinned.current ? id : null);
      }}>
      {label} <ChevronDown size={16} aria-hidden="true"/>
    </button>
    <div id={id} hidden={!open} className={styles.panel}
      onClick={event=>{if ((event.target as Element).closest("a")) select(null);}}>
      {open && children}
    </div>
  </div>;
}

const researchLinks = [
  ["/research", "Research overview", BookOpen],
  ["/market/collection", "Market Collection", Newspaper],
  ["/evidence", "Pair Charts", ChartCandlestick],
  ["/evidence/usgold", "USGOLD paper scenario", FlaskConical],
  ["/api-tester", "API Tester", Braces],
] as const;

export function ResearchMenu({current}:{current:string}) {
  return <Dropdown id="research-panel" label="AI Research"
    current={researchLinks.some(([path])=>current===path) || current.startsWith("/evidence/") || current.startsWith("/market/")}>
    {["Markets","Research tools"].map((heading,index)=>
      <section key={heading} aria-label={heading}>
        <h2 className={styles.category}>{heading}</h2>
        {researchLinks.slice(index ? 3 : 0,index ? undefined : 3).map(([href,title,Icon])=>
          <Link key={href} href={href} aria-current={current===href?"page":undefined}>
            <Icon size={18} aria-hidden="true"/><strong>{title}</strong>
          </Link>)}
      </section>)}
  </Dropdown>;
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
