import { RelatedRail } from "@/app/related-rail";
import type { Metadata } from "next";
import { canOpen, returnPath } from "@/lib/access";
import { requirePage } from "@/lib/server-access";
import { SiteHeader } from "../site-header";
import { AccountPanel } from "./account-panel";

export const metadata: Metadata = { title: "Your account — Trade Analysis" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const access = await requirePage("/account");
  return <><SiteHeader current="/account" access={access} /><main id="main" className="feed-layout account-page">
    <AccountPanel page="account" financeEnabled={canOpen(access, "/finance-research-plus")} next={returnPath((await searchParams).next)} qaDemo={access.role === "demo"} />
    <RelatedRail topic="portfolio"/>
  </main></>;
}
