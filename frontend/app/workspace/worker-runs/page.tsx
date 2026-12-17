import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDownToLine } from "lucide-react";
import { readAccess } from "@/lib/server-access";
import { readWorkerRunFixture, workerReplayEnabled, workerRunEvidenceAssets } from "@/lib/worker-run-fixture";
import { RunCard } from "./run-card";
import { SiteHeader } from "../../site-header";
import styles from "./worker-runs.module.css";

export const metadata: Metadata = { title: "AI worker runs — Trade Analysis" };

const route = "/workspace/worker-runs";

export default async function WorkerRuns({
  searchParams,
}: {
  searchParams: Promise<{ evidence?: string | string[] }>;
}) {
  const [fixture, access, { evidence }] = await Promise.all([readWorkerRunFixture(), readAccess(), searchParams]);
  if (!fixture) notFound();

  const selected = fixture.runs.find(run => run.id === evidence);
  if (evidence !== undefined && !selected) notFound();

  return (
    <>
      <SiteHeader current="/workspace" access={access} />
      <main id="main" className="frame team-workspace">
        <header className="workspace-heading">
          <Link href="/workspace" className={styles.link}>Back to plan reviews</Link>
          <h1>AI worker runs</h1>
          <p className="intro">Synthetic archive replay for pair research. Each candidate requires human review.</p>
        </header>
        <div className={styles.runs}>
          {fixture.runs.map(run => <RunCard key={run.id} preview={run} enabled={workerReplayEnabled()} />)}
        </div>
        {selected && (
          <section id="run-evidence" className={styles.evidence} aria-labelledby="evidence-title">
            <h2 id="evidence-title">{selected.status === "failed" ? "Failed run evidence" : "Completed run evidence"}</h2>
            <dl className={styles.metadata}>
              <div><dt>Fixture</dt><dd>{selected.id}</dd></div>
              <div><dt>Decision time</dt><dd><time dateTime={selected.decisionAt}>{selected.decisionAt}</time></dd></div>
              <div><dt>Feature close</dt><dd><time dateTime={fixture.featureClose}>{fixture.featureClose}</time></dd></div>
              <div><dt>Replay baseline</dt><dd><code>{fixture.commit}</code></dd></div>
            </dl>
            <ul className={styles.downloads}>
              {workerRunEvidenceAssets.map(asset => (
                <li key={asset.id}>
                  <a className={styles.link} href={route + "/evidence/" + encodeURIComponent(selected.id) + "/" + asset.id} download>
                    <ArrowDownToLine size={15} aria-hidden="true" /> {asset.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
