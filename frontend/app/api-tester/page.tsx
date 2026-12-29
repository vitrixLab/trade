import type { Metadata } from "next";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../site-header";
import { ApiTesterClient } from "./api-tester-client";
import { ArrowLeft, ShieldCheck, KeyRound } from "lucide-react";
import Link from "next/link";
import feed from "../research-feed.module.css";
import s from "./tester.module.css";

export const metadata: Metadata = {
  title: "API tester — Trade Analysis",
  description: "Send a market data request or test an external HTTPS endpoint and inspect the response in your browser.",
};

export default async function ApiTesterPage() {
  const access = await readAccess();

  return <>
    <SiteHeader current="/api-tester" access={access} />
    <main id="main" className={`feed-layout ${feed.layout}`}>
      <nav className={`feed-rail ${feed.nav}`} aria-label="Tester navigation">
        <Link href="/workspace"><ArrowLeft/>Plan reviews</Link>
        <Link href="/api-tester" aria-current="page"><KeyRound/>API tester</Link>
      </nav>
      <div className={`feed-stream ${s.stream}`}>
        <h1>API tester</h1>
        <ApiTesterClient />
      </div>
      <aside className={`${feed.side} ${s.guide}`}>
        <section>
          <h2><ShieldCheck/>Key safety</h2>
          <p>Use a temporary, limited key. Keep secrets out of URLs.</p>
          <p>Key tests show status only. Browser developer tools can still see request headers.</p>
        </section>
        <section>
          <h2>Response guide</h2>
          <dl>{[["200","Success"],["401","Unauthorized"],["403","Forbidden"],["429","Rate limited"]].map(([code,label]) =>
            <div key={code}><dt>{code}</dt><dd>{label}</dd></div>)}</dl>
        </section>
      </aside>
    </main>
  </>;
}
