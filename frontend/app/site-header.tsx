import Link from "next/link";
import type { SiteAccess } from "@/lib/server-access";
import { SessionRefresh } from "./session-refresh";
import { SiteNav } from "./site-nav";

export function SiteHeader({ current, access }: { current: string; access: SiteAccess | null }) {
  return <header className="masthead">
    {access && <SessionRefresh validFor={access.validFor} />}
    <div className="masthead-inner frame">
      <Link href="/" className="wordmark" aria-label="Trade Analysis home">
        <span aria-hidden="true" className="brand-mark"><i /><i /><i /></span>Trade Analysis
      </Link>
      <SiteNav current={current} access={access} />
    </div>
  </header>;
}
