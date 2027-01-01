import Link from "next/link";
import { canOpen, siteLinks } from "@/lib/access";
import type { SiteAccess } from "@/lib/server-access";
import { posts } from "@/lib/posts";
import { MediaMenu } from "./media-menu";
import { ResearchMenu } from "./research-menu";
import { WorkspaceNav } from "./nav-dropdown";
import styles from "./site-nav.module.css";

type NavAccess = Pick<SiteAccess, "role" | "entitled" | "needsSetup">;
type Props = { current: string; access: NavAccess | null };

const articles = posts.slice(0, 2).map(({slug, title, topic}) => ({slug, title, topic}));

// Resolve visibility on the server. Pending sessions get only shared links.
export function SiteNav({ current, access }: Props) {
  const links = siteLinks.filter(({path}) =>
    !path.startsWith("/finance-research-plus/") &&
    (path !== "/workspace" || access?.role === "public") &&
    canOpen(access ?? {role:"public"}, path)
  );

  return <WorkspaceNav className={styles.nav}>
    {links.map(({path, label}) => {
      if (path === "/research" && access) return <ResearchMenu key={path} current={current}/>;
      const active = current === path ? "page" : current.startsWith(path + "/") ? "location" : undefined;
      return <Link key={path} href={path} aria-current={active}>{label}</Link>;
    })}
    {access && <MediaMenu current={current} articles={articles}/>}
    {access?.role === "public" &&
      <Link href="/login" aria-current={current === "/login" ? "page" : undefined}>Sign in</Link>}
  </WorkspaceNav>;
}
