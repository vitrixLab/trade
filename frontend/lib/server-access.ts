import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { type AccessRole, canOpen, siteLinks, withDestination } from "./access";
import { backendOrigin } from "./backend-origin.mjs";
import { demoCookie, demoPreview } from "./qa-demo.mjs";

export type SiteAccess = { role: AccessRole; entitled?: boolean; workspaceIds?: string[]; validFor?: number; needsSetup?: boolean; unavailable?: boolean; paperPilot?: boolean; pilotOwner?: string };

// Keep credentials out of SiteAccess, which can flow into rendered components.
function pilotToken(owner: unknown): string | undefined {
  if (typeof owner !== "string" ||
      !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(owner)) return;
  try {
    const tokens = JSON.parse(process.env.PAPER_PILOT_TOKENS ?? "{}");
    const token = tokens[owner];
    if (typeof token === "string" && token.trim() &&
        Object.values(tokens).filter(value => value === token).length === 1) return token;
  } catch { /* Missing or malformed configuration disables private research only. */ }
}

export function paperHeaders(access: SiteAccess) {
  const owner = access.pilotOwner;
  const token = owner && access.paperPilot && pilotToken(owner);
  if (!owner || !token) throw Error("No individual research credential");
  return { Authorization: "Bearer " + token, "X-Paper-Owner": owner };
}

export const readAccess = cache(async (): Promise<SiteAccess> => {
  const jar = await cookies();
  const session = jar.get("trade_web_session")?.value;
  if (!session && jar.has(demoCookie)) {
    const preview = demoPreview((await headers()).get("host"));
    if (preview && jar.get(demoCookie)?.value === preview.marker) {
      return { role: "demo" };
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
        const entitled = Number.isFinite(account.grant_expires) && account.grant_expires * 1000 > Date.now()
          && account.expires_at * 1000 > Date.now();
        const pilotOwner = entitled && account.display_name && process.env.AI_BACKEND_ORIGIN &&
          pilotToken(account.user_id) ? account.user_id : undefined;
        const until = entitled ? Math.min(account.grant_expires, account.expires_at) : account.expires_at;
        return { role: "user", entitled, validFor: Math.max(1000, until * 1000 - Date.now() + 1000),
          workspaceIds: entitled ? account.workspaces?.map((w: { workspace_id: string }) => w.workspace_id) : [],
          needsSetup: account.display_name === null,
          paperPilot: Boolean(pilotOwner), pilotOwner };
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
    redirect(withDestination(access.role === "public" ? "/login" : "/account", next));
  }
  return access;
}
