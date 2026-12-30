import { RelatedRail } from "@/app/related-rail";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { backendOrigin } from "@/lib/backend-origin.mjs";
import { withDestination } from "@/lib/access";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../../../site-header";
import {
  DecisionForm,
  EvidenceList,
  type CitedEvidence,
} from "./decision-form";

export const metadata = { title: "Review queue — Trade Analysis" };

type PendingPlan = {
  plan_id: string;
  workspace_id: string;
  status: string;
  submitted_at: string;
  summary: string;
  submitted_by: string;
  evidence_edition_ids: string[];
  evidence_editions?: CitedEvidence[];
  decision?: {
    outcome: string;
    reason: string;
    reviewer_id: string;
    decided_at: string;
  } | null;
};
type QueuePage = {
  plans: PendingPlan[];
  total: number;
  next_cursor: string | null;
};

async function fetchQueue(
  workspaceId: string,
  session: string | undefined,
  status: string
) {
  const origin = backendOrigin().origin;

  // A status-filtered queue can change while cursor pagination is in flight.
  // A stable total alone is insufficient: one plan can leave the first page
  // while a newly submitted plan sorts ahead of the cursor, keeping the total
  // unchanged but leaving the assembled membership stale.
  async function readCompletePass(): Promise<
    | { kind: "complete"; plans: PendingPlan[]; total: number }
    | { kind: "retry" }
    | { kind: "unavailable" }
  > {
    const plans: PendingPlan[] = [];
    const seenPlanIds = new Set<string>();
    const seenCursors = new Set<string>();
    let cursor: string | null = null;
    let total: number | null = null;

    do {
      const query = new URLSearchParams({ status, limit: "100" });
      if (cursor) query.set("cursor", cursor);
      const response = await fetch(
        origin + "/api/v1/workspaces/" + encodeURIComponent(workspaceId) + "/plans?" + query.toString(),
        {
          headers: session ? { Cookie: "trade_web_session=" + session } : {},
          cache: "no-store",
          redirect: "error",
        }
      );
      if (response.status === 401 || response.status === 404 || !response.ok) {
        return { kind: "unavailable" };
      }
      const page = (await response.json()) as QueuePage;
      if (
        !Number.isFinite(page.total) ||
        !Array.isArray(page.plans) ||
        (page.next_cursor !== null && typeof page.next_cursor !== "string")
      ) {
        return { kind: "unavailable" };
      }

      if (total !== null && page.total !== total) return { kind: "retry" };
      total = page.total;
      for (const plan of page.plans) {
        if (!seenPlanIds.has(plan.plan_id)) {
          seenPlanIds.add(plan.plan_id);
          plans.push(plan);
        }
      }
      cursor = page.next_cursor ?? null;
      if (cursor) {
        if (seenCursors.has(cursor)) return { kind: "retry" };
        seenCursors.add(cursor);
      }
    } while (cursor);

    if (total === null || plans.length !== total) return { kind: "retry" };
    return { kind: "complete", plans, total };
  }

  // Require two consecutive full traversals to agree on both total and
  // membership. Retry boundedly when the queue changes between pages/passes.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const first = await readCompletePass();
    if (first.kind === "unavailable") return null;
    if (first.kind === "retry") continue;

    const second = await readCompletePass();
    if (second.kind === "unavailable") return null;
    if (second.kind === "retry") continue;

    const firstIds = first.plans.map(plan => plan.plan_id).sort();
    const secondIds = second.plans.map(plan => plan.plan_id).sort();
    const sameMembership =
      first.total === second.total &&
      firstIds.length === secondIds.length &&
      firstIds.every((id, index) => id === secondIds[index]);

    if (sameMembership) return second;
  }

  // Without a backend snapshot token, a continuously changing queue cannot
  // be proven complete. Ask the reviewer to refresh instead of showing a
  // potentially stale or incomplete list as authoritative.
  return { kind: "changed" as const };
}

export default async function ReviewsPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspace_id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { workspace_id } = await params;
  const { status = "pending" } = await searchParams;
  if (status !== "pending" && status !== "decided") notFound();
  const access = await readAccess();
  if (access.role === "demo") redirect("/workspace");
  if (access.unavailable) throw new Error("Could not verify your session.");
  if (access.role !== "user" || !access.entitled || access.needsSetup) {
    const next = "/workspaces/" + workspace_id + "/reviews?status=" + status;
    redirect(withDestination(access.role === "public" ? "/login" : "/account", next));
  }
  const session = (await cookies()).get("trade_web_session")?.value;
  const queue = await fetchQueue(workspace_id, session, status);

  if (!queue) {
    return notFound();
  }

  const queueTotal = queue.kind === "complete" ? queue.total : null;
  const isDecided = status === "decided";
  const emptyMessage = isDecided
    ? "No decided plans."
    : "No plans awaiting review.";
  const heading = isDecided ? "Decided plans" : "Review queue";

  return (
    <>
      <SiteHeader current={`/workspaces/${workspace_id}/reviews`} access={access} />
      <main id="main" className="feed-layout team-workspace">
      <header className="workspace-heading feed-rail">
        <div className="eyebrow"><span className="short-rule" /> Team workspace</div>
        <h1>{heading}</h1>
        <p className="intro">
          {queueTotal === null
            ? "The queue is changing. Refresh to load the latest results."
            : `${queueTotal} plan${queueTotal !== 1 ? "s" : ""} ${isDecided ? "decided" : "awaiting review"} in this workspace.`}
        </p>
        <nav className="page-shortcuts mt-4" aria-label="Review status">
          <Link href="?status=pending" aria-current={!isDecided ? "page" : undefined}>Pending plans</Link>
          <Link href="?status=decided" aria-current={isDecided ? "page" : undefined}>Decided plans</Link>
          <Link href="/account">Back to account</Link>
        </nav>
      </header>
      <section className="plan-queue feed-stream" aria-label={`${isDecided ? "Decided" : "Pending"} plans`}>
        {queue.kind === "changed" ? (
          <div role="status" className="queue-empty">
            The review queue changed while it was loading. Refresh this page to see the latest queue.
            {" "}<a href={"/workspaces/" + encodeURIComponent(workspace_id) + "/reviews?status=" + encodeURIComponent(status)}>Refresh queue</a>
          </div>
        ) : queue.plans.length === 0 ? (
          <p className="queue-empty">{emptyMessage}</p>
        ) : (
          <ul className="queue-list">
            {queue.plans.map(plan => {
              const decision = plan.decision;
              return (
                <li key={plan.plan_id} className="queue-row">
                  <div className="queue-row-body">
                    <h2 className="text-xl font-semibold">{plan.summary}</h2>
                    <p className="field-hint">
                      Submitted{" "}
                      <time dateTime={plan.submitted_at}>
                        {new Date(plan.submitted_at).toLocaleString()}
                      </time>{" "}
                      by {plan.submitted_by}
                    </p>
                    {decision ? (
                      <>
                        <div className="decision-recorded">
                          <p>
                            <strong>{decision.outcome}</strong>{" "}
                            {decision.reason}
                          </p>
                          <p className="field-hint">
                            Decided by {decision.reviewer_id}{" "}
                            <time dateTime={decision.decided_at}>
                              {new Date(decision.decided_at).toLocaleString()}
                            </time>
                          </p>
                        </div>
                        <EvidenceList evidence={plan.evidence_editions} />
                      </>
                    ) : (
                      <DecisionForm
                        workspaceId={workspace_id}
                        planId={plan.plan_id}
                        evidence={plan.evidence_editions ?? []}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <RelatedRail topic="portfolio"/>
    </main>
    </>
  );
}
