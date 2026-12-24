import { RelatedRail } from "@/app/related-rail";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../../site-header";
import { Story } from "./story";

export const metadata = {title:"News summary — Trade Analysis"};

export default async function NewsArticle({params}:{params:Promise<{id:string}>}) {
  const {id} = await params;
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  return <>
    <SiteHeader current="/news" access={await readAccess()}/>
    <main id="main" className="feed-layout">
      <div className="feed-rail">
        <Link href="/news" className="inline-block py-3 underline">← All headlines</Link>
        <p className="eyebrow">Finance news</p>
      </div>
      <div className="feed-stream"><Story key={id} id={id}/></div>
      <RelatedRail topic="news"/>
    </main>
  </>;
}
