import Link from "next/link";
import { canOpen, siteLinks } from "@/lib/access";
import type { SiteAccess } from "@/lib/server-access";
import { SessionRefresh } from "./session-refresh";
import { MediaMenu, ResearchMenu, WorkspaceNav } from "./media-menu";
import { posts } from "@/lib/posts";

export function SiteHeader({ current, access }: { current: string; access: SiteAccess | null }) {
  // While a session is pending, show only navigation shared by all visitors.
  const links = siteLinks.filter(link => !link.path.startsWith("/finance-research-plus/") &&
    (link.path !== "/workspace" || access?.role === "public") &&
    canOpen(access ?? {role:"public"}, link.path));
  return <header className="masthead">
    {access && <SessionRefresh validFor={access.validFor} />}
    <div className="masthead-inner frame">
      <Link href="/" className="wordmark" aria-label="Trade Analysis home">
        <span aria-hidden="true" className="brand-mark"><i /><i /><i /></span>Trade Analysis
      </Link>
      <WorkspaceNav>
        {links.map(link => link.path === '/research' && access ? <ResearchMenu key={link.path} current={current}/> : <Link key={link.path} href={link.path} aria-current={current === link.path ? "page" : current.startsWith(link.path + "/") ? "location" : undefined}>
          {link.label}
        </Link>)}
        {access && <MediaMenu current={current} articles={posts.slice(0,2).map(({slug,title,topic}) => ({
          slug, title, topic
        }))}/>}
        {access?.role === "public" && <Link href="/login" aria-current={current === "/login" ? "page" : undefined}>Sign in</Link>}
      </WorkspaceNav>
    </div>
  </header>;
}
