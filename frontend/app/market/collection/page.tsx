import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../../site-header";
import { CollectionFeed } from "./feed";

export const metadata = {
  title: "Market data collection — Trade Analysis",
  description: "Search and sort USD pairs, compare price changes and check the source and timestamp of each quote.",
};

export default async function CollectionPage() {
  return <>
    <SiteHeader current={"/market/collection"} access={await readAccess()} />
    <main id="main" className="min-h-screen bg-[#f1f3f5] py-5 sm:py-6">
      <CollectionFeed />
    </main>
  </>;
}
