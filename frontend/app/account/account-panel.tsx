"use client";
import { Skeleton } from "../ui-skeleton";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Braces, ChartPie, ClipboardList, FlaskConical, LayoutGrid, ListChecks, LockKeyhole } from "lucide-react";
import { GoogleSignIn } from "./google-sign-in";
import { individualLogin, reviewEntry, withDestination } from "@/lib/access";
import { notifyAccessChange } from "../session-refresh";
import styles from "./profile.module.css";

const shortcuts = [
  { href: "/dashboard", label: "Portfolio", icon: ChartPie },
  { href: "/approvals", label: "Transaction plans", icon: ClipboardList },
  { href: "/research", label: "AI research", icon: FlaskConical },
  { href: "/workspace", label: "Public review demo", icon: ListChecks },
  { href: "/api-tester", label: "API tester", icon: Braces },
  { href: "/", label: "Overview", icon: LayoutGrid },
];

type Workspace = { workspace_id: string; name: string; role: string };
type Account = { grant_expires?: number; email: string; display_name: string | null; workspaces: Workspace[] };
type View = { kind: "loading" | "unavailable" } | { kind: "guest"; google: boolean; testAdmin: boolean; demo: boolean; beta: boolean }
  | { kind: "member"; account: Account };

export function AccountPanel({ page, next, financeEnabled = false, qaDemo = false, clearSample = false }: { page: "login" | "account"; next: string; financeEnabled?: boolean; qaDemo?: boolean; clearSample?: boolean }) {
  const demoLogin = page === "login" && qaDemo;
  const [view, setView] = useState<View>(demoLogin
    ? { kind: "guest", google: false, testAdmin: true, demo: true, beta: false }
    : { kind: "loading" });
  const [settingUp, setSettingUp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const submitting = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        if (clearSample) {
          const cleared = await fetch("/api/qa-demo", {method:"DELETE", signal:controller.signal});
          if (controller.signal.aborted) return;
          if (cleared.status !== 204) throw new Error();
          notifyAccessChange();
        }
        // The server already checked the guest on the protected QA login page.
        const response = demoLogin ? null : await fetch(qaDemo ? "/api/qa-demo" : "/api/v1/auth/session",
          { cache: "no-store", signal: controller.signal });
        if (controller.signal.aborted) return;
        if (!response || response.status === 401) {
          if (page === "account") {
            window.location.replace(withDestination("/login", next));
            return;
          }
          const methods = await fetch("/api/v1/auth/methods", { cache: "no-store", signal: controller.signal });
          // Older API deployments offer only the Google flow.
          if (!methods.ok && methods.status !== 404) throw new Error();
          const options = methods.ok ? await methods.json() : { google: true };
          if (!controller.signal.aborted) setView({ kind: "guest", google: options.google === true,
            demo: demoLogin || options.demo === true, testAdmin: demoLogin || options.test_admin === true, beta: options.beta === true });
          return;
        }
        if (!response.ok) throw new Error();
        const account: Account = await response.json();
        if (controller.signal.aborted) return;
        if (page === "login") window.location.replace(account.display_name === null ? withDestination("/account", next) : next);
        else setView({ kind: "member", account });
      } catch {
        if (!controller.signal.aborted && !demoLogin) setView({ kind: "unavailable" });
      }
    }
    void load();
    return () => controller.abort();
  }, [page, next, qaDemo, demoLogin, clearSample]);

  const submit = useCallback(async (path: string, payload?: object) => {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const sample = qaDemo && (path === "sample" || path === "logout");
      const response = await fetch(sample ? "/api/qa-demo" : "/api/v1/auth/" + path, {
        method: sample && path === "logout" ? "DELETE" : "POST", cache: "no-store",
        headers: payload ? { "Content-Type": "application/json" } : {},
        body: payload ? JSON.stringify(payload) : undefined,
      });
      if (!response.ok) {
        if (response.status === 401 && page === "account") {
          window.location.replace(withDestination("/login", next));
          return;
        }
        const body = await response.json().catch(() => ({}));
        throw new Error(typeof body.detail === "string" ? body.detail : "We couldn’t save that change. Please try again.");
      }
      const account: Account | null = path === "logout" ? null : await response.json();
      notifyAccessChange();
      // Start a fresh document so the previous role's prefetched pages are discarded.
      window.location.replace(account === null ? "/login" :
        account.display_name === null ? withDestination("/account", next) : next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Connection interrupted. Please try again.");
      if (path === "google") setAttempt(n => n + 1);
    } finally { submitting.current = false; setBusy(false); }
  }, [page, next, qaDemo]);
  const signIn = useCallback((credential: string) => submit("google", { credential }), [submit]);

  function signInTestAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = event.currentTarget.elements;
    const username = (fields.namedItem("test-username") as HTMLInputElement).value;
    const password = (fields.namedItem("test-password") as HTMLInputElement).value;
    if (demoLogin) {
      // The public demo pair rehearses the form. Only a display preference leaves this tab.
      if (username !== "admin" || password !== "admin") {
        setError("Incorrect username or password.");
        return;
      }
      void submit("sample");
      return;
    }
    void submit("test-admin", { username, password });
  }

  function complete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void submit("onboarding", { display_name: String(data.get("display_name")).trim(),
      workspace_name: String(data.get("workspace_name")).trim() });
  }

  const account = view.kind === "member" ? view.account : null;
  const entitled = (account?.grant_expires ?? 0) > 0;
  const queue = account && reviewEntry({ role: "user", entitled,
    needsSetup: !account.display_name, workspaceIds: account.workspaces.map(w => w.workspace_id) });
  const links = [
    ...(financeEnabled ? [{ href: "/finance-research-plus", label: "Finance Research+", icon: FlaskConical }] : []),
    ...(queue?.href.startsWith("/workspaces/") ? [{ href: queue.href, label: "Pending reviews", icon: ListChecks }] : []),
    ...(qaDemo ? [{href:"/workspace?status=pending",label:"Pending reviews",icon:ListChecks},
      {href:"/charts",label:"Paper trading",icon:ChartPie}] : []),
    ...shortcuts,
  ];
  const signOut = <button type="button" className="quiet-link" disabled={busy} onClick={() => void submit("logout")}>Sign out</button>;
  return <>
    <div className={`feed-rail ${styles.rail}`}>
      {account?.display_name ? <nav aria-label="Quick links">
        {links.filter(link => qaDemo || entitled || !["/dashboard", "/approvals"].includes(link.href)).map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href}><Icon size={18} aria-hidden/>{label}</Link>
        ))}
      </nav> : <>
        <div className="eyebrow">Your account</div>
        <h1>{account ? "Your profile" : page === "login" ? "Sign in to Trade Analysis" : "Account"}</h1>
      </>}
    </div>
      <div className={`feed-stream ${styles.profile}`}>
    {view.kind === "loading" && <div className="feed-card" aria-busy="true">
      <p role="status">Checking your session…</p>
      <div className="mt-4 flex items-center gap-3">
        {page==="account" && <Skeleton variant="avatar" height={62} width={62}/>}
        <div className="grid flex-1 gap-3"><Skeleton width="52%" height={20}/><Skeleton width="72%"/></div>
      </div>
    </div>}
    {view.kind === "unavailable" && <div className="account-feedback">
      <p role="alert">The account service is unavailable. Please try again.</p>
      <button className="quiet-link" onClick={() => window.location.reload()}>Retry</button>
    </div>}
    {page === "login" && view.kind === "guest" && <>
      {(view.google || view.beta) && <section className={`account-card ${styles.signIn}`} aria-label="Sign-in options">
        {view.google && <section aria-label="Google sign-in">
          <h2>Continue with Google</h2>
          <GoogleSignIn key={attempt} onCredential={signIn} />
        </section>}
        {view.google && view.beta && <div className={styles.divider}>or</div>}
        {view.beta && <form className="account-form" aria-label="Closed beta" onSubmit={event => {
          event.preventDefault();
          void submit("beta", { code: new FormData(event.currentTarget).get("code") });
        }}>
          <h2>Closed beta (CBT)</h2>
          <label htmlFor="beta-code">Invite code</label>
          <input id="beta-code" name="code" type="password" autoComplete="off" disabled={busy} required />
          <button className="primary-action" disabled={busy}>Open test workspace <ArrowRight size={16} aria-hidden="true" /></button>
        </form>}
      </section>}
      {view.testAdmin && <form className="account-card account-form" method="post" onSubmit={signInTestAdmin} aria-labelledby="test-account-heading">
        <h2 id="test-account-heading">{qaDemo ? "QA test account" : view.demo ? "Shared demo workspace" : "Local test account"}</h2>
        {!qaDemo && view.demo && <p>Anyone using this login can see your changes. Use sample data only.</p>}
        <label htmlFor="test-username">Username</label>
        <input id="test-username" name={qaDemo ? undefined : "username"} autoComplete={qaDemo ? "off" : "username"} disabled={busy} required />
        <label htmlFor="test-password">Password</label>
        <input id="test-password" name={qaDemo ? undefined : "password"} type="password" autoComplete={qaDemo ? "off" : "current-password"} disabled={busy} required />
        {qaDemo && <p id="qa-sign-in-note">Sample data only. Your username and password stay in this browser. A session cookie opens public examples only. Choose individual sign-in to leave the sample workspace.</p>}
        <button className="primary-action" aria-describedby={qaDemo ? "qa-sign-in-note" : undefined} disabled={busy}>Sign in to test workspace <ArrowRight size={16} aria-hidden="true" /></button>
      </form>}
      {!view.google && !view.testAdmin && !view.beta && <p className="intro">Sign-in is not configured for this site yet.</p>}
      {busy && <p role="status">Signing you in…</p>}
    </>}
    {account && <>
      <header className={`feed-card ${styles.identity}`}>
        <span aria-hidden>{Array.from(account.display_name || account.email)[0]?.toUpperCase()}</span>
        <div>{account.display_name && <h2>Welcome, {account.display_name}</h2>}
          <p>Signed in as <strong>{account.email}</strong></p>
        </div>
        {signOut}
      </header>
      {qaDemo && <Link prefetch={false} className="account-demo-link" href={individualLogin(next)}>
        Sign in with an individual account <ArrowRight size={16} aria-hidden="true" />
      </Link>}
      {!entitled && !qaDemo && <p>Personal access is required for member pages. Signing in or creating a workspace does not grant access.</p>}
      {account.display_name === null && !settingUp && <section className="account-card">
        <h2>Your first workspace</h2>
        <p>Use a workspace to organize your portfolio and transaction plans.</p>
        <button type="button" className="primary-action" disabled={busy} onClick={() => setSettingUp(true)}>
          Set up workspace <ArrowRight size={16} aria-hidden />
        </button>
      </section>}
      {account.display_name === null && settingUp && <form className="account-card account-form" onSubmit={complete}>
        <label htmlFor="display-name">Your name</label>
        <input id="display-name" name="display_name" autoComplete="name" maxLength={80} required pattern=".*\S.*" disabled={busy} />
        <label htmlFor="workspace-name">Workspace name</label>
        <input id="workspace-name" name="workspace_name" placeholder="e.g. Magnolia Research" maxLength={80} required pattern=".*\S.*" disabled={busy} />
        <button className="primary-action" disabled={busy}>Create workspace <ArrowRight size={16} aria-hidden="true" /></button>
        <button type="button" className="quiet-link" disabled={busy} onClick={() => { setSettingUp(false); setError(""); }}>Cancel</button>
      </form>}
      {account.display_name !== null && <section id="workspaces" tabIndex={-1} className={styles.memberships}>
          <h1>Your workspace{account.workspaces.length > 1 ? "s" : ""}</h1>
          {account.workspaces.map(w => <div key={w.workspace_id} className={styles.membership}>
            <span><LockKeyhole size={20} aria-hidden="true" /></span>
            <div><strong>{w.name}</strong><small>{w.role}</small></div>
            {entitled && <Link prefetch={false}
              href={"/workspaces/" + encodeURIComponent(w.workspace_id) + "/reviews"}
              aria-label={"Review plans for " + w.name}>Review plans <ArrowRight size={16} aria-hidden/></Link>}
          </div>)}
          {qaDemo ? <div className={styles.membership}>
            <span><LockKeyhole size={20} aria-hidden="true" /></span>
            <div><strong>QA workspace</strong><small>Sample data · Browser session</small></div>
            <Link href="/workspace">Review plans <ArrowRight size={16} aria-hidden/></Link>
          </div> : account.workspaces.length === 0 && <p>You have no active workspace memberships.</p>}
      </section>}
      <p>Bookmarks, reactions and sample review markers stay in this browser after sign-out.</p>
      {busy && <p role="status">Updating your account…</p>}
    </>}
    {error && <p className="account-feedback" role="alert">{error}</p>}
    {(!account || account.display_name === null) && <Link href="/workspace" className="account-demo-link">Explore the public review demo <ArrowRight size={15} aria-hidden="true" /></Link>}
    </div>
  </>;
}
