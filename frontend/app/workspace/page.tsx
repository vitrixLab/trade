import type { Metadata } from "next";
import Link from "next/link";
import type { QueueFilter } from "@/lib/demo-plans";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../site-header";
import { PlanQueue } from "./plan-queue";

export const metadata: Metadata = { title: "Team workspace demo — Trade Analysis" };

type Params = { status?: string | string[]; plan?: string | string[] };

export default async function Workspace({ searchParams }: { searchParams: Promise<Params> }) {
  const { status, plan } = await searchParams;
  const filter: QueueFilter = status === "pending" || status === "decided" || status === "draft" ? status : "all";
  return (
    <>
      <SiteHeader current="/workspace" access={await readAccess()} />
      <main id="main" className="feed-layout team-workspace">
        <header className="workspace-heading feed-rail">
          <div className="eyebrow"><span className="short-rule" /> Team workspace demo</div>
          <h1>Plan reviews</h1>
          <p className="intro">Try the analyst and reviewer steps with sample plans. Your changes stay in this tab.</p>
          <nav className="page-shortcuts" aria-label="Quick links">
            <a className="quiet-link" href="#plan-filters">Filter plans</a>
            <a className="quiet-link" href="#pilot-terms">Pilot terms</a>
            <Link className="quiet-link" href="/api-tester">API tester</Link>
          </nav>
        </header>
        <div className="feed-stream">
        <PlanQueue filter={filter} selectedId={typeof plan === "string" ? plan : undefined} />
        <details className="pilot-terms">
          <summary id="pilot-terms">Team pilot terms</summary>
          <p>The proposed design-partner pilot runs for four weeks. The quote for the following month is USD 49 per workspace for three active seats.</p>
        </details>
      </div>
    </main>
    </>
  );
}
