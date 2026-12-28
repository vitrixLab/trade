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

export function canOpen(access: { role: AccessRole; needsSetup?: boolean }, path: string) {
  const link = siteLinks.find(item => item.path === path);
  if (!link) return false;
  if (path.startsWith("/finance-research-plus")) {
    return process.env.FINANCE_RESEARCH_PILOT === "1" && (access.role === "user" || access.role === "demo");
  }
  if (link.access === "public") return true;
  // Only these routes have an isolated sample view. New user pages stay closed.
  if (access.role === "demo") return ["/account", "/dashboard", "/approvals"].includes(path);
  return access.role === "user" && (!access.needsSetup || link.path === "/account");
}

const queuePath = /^\/workspaces\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\/reviews(?:\?status=(?:pending|decided))?$/;

export function reviewEntry(access: { role: AccessRole; needsSetup?: boolean; workspaceIds?: string[] }) {
  if (access.role === "demo") return { href: "/workspace", label: "Sample reviews" };
  if (access.role !== "user") return null;
  if (access.needsSetup) return { href: "/account", label: "Finish setup" };
  const ids = access.workspaceIds ?? [];
  const href = "/workspaces/" + ids[0] + "/reviews?status=pending";
  if (ids.length === 1 && queuePath.test(href)) return { href, label: "Team reviews" };
  return { href: "/account#workspaces", label: ids.length ? "Choose workspace" : "Workspace access" };
}

export function returnPath(value: unknown) {
  if (chartPairs.some(pair=>value==="/evidence?pair="+pair.symbol) && typeof value==="string") return value;
  if (typeof value === "string" && (queuePath.test(value) ||
    ["/approvals/estimate", "/dashboard/sample/source", "/dashboard/sample", "/blog/write", "/research#journal-title"].includes(value))) return value;
  return siteLinks.find(link => link.path === value && link.access === "user")?.path ?? "/account";
}

export function withDestination(path: "/login" | "/account", next: string) {
  return next === "/account" ? path : path + "?next=" + encodeURIComponent(returnPath(next));
}
