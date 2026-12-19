import type { Metadata } from "next";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../site-header";
import { ApiTesterClient } from "./api-tester-client";

export const metadata: Metadata = {
  title: "API tester — Trade Analysis",
};

export default async function ApiTesterPage() {
  const access = await readAccess();

  return <>
    <SiteHeader current="/api-tester" access={access} />
    <main id="main" className="feed-layout">
      <header className="feed-rail space-y-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--green)]">Read-only API explorer</p>
        <h1 className="font-[var(--display)] text-4xl">API tester</h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--muted)]">
          Anonymous guest access is limited to the documented health check. Other access tiers are not enabled here.
        </p>
      </header>
      <div className="feed-stream"><ApiTesterClient /></div>
    </main>
  </>;
}
