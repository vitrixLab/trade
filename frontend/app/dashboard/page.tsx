import { RelatedRail } from "@/app/related-rail";
import type { Metadata } from "next";
import { dashboardSample } from "@/lib/dashboard-sample";
import { requirePage } from "@/lib/server-access";
import { SiteHeader } from "../site-header";
import styles from "./dashboard.module.css";
import { DashboardView } from "./dashboard-view";

export const metadata: Metadata = { title: "Portfolio — Trade Analysis" };

export default async function DashboardPage() {
  const access = await requirePage("/dashboard");
  return (
    <>
      <SiteHeader current="/dashboard" access={access} />
      <main id="main" className={`feed-layout ${styles.page}`}>
        <DashboardView sample={dashboardSample} />
        <RelatedRail topic="portfolio"/>
      </main>
    </>
  );
}
