import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

type WorkerRun = {
  id: string;
  status: "completed" | "failed";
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

async function readFixture(directory: string): Promise<WorkerRunFixture> {
  const fixture: WorkerRunFixture = JSON.parse(await readFile(path.join(directory, "frontend-runs.json"), "utf8"));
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
  const bytes = await readFile(path.join(directory, "frontend-archive", ...assetDirectory, asset.filename));
  return { ...asset, bytes };
}
