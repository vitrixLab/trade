import "server-only";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

export type WorkerRun = {
  id: string;
  status: "queued" | "running" | "completed" | "failed";
  jobId?: string;
  elapsedMs: number;
  decisionAt: string;
  evidenceLink: string;
  candidatePairs: { legs: string[]; alignedObservations: number }[];
  humanReviewRequired?: boolean;
  research?: { question: string; method: string };
  error?: { code: string; message: string };
};

type WorkerRunFixture = {
  commit: string;
  fixture: string;
  modelInferencePerformed: boolean;
  featureClose: string;
  runs: WorkerRun[];
};

export const workerRunEvidenceAssets = [
  { id: "archive", label: "Quote archive", filename: "observations.sqlite", mediaType: "application/vnd.sqlite3" },
  { id: "receipt", label: "Capture receipt", filename: "observations.decisions.sqlite", mediaType: "application/vnd.sqlite3" },
  { id: "decision", label: "Decision snapshot", filename: "decision.json", mediaType: "application/json" },
] as const;

export function workerRunFixtureDirectory() {
  return process.env.TRADE_WORKER_FIXTURE_DIR;
}

export function workerReplayEnabled() {
  return Boolean(
    workerRunFixtureDirectory() &&
    process.env.TRADE_WORKER_REPLAY_ROOT &&
    process.env.TRADE_WORKER_REPLAY_BOUNDARY === "loopback"
  );
}

// Pin the published #43 manifest so a job and its later downloads use the same input bytes.
const manifestDigest = "4adf9201381d5c1bec68a016214865cbb930d8094f0a84df1c0729bce8222cdc";

async function readFixtureFile(directory: string, name: string) {
  const bytes = await readFile(path.join(directory, name));
  const manifest = await readFile(path.join(directory, "SHA256SUMS.json"));
  let manifestEntries: Record<string, string>;
  try {
    manifestEntries = JSON.parse(manifest.toString("utf8"));
  } catch {
    throw new Error("Worker fixture manifest is invalid.");
  }
  if (createHash("sha256").update(manifest).digest("hex") !== manifestDigest ||
      createHash("sha256").update(bytes).digest("hex") !== manifestEntries[name]) {
    throw new Error("Worker fixture checksum mismatch.");
  }
  return bytes;
}

async function readFixture(directory: string): Promise<WorkerRunFixture> {
  const bytes = await readFixtureFile(directory, "frontend-runs.json");
  const fixture: WorkerRunFixture = JSON.parse(bytes.toString("utf8"));
  if (fixture.fixture !== "synthetic local archive" || fixture.modelInferencePerformed !== false || !Array.isArray(fixture.runs)) {
    throw new Error("Expected a synthetic worker run fixture.");
  }
  return fixture;
}

export async function readWorkerRunFixture() {
  const directory = workerRunFixtureDirectory();
  return directory ? readFixture(directory) : null;
}

export async function readWorkerRunEvidence(runId: string, assetId: string) {
  const directory = workerRunFixtureDirectory();
  const asset = workerRunEvidenceAssets.find(item => item.id === assetId);
  if (!directory || !asset) return null;

  const { runs } = await readFixture(directory);
  const run = runs.find(item => item.id === runId);
  if (!run) return null;

  const archiveDirectory = run.status === "completed" ? "verified" : "divergent";
  if (run.evidenceLink !== ["frontend-archive", archiveDirectory, "observations.sqlite"].join("/")) return null;

  const assetDirectory = asset.id === "decision" ? [] : [archiveDirectory];
  const bytes = await readFixtureFile(directory, ["frontend-archive", ...assetDirectory, asset.filename].join("/"));
  return { ...asset, bytes };
}
