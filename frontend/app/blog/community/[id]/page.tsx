import { cache } from "react";
import {pageQuery,type ReadingQuery} from "@/lib/reading";
import { RelatedRail } from "@/app/related-rail";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readAccess } from "@/lib/server-access";
import { community } from "@/lib/community";
import { SiteHeader } from "../../../site-header";
import { Actions } from "../../../news-feed";

type Props = {params:Promise<{id:string}>;searchParams:Promise<ReadingQuery>};
const loadPost = cache(async (id:string)=>{
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)) notFound();
  const post = await community<{title:string;body:string}>("/"+id);
  if (!post) notFound();
  return post;
});

export async function generateMetadata({params}:Props) {
  const post = await loadPost((await params).id);
  return {title:post.title+" | Member posts"};
}

export default async function Article({params,searchParams}:Props) {
  const {id} = await params;
  const post = await loadPost(id);
  const query = pageQuery((await searchParams).page);
  return <>
    <SiteHeader current={"/blog/community/"+id} access={await readAccess()}/>
    <main id="main" className="feed-layout">
      <div className="feed-rail"><Link className="inline-block py-3 underline" href={"/blog/community"+query}>← Member posts</Link></div>
      <div className="feed-stream">
        <article aria-label={post.title} className="feed-card space-y-5">
          <p>Community contributor</p>
          <h1 className="text-3xl font-semibold">{post.title}</h1>
          <p className="whitespace-pre-wrap leading-7">{post.body}</p>
          <p className="text-xs">Likes and saves stay on this browser.</p>
          <Actions title={post.title} url={"/blog/community/"+id}/>
        </article>
      </div>
      <RelatedRail topic="research"/>
    </main>
  </>;
}
