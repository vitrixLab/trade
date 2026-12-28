import { RelatedRail } from "@/app/related-rail";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { demoPreview } from "@/lib/qa-demo.mjs";
import { returnPath, withDestination } from "@/lib/access";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../site-header";
import { AccountPanel } from "../account/account-panel";

export const metadata = { title: "Sign in — Trade Analysis" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = returnPath((await searchParams).next);
  const access = await readAccess();
  if (access.unavailable) throw new Error("Could not verify your session.");
  if (access.role !== "public") redirect(access.needsSetup ? withDestination("/account", next) : next);
  const preview = demoPreview((await headers()).get("host"));
  const validFor = preview ? Math.max(1000, preview.until - Date.now() + 1000) : undefined;
  return <><SiteHeader current="/login" access={{ ...access, validFor }} /><main id="main" className="feed-layout account-page">
    <AccountPanel page="login" next={next} qaDemo={!!preview} />
    <RelatedRail topic="portfolio"/>
  </main></>;
}
