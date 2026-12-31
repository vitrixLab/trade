import {chartPairs} from "./chart-data";

export type AccessRole = "public" | "user" | "demo";

export const siteLinks = [
  { path: "/", label: "Overview", access: "public" },
  { path: "/workspace", label: "Review demo", access: "public" },
  { path: "/research", label: "AI research", access: "public" },
  { path: "/finance-research-plus", label: "Finance Research+", access: "user" },
  { path: "/finance-research-plus/articles", label: "Financial Articles", access: "user" },
  { path: "/finance-research-plus/global-markets", label: "Global Markets", access: "user" },
  { path: "/approvals", label: "Transaction plans", access: "user" },
  { path: "/dashboard", label: "Portfolio", access: "user" },
  { path: "/account", label: "Account", access: "user" },
] as const;

export function canOpen(access: { role: AccessRole; entitled?: boolean; needsSetup?: boolean }, path: string) {
  const link = siteLinks.find(item => item.path === path);
  if (!link) return false;
  if (link.access === "public") return true;
  if (path === "/account") return access.role !== "public";
  // These pages render bundled examples. A demo never receives a user grant.
  if (access.role === "demo") return path === "/dashboard" || path === "/approvals" ||
    (path.startsWith("/finance-research-plus") && process.env.FINANCE_RESEARCH_PILOT === "1");
  if (access.role !== "user" || access.entitled !== true) return false;
  if (path.startsWith("/finance-research-plus")) {
    return process.env.FINANCE_RESEARCH_PILOT === "1";
  }
  return !access.needsSetup;
}

const queuePath = /^\/workspaces\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\/reviews(?:\?status=(?:pending|decided))?$/;

export function reviewEntry(access: { role: AccessRole; entitled?: boolean; needsSetup?: boolean; workspaceIds?: string[] }) {
  if (access.role === "demo") return { href: "/workspace?status=pending", label: "Pending reviews" };
  if (access.role !== "user") return null;
  if (!access.entitled) return null;
  if (access.needsSetup) return { href: "/account", label: "Finish setup" };
  const ids = access.workspaceIds ?? [];
  const href = "/workspaces/" + ids[0] + "/reviews?status=pending";
  if (ids.length === 1 && queuePath.test(href)) return { href, label: "Team reviews" };
  return { href: "/account#workspaces", label: ids.length ? "Choose workspace" : "Workspace access" };
}

export function returnPath(value: unknown) {
  if (value === "/charts" || value === "/evidence") return "/charts";
  for (const { symbol } of chartPairs) {
    if (value === "/charts?pair=" + symbol || value === "/evidence?pair=" + symbol) {
      return "/charts?pair=" + symbol;
    }
  }
  if (typeof value === "string" && (queuePath.test(value) ||
    ["/approvals/estimate", "/dashboard/sample/source", "/dashboard/sample", "/blog/write", "/research#journal-title"].includes(value))) return value;
  return siteLinks.find(link => link.path === value && link.access === "user")?.path ?? "/account";
}

export function withDestination(path: "/login" | "/account", next: string) {
  return next === "/account" ? path : path + "?next=" + encodeURIComponent(returnPath(next));
}

export function individualLogin(next: string) {
  const path = withDestination("/login", returnPath(next));
  return path + (path.includes("?") ? "&" : "?") + "member=1";
}
