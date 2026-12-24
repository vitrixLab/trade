import { RelatedRail } from "@/app/related-rail";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../site-header";
import { NewsFeed } from "../news-feed";

export const metadata = {title:"Finance news — Trade Analysis"};

export default async function News({searchParams}:{searchParams:Promise<{page?:string|string[]}>}) {
  return <>
    <SiteHeader current="/news" access={await readAccess()}/>
    <main id="main" className="feed-layout">
      <div className="feed-rail"><h1>Business headlines</h1>
        <p>Open a headline for a summary and a link to the original reporting. Feeds may be delayed.</p>
      </div>
      <div className="feed-stream"><NewsFeed page={(await searchParams).page}/></div>
      <RelatedRail topic="news"/>
    </main>
  </>;
}
