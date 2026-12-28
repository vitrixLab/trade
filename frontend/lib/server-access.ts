import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { type AccessRole, canOpen, siteLinks, withDestination } from "./access";
import { backendOrigin } from "./backend-origin.mjs";
import { demoCookie, demoPreview } from "./qa-demo.mjs";

export type SiteAccess = { role: AccessRole; workspaceIds?: string[]; validFor?: number; needsSetup?: boolean; unavailable?: boolean; paperPilot?: boolean };

export const readAccess = cache(async (): Promise<SiteAccess> => {
  const jar = await cookies();
  const session = jar.get("trade_web_session")?.value;
  if (!session && jar.has(demoCookie)) {
    const preview = demoPreview((await headers()).get("host"));
    if (preview && jar.get(demoCookie)?.value === preview.marker) {
      return { role: "demo", validFor: Math.max(1000, preview.until - Date.now() + 1000) };
    }
  }
  if (!session || !/^[A-Za-z0-9_-]{43}$/.test(session)) return { role: "public" };
  try {
    const response = await fetch(backendOrigin().origin + "/api/v1/auth/session", {
      headers: { Cookie: "trade_web_session=" + session },
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(6000),
    });
    if (response.status === 401) return { role: "public" };
    if (response.ok) {
      const account = await response.json();
      if (account.access_role === "user" && Number.isFinite(account.expires_at)) {
        return { role: "user", validFor: Math.max(1000, account.expires_at * 1000 - Date.now() + 1000),
          workspaceIds: account.workspaces?.map((w: { workspace_id: string }) => w.workspace_id),
          needsSetup: account.display_name === null,
          paperPilot: Boolean(process.env.PAPER_PILOT_EMAIL && process.env.PAPER_RESEARCH_TOKEN &&
            process.env.AI_BACKEND_ORIGIN && account.email === process.env.PAPER_PILOT_EMAIL &&
            account.display_name && account.expires_at * 1000 > Date.now()) };
      }
    }
  } catch { /* Public pages remain available during API downtime. */ }
  return { role: "public", unavailable: true };
});

export async function requirePage(path: string, next = path) {
  if (!siteLinks.some(link => link.path === path)) notFound();
  const access = await readAccess();
  if (!canOpen(access, path)) {
    if (access.unavailable) throw new Error("Could not verify your session.");
    redirect(withDestination(access.role === "user" ? "/account" : "/login", next));
  }
  return access;
}
