import { RelatedRail } from "@/app/related-rail";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { demoPreview } from "@/lib/qa-demo.mjs";
import { returnPath, withDestination } from "@/lib/access";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../site-header";
import { AccountPanel } from "../account/account-panel";

export const metadata = {
  title: "Sign in — Trade Analysis",
  description: "Sign in to Trade Analysis to open your workspace or return to the page you requested.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = returnPath((await searchParams).next);
  const access = await readAccess();
  if (access.unavailable) throw new Error("Could not verify your session.");
  if (access.role !== "public") redirect(access.needsSetup ? withDestination("/account", next) : next);
  const preview = demoPreview((await headers()).get("host"));
  return <><SiteHeader current="/login" access={access} /><main id="main" className="feed-layout account-page">
    <AccountPanel page="login" next={next} qaDemo={!!preview} />
    <RelatedRail topic="portfolio"/>
  </main></>;
}
