import { CollectionPlaceholders } from "./market/collection/placeholders";
import { SiteHeader } from "./site-header";
import { Skeleton } from "./ui-skeleton";

type PageKind =
  | "home" | "detail" | "account" | "api" | "dashboard" | "sample"
  | "charts" | "evidence" | "login" | "collection" | "source"
  | "notice" | "workspace" | "reviews";

function Lines({ count = 3, widths = ["100%", "88%", "72%"] }: { count?: number; widths?: string[] }) {
  return <div className="skeleton-row">{Array.from({ length: count }, (_, i) =>
    <Skeleton key={i} width={widths[i % widths.length]} />)}</div>;
}

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`skeleton-card ${className}`}>{children}</section>;
}

function PageTitle({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return <header className="mb-6 space-y-2">
    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
    <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
    {description && <p className="intro max-w-2xl">{description}</p>}
  </header>;
}

function MetricGrid({ labels = ["Reported value", "Latest update", "Data status"] }: { labels?: string[] }) {
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">{labels.map(label =>
    <Panel key={label}><h3 className="text-sm font-semibold">{label}</h3><Skeleton variant="value" width="70%" height={38} /><Lines count={1} widths={["76%"]} /></Panel>)}</div>;
}

function PageBody({ kind, noticeTitle }: { kind: PageKind; noticeTitle?: string }) {
  if (kind === "home") return <main className="frame py-8" id="main" aria-busy="true" aria-label="Loading overview">
    <PageTitle eyebrow="Trade Analysis" title="Research overview" description="Your research workspace and latest market observations." />
    <section className="grid gap-8 py-4 lg:grid-cols-2 lg:items-start">
      <div><h2 className="mb-3 text-xl font-semibold">Research workspace</h2><Lines count={2} widths={["86%", "72%"]} /><div className="mt-6 flex flex-wrap gap-3"><Skeleton variant="block" width={172} height={46} /><Skeleton variant="block" width={112} height={46} /></div></div>
      <Panel><h2 className="mb-3 text-lg font-semibold">Workspace summary</h2><MetricGrid labels={["Research items", "Pending reviews"]} /></Panel>
    </section>
    <Panel className="mb-6"><h2 className="mb-3 text-xl font-semibold">Market snapshot</h2><MetricGrid /></Panel>
    <Panel><h2 className="mb-3 text-xl font-semibold">Latest research</h2><Lines count={5} widths={["100%", "91%", "84%", "96%", "72%"]} /></Panel>
  </main>;

  if (kind === "detail") return <main className="feed-layout detail-page" id="main" aria-busy="true">
    <div className="feed-rail"><PageTitle eyebrow="Research" title="Research detail" description="Loading the selected research item." /><Skeleton variant="block" width="90%" height={66} /></div>
    <article className="feed-stream"><Panel><h2 className="text-xl font-semibold">Research summary</h2><Lines count={5} /><Skeleton variant="block" width={164} height={46} /></Panel><Panel><h2 className="text-lg font-semibold">Evidence and notes</h2><Lines count={4} /></Panel></article>
  </main>;

  if (kind === "account" || kind === "login") return <main className="feed-layout account-page" id="main" aria-busy="true">
    <div className="feed-rail"><PageTitle eyebrow="Account" title={kind === "login" ? "Sign in" : "Your account"} description={kind === "login" ? "Sign in to access your workspace." : "Manage your workspace access and account details."} /></div>
    <div className="feed-stream"><Panel><h2 className="mb-4 text-lg font-semibold">{kind === "login" ? "Sign-in details" : "Account details"}</h2><div className="space-y-2"><label className="block text-sm font-semibold">Email address</label><Skeleton variant="block" width="100%" height={48} /><label className="block pt-2 text-sm font-semibold">Password</label><Skeleton variant="block" width="100%" height={48} /><Skeleton variant="block" width="58%" height={46} /></div></Panel><Panel><h2 className="text-lg font-semibold">Access and security</h2><Lines count={3} /></Panel></div>
  </main>;

  if (kind === "api") return <main className="feed-layout" id="main" aria-busy="true">
    <header className="feed-rail"><PageTitle eyebrow="Developer tools" title="API tester" description="Inspect an API request and its response." /></header>
    <div className="feed-stream"><Panel><h2 className="mb-3 text-lg font-semibold">Request configuration</h2><label className="text-sm font-semibold">Endpoint</label><Skeleton variant="block" height={44} /><label className="text-sm font-semibold">Request body</label><Skeleton variant="block" height={120} /><Skeleton variant="block" width={132} height={44} /></Panel><Panel><h2 className="text-lg font-semibold">Response</h2><Skeleton variant="block" height={140} /></Panel></div>
  </main>;

  if (kind === "dashboard") return <main className="feed-layout" id="main" aria-busy="true">
    <div className="feed-rail"><PageTitle eyebrow="Portfolio" title="Portfolio overview" description="Review the latest portfolio snapshot and its evidence." /><h2 className="text-lg font-semibold">Snapshot details</h2><Lines count={3} /><div className="flex gap-2"><Skeleton width={130} height={28} /><Skeleton width={130} height={28} /></div></div>
    <div className="feed-stream"><MetricGrid labels={["Reported holding", "Market value", "Review status"]} /><div className="mt-6 grid gap-4 lg:grid-cols-2"><Panel><h2 className="text-lg font-semibold">Portfolio breakdown</h2><Skeleton variant="block" height={180} /><Lines count={2} /></Panel><Panel><h2 className="text-lg font-semibold">Performance</h2><Skeleton variant="block" height={180} /><Lines count={2} /></Panel></div><Panel className="mt-4"><h2 className="text-lg font-semibold">Evidence and provenance</h2><Lines count={3} /></Panel></div>
  </main>;

  if (kind === "sample") return <main className="feed-layout" id="main" aria-busy="true">
    <div className="feed-rail"><PageTitle eyebrow="Portfolio" title="Portfolio snapshot" description="Review the source and limitations of this illustrative snapshot." /><h2 className="text-lg font-semibold">Snapshot details</h2><Lines count={2} /></div>
    <div className="feed-stream"><MetricGrid labels={["Reported holding", "Market value"]} /><Panel className="mt-4"><h2 className="text-lg font-semibold">What needs checking</h2><Lines count={5} /></Panel><Panel><h2 className="text-lg font-semibold">Source and gaps</h2><Lines count={3} /></Panel></div>
  </main>;

  if (kind === "charts" || kind === "evidence") return <main className="feed-layout" id="main" aria-busy="true">
    <div className="feed-rail"><PageTitle eyebrow="Market evidence" title={kind === "charts" ? "Pair charts" : "Market evidence"} description="Inspect price history and the source data behind the selected market." /><label className="block text-sm font-semibold">Market pair</label><Skeleton variant="block" width="100%" height={44} /><Panel><h2 className="text-lg font-semibold">Chart controls</h2><Skeleton variant="block" height={44} /><Skeleton variant="block" height={44} /></Panel><Panel><h2 className="text-lg font-semibold">Data details</h2><Lines count={4} /></Panel></div>
    <div className="feed-stream"><h2 className="text-xl font-semibold">Price history</h2><Panel className="mt-4"><Skeleton variant="block" height={280} width="100%" /><div className="flex gap-2"><Skeleton width={74} /><Skeleton width={74} /><Skeleton width={74} /></div></Panel><Panel><h2 className="text-lg font-semibold">Observation details</h2><Lines count={4} /></Panel></div>
  </main>;

  if (kind === "collection") return <main className="min-h-screen bg-[#f1f3f5] px-3 py-5 sm:px-6 sm:py-9" id="main" aria-busy="true">
    <div className="feed-layout">
      <div className="feed-rail">
        <PageTitle eyebrow="Research" title="Market data collection" description="Bookmarks follow instruments on this browser." />
        <div className="page-shortcuts"><span>Feed</span><span>Saved</span><span>Raw JSON</span></div>
      </div>
      <div className="min-w-0 space-y-4">
        <h2 className="text-xl font-semibold">Latest observations</h2>
        <CollectionPlaceholders />
      </div>
    </div>
  </main>;

  if (kind === "source") return <main className="feed-layout" id="main" aria-busy="true">
    <div className="feed-rail"><PageTitle eyebrow="Market data" title="Source details" description="Provider, retrieval status, and observation provenance." /><Skeleton variant="block" width={132} height={44} /></div>
    <div className="feed-stream"><Panel><h2 className="text-lg font-semibold">Latest observation</h2><Skeleton variant="value" width="58%" height={42} /><Lines count={3} /></Panel><Panel><h2 className="text-lg font-semibold">Provider and retrieval history</h2><Lines count={4} /></Panel></div>
  </main>;

  if (kind === "notice") return <main className="feed-layout" id="main" aria-busy="true">
    <div className="feed-rail"><PageTitle eyebrow="Trade Analysis" title={noticeTitle ?? "Information"} description="Review the information and policies for this workspace." /></div>
    <article className="feed-stream space-y-8">{["Overview", "How this works", "Your choices", "Further information"].map(title=><section key={title}><h2 className="mb-3 text-xl font-semibold">{title}</h2><Lines count={4} widths={["100%","94%","88%","72%"]} /></section>)}</article>
  </main>;

  if (kind === "workspace" || kind === "reviews") return <main className="feed-layout team-workspace" id="main" aria-busy="true">
    <header className="workspace-heading feed-rail"><PageTitle eyebrow="Team workspace" title={kind === "workspace" ? "Plan reviews" : "Review queue"} description={kind === "workspace" ? "Review submitted plans and filter the workspace queue." : "Review submitted plans, evidence, and recorded decisions."} /><nav aria-label="Queue filters" className="flex flex-wrap gap-3 text-sm font-semibold"><span>All plans</span><span>Pending</span><span>Decided</span></nav></header>
    <section className="plan-queue feed-stream space-y-4"><h2 className="text-lg font-semibold">Plans awaiting review</h2>{Array.from({length:3},(_,i)=><Panel key={i}><h3 className="font-semibold">Plan summary</h3><p className="text-sm text-[var(--muted)]">Submission details and reviewer status</p><Skeleton variant="block" width="100%" height={78} /><h4 className="text-sm font-semibold">Evidence</h4><Lines count={2} /><div className="flex gap-3"><Skeleton width={126} height={42} /><Skeleton width={126} height={42} /></div></Panel>)}</section>
  </main>;

  return <main className="frame" id="main" aria-busy="true"><PageTitle title="Loading workspace" /><Panel><h2 className="text-lg font-semibold">Workspace content</h2><Lines count={5} /></Panel></main>;
}

export function PageSkeleton({ kind, current = "", noticeTitle }: { kind: PageKind; current?: string; noticeTitle?: string }) {
  return <><SiteHeader current={current} access={null} /><PageBody kind={kind} noticeTitle={noticeTitle} /><p className="field-hint mx-auto my-5 w-[min(1120px,89%)]" role="status">Loading data…</p></>;
}
