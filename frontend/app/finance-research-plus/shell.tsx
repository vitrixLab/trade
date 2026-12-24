import { RelatedRail } from "@/app/related-rail";
import { ChartNoAxesCombined, LibraryBig, Globe2 } from "lucide-react";
import { SkipLink } from "../skip-link";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePage } from "@/lib/server-access";
import { SiteHeader } from "../site-header";
import styles from "./research.module.css";

export const root = "/finance-research-plus";
export const library = root + "/articles";

export const markets = root + "/global-markets";

export async function ResearchShell({children,articleId,reading=false,globalMarkets=false}:{
  children:React.ReactNode;articleId?:string;reading?:boolean;globalMarkets?:boolean;
}) {
  if (process.env.FINANCE_RESEARCH_PILOT !== "1") notFound();
  const access = await requirePage(globalMarkets ? markets : reading ? library : root);
  return <>
    <SiteHeader access={access} current={articleId ? library + "/" + articleId : globalMarkets ? markets : reading ? library : root}/>
    <main id="main" className={`feed-layout ${styles.main}`}>
      {reading && !articleId && <SkipLink target="reading-results" label="Skip to results"/>}
      <aside className={`feed-rail ${styles.header}`}>
        <strong>Finance Research+</strong>
        <nav aria-label="Finance Research+">
          <Link href={root} aria-current={!reading && !globalMarkets ? "page" : undefined}><ChartNoAxesCombined aria-hidden="true" size={20}/>Macroeconomics</Link>
          <Link href={library} aria-current={articleId ? "location" : reading ? "page" : undefined}><LibraryBig aria-hidden="true" size={20}/>Financial Articles</Link>
          <Link href={markets} aria-current={globalMarkets ? "page" : undefined}><Globe2 aria-hidden="true" size={20}/>Global Markets</Link>
        </nav>
      </aside>
      <div className="feed-stream">{children}</div>
      <RelatedRail topic="research"/>
    </main>
  </>;
}
