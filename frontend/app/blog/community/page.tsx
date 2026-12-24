import { Suspense } from "react";
import { Skeleton } from "../../ui-skeleton";
import { RelatedRail } from "@/app/related-rail";
import { ReadingReturn } from "../../reading-return";
import Link from "next/link";
import { readAccess } from "@/lib/server-access";
import { community } from "@/lib/community";
import { SiteHeader } from "../../site-header";
import { Pagination } from "../../pagination";

export const metadata = {title:"Member posts — Trade Analysis"};

type Page = {pages:number;current:number;entries:{submission_id:string;title:string;excerpt:string}[]};

export default async function Community({searchParams}:{searchParams:Promise<{page?:string}>}) {
  const {page} = await searchParams;
  const n = typeof page==="string" && /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1;

  return <>
    <SiteHeader current="/blog/community" access={await readAccess()}/>
    <main id="main" className="feed-layout">
      <div className="feed-rail">
        <Link className="inline-block py-3 underline" href="/blog">← Research blog</Link>
        <h1>Member posts</h1>
        <Link className="inline-block py-3 underline" href="/blog/write">Write a post</Link>
      </div>
      <div className="feed-stream">
        <Suspense key={n} fallback={<div className="feed-card grid gap-4" role="status" aria-label="Loading member posts">
          <Skeleton width="35%"/><Skeleton width="80%" height={26}/><Skeleton/><Skeleton width="65%"/>
        </div>}>
          <Posts n={n}/>
        </Suspense>
      </div>
      <RelatedRail topic="research"/>
    </main>
  </>;
}

async function Posts({n}:{n:number}) {
  const data = await community<Page>("?page="+n).catch(()=>null);
  return <>
    {!data ? <p role="alert">Member posts are currently unavailable. <a href={"/blog/community?page="+n} className="inline-block py-3 underline">Retry</a></p> : <>
      <ReadingReturn/>
      {!data.entries.length && <p>Approved member articles will appear here.</p>}
      {data.entries.map(post=><article aria-label={post.title} className="feed-card space-y-3" key={post.submission_id}>
        <p>Community contributor</p>
        <h2 className="text-2xl font-semibold"><Link className="inline-block py-3 underline" id={"read-"+post.submission_id} href={"/blog/community/"+post.submission_id+(data.current>1 ? "?page="+data.current : "")}>{post.title}</Link></h2>
        <p>{post.excerpt}</p>
      </article>)}
      <Pagination path="/blog/community" pages={data.pages} current={data.current}/>
    </>}
  </>;
}
