import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDownToLine, ArrowRight, CheckCircle2, CircleAlert } from "lucide-react";
import { readAccess } from "@/lib/server-access";
import { readWorkerRunFixture, workerRunEvidenceAssets } from "@/lib/worker-run-fixture";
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
          <p className="intro">Synthetic research and pair preparation with archive verification.</p>
        </header>
        <div className={styles.runs}>
          {fixture.runs.map(run => {
            const failed = run.status === "failed";
            const title = failed ? "Replay rejected" : "Pair preparation";
            return (
              <article key={run.id} className={styles.card} aria-label={title}>
                <div className={styles.status} data-status={run.status}>
                  {failed ? <CircleAlert size={16} aria-hidden="true" /> : <CheckCircle2 size={16} aria-hidden="true" />}
                  {failed ? "Failed" : "Completed"}
                </div>
                <h2>{title}</h2>
                <dl className={styles.measures}>
                  <div><dt>Elapsed</dt><dd>{run.elapsedMs} ms</dd></div>
                  <div><dt>Pair candidates</dt><dd>{run.candidatePairs.length}</dd></div>
                </dl>
                {run.research && (
                  <div className={styles.research}>
                    <h3>{run.research.question}</h3>
                    <p>{run.research.method}</p>
                  </div>
                )}
                {run.candidatePairs.length > 0 && (
                  <ul className={styles.candidates}>
                    {run.candidatePairs.map(pair => (
                      <li key={pair.legs.join("/")}>
                        <strong>{pair.legs.join(" / ")}</strong>
                        <span>{pair.alignedObservations} aligned observations</span>
                      </li>
                    ))}
                  </ul>
                )}
                {run.humanReviewRequired && <p className={styles.review}>Human review required</p>}
                {run.error && (
                  <div className={styles.failure}>
                    <p>{run.error.message}</p>
                    <code>{run.error.code}</code>
                  </div>
                )}
                <Link
                  href={{ pathname: route, query: { evidence: run.id }, hash: "run-evidence" }}
                  className={styles.link}
                  aria-label={failed ? "View failed run evidence" : "View completed run evidence"}
                >
                  View evidence <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
        {selected && (
          <section id="run-evidence" className={styles.evidence} aria-labelledby="evidence-title">
            <h2 id="evidence-title">{selected.status === "failed" ? "Failed run evidence" : "Completed run evidence"}</h2>
            <dl className={styles.metadata}>
              <div><dt>Run</dt><dd>{selected.id}</dd></div>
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
