import type { Metadata } from "next";
import { SkipLink, JumpLink } from "../skip-link";
import Link from "next/link";
import type { QueueFilter } from "@/lib/demo-plans";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../site-header";
import { PlanQueue } from "./plan-queue";
import { CodeXml, FileText, ListFilter, Sparkles, ChartCandlestick } from "lucide-react";
import styles from "./workspace.module.css";

export const metadata: Metadata = {
  title: "Team workspace demo — Trade Analysis",
  description: "Practice reviewing sample trade plans, checking evidence and recording decisions in this browser tab.",
};

type Params = { status?: string | string[]; plan?: string | string[] };

export default async function Workspace({ searchParams }: { searchParams: Promise<Params> }) {
  const { status, plan } = await searchParams;
  const filter: QueueFilter = status === "pending" || status === "decided" || status === "draft" ? status : "all";
  return (
    <>
      <SiteHeader current="/workspace" access={await readAccess()} />
      <main id="main" className={`feed-layout team-workspace ${styles.layout}`}>
        <SkipLink target="plan-detail" label="Skip to review"/>
        <header className="workspace-heading feed-rail">
          <div className={styles.label}>Team workspace · Demo</div>
          <h1>Plan reviews</h1>
          <p className={styles.hint}>Changes stay in this tab.</p>
          <nav className="page-shortcuts" aria-label="Quick links">
            <JumpLink target="plan-filters"><ListFilter/>Filter plans</JumpLink>
            <Link href="/research"><Sparkles/>AI research</Link>
            <Link href="/market/collection"><ChartCandlestick/>Market collection</Link>
            <Link href="/api-tester"><CodeXml/>API tester</Link>
            <JumpLink target="pilot-terms"><FileText/>Pilot terms</JumpLink>
          </nav>
        </header>
        <div className={`feed-stream ${styles.stream}`}>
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
