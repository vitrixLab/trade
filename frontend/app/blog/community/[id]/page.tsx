import { RelatedRail } from "@/app/related-rail";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readAccess } from "@/lib/server-access";
import { community } from "@/lib/community";
import { SiteHeader } from "../../../site-header";
import { Actions } from "../../../news-feed";

export const metadata = {title:"Member article — Trade Analysis"};

export default async function Article({params}:{params:Promise<{id:string}>}) {
  const {id} = await params;
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)) notFound();
  const post = await community<{title:string;body:string}>("/"+id);
  if (!post) notFound();
  return <>
    <SiteHeader current="/blog" access={await readAccess()}/>
    <main id="main" className="feed-layout">
      <div className="feed-rail"><Link className="inline-block py-3 underline" href="/blog/community">← Member posts</Link></div>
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
