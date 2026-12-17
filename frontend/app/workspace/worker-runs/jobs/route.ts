import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { readWorkerRunFixture, workerReplayEnabled, type WorkerRun } from "@/lib/worker-run-fixture";
import { replayPair } from "@/lib/worker-replay";

type Job = { run: WorkerRun; submitted: number };

// A single local Next process owns the queue. Only one pending run per fixture is allowed.
const jobs = new Map<string, Job>();
let worker = Promise.resolve();
const headers = { "Cache-Control": "no-store" };

function localRequest(request: Request) {
  const host = request.headers.get("host") ?? "";
  return workerReplayEnabled() && /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host);
}

function pending(job: Job) {
  return job.run.status === "queued" || job.run.status === "running";
}

function elapsed(job: Job) {
  return Math.round((performance.now() - job.submitted) * 1000) / 1000;
}

async function execute(job: Job, featureClose: string) {
  job.run.status = "running";
  try {
    const outcome = await replayPair(job.run, featureClose);
    Object.assign(job.run, outcome);
  } catch {
    job.run.status = "failed";
    job.run.error = {
      code: "WORKER_UNAVAILABLE",
      message: "Replay could not finish. Check Python, the replay checkout and fixture checksums.",
    };
  }
  job.run.elapsedMs = elapsed(job);
}

export async function POST(request: Request) {
  if (!localRequest(request)) return new Response(null, { status: 404, headers });
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin !== "http://" + host && origin !== "https://" + host) {
    return new Response(null, { status: 403, headers });
  }
  const id = new URL(request.url).searchParams.get("fixture");
  const fixture = await readWorkerRunFixture().catch(() => null);
  if (!fixture) return new Response(null, { status: 503, headers });
  const input = fixture.runs.find(run => run.id === id);
  if (!input) return new Response(null, { status: 400, headers });

  for (const job of jobs.values()) {
    if (job.run.id === input.id && pending(job)) {
      return Response.json(job.run, { status: 202, headers });
    }
  }
  if (jobs.size >= 32) {
    for (const [key, job] of jobs) {
      if (!pending(job)) {
        jobs.delete(key);
        break;
      }
    }
  }
  const jobId = randomUUID();
  const job: Job = {
    submitted: performance.now(),
    run: {
      jobId, id: input.id, decisionAt: input.decisionAt,
      evidenceLink: "/workspace/worker-runs?evidence=" + encodeURIComponent(input.id) + "#run-evidence",
      status: "queued", elapsedMs: 0, candidatePairs: [],
    },
  };
  jobs.set(jobId, job);
  after(() => {
    worker = worker.then(() => execute(job, fixture.featureClose));
    return worker;
  });
  return Response.json(job.run, { status: 202, headers });
}

export function GET(request: Request) {
  if (!localRequest(request)) return new Response(null, { status: 404, headers });
  const job = jobs.get(new URL(request.url).searchParams.get("id") ?? "");
  if (!job) return new Response(null, { status: 404, headers });
  return Response.json(pending(job) ? { ...job.run, elapsedMs: elapsed(job) } : job.run, { headers });
}
