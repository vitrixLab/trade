import { SourceLink } from "@/app/source-link";
import Link from "next/link";
import { EditorialImage } from "@/app/editorial-image";
import { notFound } from "next/navigation";
import { posts } from "@/lib/posts";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../../site-header";
import { Actions, NewsFeed } from "../../news-feed";

type Props = {params:Promise<{slug:string}>};

async function article({params}:Props) {
  const {slug} = await params;
  return posts.find(post=>post.slug===slug) ?? notFound();
}

export async function generateMetadata(props:Props) {
  const post = await article(props);
  return {title:post.title+" — Trade Analysis", description:post.paragraphs[0], publisher:"Trade Analysis"};
}

export default async function Post(props:Props) {
  const post = await article(props);
  const page = Math.floor(posts.indexOf(post)/3)+1;
  return <>
    <SiteHeader current="/blog" access={await readAccess()}/>
    <main id="main" className="feed-layout">
      <div className="feed-rail">
        <Link href={page===1?"/blog":"/blog?page="+page} className="inline-block py-3 underline">← Research blog</Link>
        <p className="mt-6 font-semibold">Trade Analysis</p><p>{post.topic}</p>
      </div>
      <div className="feed-stream">
        <article aria-label={post.title} className="feed-card space-y-5 leading-7">
          <h1 className="text-3xl font-semibold leading-tight">{post.title}</h1>
          <EditorialImage id={post.slug} size="article" alt={post.image.alt} className="aspect-video w-full rounded-xl object-cover"/>
          <p className="text-xs text-[var(--muted)]">Photo via <SourceLink href="https://unsplash.com/" className="underline">Unsplash</SourceLink></p>
          {post.paragraphs.map(text=><p key={text}>{text}</p>)}
          <Link className="inline-block underline" href={post.link}>{post.action}</Link>
          <p className="text-xs">Likes and saves stay on this browser.</p>
          <Actions title={post.title} url={"/blog/"+post.slug}/>
        </article>
        <NewsFeed limit={2}/>
      </div>
    </main>
  </>;
}
