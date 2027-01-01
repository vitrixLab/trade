import Link from "next/link";
import { RelatedRail } from "@/app/related-rail";
import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { demoCookie, demoPreview } from "@/lib/qa-demo.mjs";
import { individualLogin, returnPath, withDestination } from "@/lib/access";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../site-header";
import { AccountPanel } from "../account/account-panel";

export const metadata = {
  title: "Sign in — Trade Analysis",
  description: "Sign in to Trade Analysis to open your workspace or return to the page you requested.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; member?: string }> }) {
  const params = await searchParams;
  const next = returnPath(params.next);
  const individual = params.member === "1";
  const access = await readAccess();
  if (access.unavailable) throw new Error("Could not verify your session.");
  const switching = access.role === "demo" && individual;
  if (access.role !== "public" && !switching) redirect(access.needsSetup ? withDestination("/account", next) : next);
  const preview = !individual && demoPreview((await headers()).get("host"));
  return <><SiteHeader current="/login" access={switching ? {role:"public"} : access} /><main id="main" className="feed-layout account-page">
    <AccountPanel key={preview ? "sample" : "individual"} page="login" next={next} qaDemo={!!preview} clearSample={!preview && (await cookies()).has(demoCookie)} />
    {preview && <Link prefetch={false} href={individualLogin(next)}>Sign in with an individual account</Link>}
    <RelatedRail topic="portfolio"/>
  </main></>;
}
