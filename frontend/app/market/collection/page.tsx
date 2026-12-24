import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../../site-header";
import { CollectionFeed } from "./feed";

export const metadata = { title: "Market data collection — Trade Analysis" };

export default async function CollectionPage() {
  return <>
    <SiteHeader current={"/market/collection"} access={await readAccess()} />
    <main id="main" className="min-h-screen bg-[#f1f3f5] py-5 sm:py-6">
      <CollectionFeed />
    </main>
  </>;
}
