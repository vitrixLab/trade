import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { collectionSymbols, sourcePath } from "@/lib/collection";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "@/app/site-header";
import { RelatedRail } from "@/app/related-rail";
import { names } from "../collection/names";
import { PairLogo } from "../collection/quote";

export const metadata = { title: "Market sources — Trade Analysis" };

export default async function Sources() {
  return <>
    <SiteHeader current={"/market/source"} access={await readAccess()}/>
    <main className="feed-layout" id="main">
      <div className="feed-rail">
        <Link className="inline-flex items-center gap-2 py-3" href="/market/collection"><ArrowLeft size={16} aria-hidden/> Market feed</Link>
        <h1>Market sources</h1>
      </div>
      <div className="feed-stream">
        {["Gold and FX","Crypto"].map((group,index)=><section key={group}>
          <h2 className="mb-3 text-xl font-semibold">{group}</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {collectionSymbols.filter(symbol=>Number(!["EURUSD","XAUUSD"].includes(symbol))===index).map(symbol=>
              <li key={symbol}><Link href={sourcePath(symbol)} prefetch={false}
                className="flex items-center gap-3 rounded-2xl border border-[var(--line)] p-3 hover:bg-[#edf7ef]">
                <PairLogo symbol={symbol}/>
                <span><strong className="block">{symbol.slice(0,-3)} / USD</strong>
                  <span className="text-sm text-[var(--muted)]">{names[symbol]}</span></span>
                <ChevronRight className="ml-auto" size={16} aria-hidden/>
              </Link></li>)}
          </ul>
        </section>)}
      </div>
      <RelatedRail topic="markets"/>
    </main>
  </>;
}
