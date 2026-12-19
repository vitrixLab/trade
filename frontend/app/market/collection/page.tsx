import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../../site-header";
import { CollectionFeed } from "./feed";

export const metadata = { title: "Market data collection — Trade Analysis" };

export default async function CollectionPage() {
  return <>
    <SiteHeader current="/research" access={await readAccess()} />
    <main id="main" className="min-h-screen bg-[#f1f3f5] px-3 py-5 sm:px-6 sm:py-9">
      <CollectionFeed />
    </main>
  </>;
}
