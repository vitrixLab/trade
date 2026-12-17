"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ApiError, workspacePlans } from "@/lib/api";

function openPlan(workspace: string, plan?: string) {
  const path = "/workspaces/" + encodeURIComponent(workspace) + "/reviews";
  window.location.assign(plan ? path + "?plan=" + encodeURIComponent(plan) : path);
}

function failure(err: unknown) {
  if (err instanceof ApiError) {
    if (err.status === 401) {
      window.location.replace("/login");
      return "Sign in to continue.";
    }
    if (err.status === 403 || err.status === 404) {
      return "This action is unavailable. Check your account or contact the workspace owner.";
    }
    if (err.status === 422) return "Review the required fields and try again.";
    if (err.status === 409) return "Conflict. Check the review queue before making changes.";
  }
  return "The result is uncertain. Check the workspace before retrying.";
}

export function AcceptInvite() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function accept(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const code = String(data.get("code")).trim();
    const match = /^([A-Za-z0-9_-]{1,64})\.([a-f0-9]{32})$/.exec(code);
    if (!match) return setError("Enter the complete invitation code.");
    setBusy(true);
    try {
      await workspacePlans.accept(match[1], match[2]);
      openPlan(match[1]);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 404
        ? "Invitation unavailable. Check your account or ask the owner for a fresh invitation."
        : failure(err));
      setBusy(false);
    }
  }

  return (
    <details className="account-action">
      <summary>Accept invitation</summary>
      <form className="account-form" onSubmit={accept}>
        <p>Sign in with the invited account before entering your private code.</p>
        <label htmlFor="invite-code">Invitation code</label>
        <input id="invite-code" name="code" type="password" autoComplete="off" required />
        <button disabled={busy} className="primary-action">Join workspace</button>
        {error && <p role="alert">{error}</p>}
      </form>
    </details>
  );
}

function InviteReviewer({ workspace }: { workspace: string }) {
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");
    setBusy(true);
    try {
      const invite = await workspacePlans.invite(workspace, {
        invited_email: String(data.get("email")).trim().toLowerCase(), role: "reviewer",
      });
      setResult(workspace + "." + invite.token);
    } catch (err) {
      setError(failure(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="account-action" onToggle={e => { if (!e.currentTarget.open) setResult(""); }}>
      <summary>Invite a reviewer</summary>
      {result ? (
        <div role="status">
          <p>Send this single-use code privately to the invited reviewer. It expires in seven days.
            Ask them to sign in and choose Accept invitation on their account.</p>
          <label>Private invitation code<input readOnly value={result} onFocus={e => e.target.select()} /></label>
          <button className="quiet-link" onClick={() => setResult("")}>Hide code</button>
        </div>
      ) : (
        <form className="account-form" onSubmit={invite}>
          <label htmlFor={`email-${workspace}`}>Reviewer email</label>
          <input id={`email-${workspace}`} name="email" type="email" required />
          <button className="primary-action" disabled={busy}>Create invitation</button>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
    </details>
  );
}

type Submission = {
  key: string;
  evidenceKey: string;
  edition?: string;
  summary: string;
  source: string;
  observedAt: string;
  observedLocal: string;
  note: string;
};

function SubmitPlan({ workspace, accountEmail }: { workspace: string; accountEmail: string }) {
  const [pending, setPending] = useState<Submission>();
  const [restored, setRestored] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const storageKey = `workspace-plan-submission:${encodeURIComponent(accountEmail.toLowerCase())}:${workspace}`;

  useEffect(() => {
    sessionStorage.removeItem(`workspace-plan-submission:${workspace}`);
    const restore = window.setTimeout(() => {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) {
        try {
          const submission = JSON.parse(saved) as Submission;
          if (submission.key && submission.evidenceKey && submission.summary &&
              submission.source && submission.observedAt && submission.observedLocal && submission.note) {
            setPending(submission);
          } else {
            sessionStorage.removeItem(storageKey);
          }
        } catch {
          sessionStorage.removeItem(storageKey);
        }
      }
      setRestored(true);
    }, 0);
    return () => window.clearTimeout(restore);
  }, [storageKey, workspace]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !restored) return;
    const data = new FormData(event.currentTarget);
    setError("");
    setBusy(true);
    let attempt = pending;
    try {
      if (!attempt) {
        const summary = String(data.get("summary")).trim();
        const source = String(data.get("source")).trim();
        const note = String(data.get("note")).trim();
        const observed = String(data.get("observed"));
        if (!summary || !source || !note) {
          setError("Enter the plan summary, source and observation.");
          return;
        }
        const observedAt = new Date(observed);
        if (Number.isNaN(observedAt.getTime())) {
          setError("Enter a valid observation date and time.");
          return;
        }
        attempt = {
          key: crypto.randomUUID(),
          evidenceKey: crypto.randomUUID(),
          summary, source, observedAt: observedAt.toISOString(), observedLocal: observed, note,
        };
        sessionStorage.setItem(storageKey, JSON.stringify(attempt));
        setPending(attempt);
      }
      if (!attempt.edition) {
        const evidence = await workspacePlans.evidence.create(workspace, {
          source: attempt.source,
          observed_at: attempt.observedAt,
          measures: [["Observation", attempt.note]],
        }, { "Idempotency-Key": attempt.evidenceKey });
        attempt = { ...attempt, edition: evidence.edition_id };
        sessionStorage.setItem(storageKey, JSON.stringify(attempt));
        setPending(attempt);
      }
      const edition = attempt.edition;
      if (!edition) throw new Error("Evidence creation did not return an edition.");
      const plan = await workspacePlans.create(workspace, {
        summary: attempt.summary, evidence_edition_ids: [edition],
      }, { "Idempotency-Key": attempt.key });
      sessionStorage.removeItem(storageKey);
      openPlan(workspace, plan.plan_id);
    } catch (err) {
      setError(attempt && (!(err instanceof ApiError) || err.status >= 500)
        ? "Submission unconfirmed. Retry this submission with the same evidence and request key."
        : failure(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="account-action">
      <summary>Submit a plan</summary>
      <form className="account-form" key={pending?.key ?? "new"} onSubmit={submit}>
        <fieldset className="account-form" disabled={busy || !!pending || !restored}>
          <legend>Dated evidence for independent review</legend>
          <label htmlFor={`summary-${workspace}`}>Plan summary</label>
          <input id={`summary-${workspace}`} name="summary" defaultValue={pending?.summary ?? ""} required />
          <label htmlFor={`source-${workspace}`}>Evidence source</label>
          <input id={`source-${workspace}`} name="source" defaultValue={pending?.source ?? ""} required />
          <label htmlFor={`observed-${workspace}`}>Observed at (your local time)</label>
          <input id={`observed-${workspace}`} type="datetime-local" name="observed"
            defaultValue={pending?.observedLocal ?? ""} required />
          <label htmlFor={`note-${workspace}`}>Observation</label>
          <input id={`note-${workspace}`} name="note" defaultValue={pending?.note ?? ""} required />
        </fieldset>
        <button className="primary-action" disabled={busy || !restored}>
          {pending ? "Retry submission" : "Save evidence and submit"}
        </button>
        {error && <p role="alert">{error}</p>}
      </form>
    </details>
  );
}

export function AuthorActions({ workspace, role, accountEmail }: {
  workspace: string;
  role: string;
  accountEmail: string;
}) {
  return (
    <>
      {role === "owner" && <InviteReviewer workspace={workspace} />}
      {(role === "owner" || role === "analyst") && (
        <SubmitPlan workspace={workspace} accountEmail={accountEmail} />
      )}
    </>
  );
}
