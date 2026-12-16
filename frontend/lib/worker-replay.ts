import "server-only";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { readWorkerRunEvidence, workerRunEvidenceAssets, type WorkerRun } from "./worker-run-fixture";

const execute = promisify(execFile);
// backend/app/market_data.py at PR #41, 3ba97898c2665ef540529a76900ed0b65a6a64ca (LF).
const readerDigest = "83a2b2431d0dc7a5ebf0c16a1c6d82b85bfa868e3489b6335ac5ba6befefe38d";

async function stageReplay(directory: string, fixtureId: string) {
  const root = process.env.TRADE_WORKER_REPLAY_ROOT;
  if (!root) throw new Error("Missing replay checkout.");
  const reader = await readFile(path.join(root, "backend/app/market_data.py"), "utf8");
  const source = reader.replaceAll("\r\n", "\n");
  if (createHash("sha256").update(source).digest("hex") !== readerDigest) {
    throw new Error("Unexpected replay reader revision.");
  }
  await writeFile(path.join(directory, "market_data.py"), source);
  for (const asset of workerRunEvidenceAssets) {
    const evidence = await readWorkerRunEvidence(fixtureId, asset.id);
    if (!evidence) throw new Error("Missing replay evidence.");
    await writeFile(path.join(directory, asset.filename), evidence.bytes);
  }
}

async function history(directory: string, symbol: string, decisionAt: string, featureClose: string) {
  const { stdout } = await execute("python", [
    "-I", "-B", "-S", "market_data.py", "--directory", ".", "history", symbol,
    "--as-of", decisionAt, "--decision-snapshot", "decision.json", "--feature-close", featureClose, "--limit", "3",
  ], { cwd: directory, windowsHide: true, timeout: 15000, maxBuffer: 65536 });
  const rows: { observedAt: string }[] = JSON.parse(stdout);
  if (rows.length !== 3) throw new Error("Incomplete pair history.");
  return rows.map(row => row.observedAt);
}

type ReplayResult = Pick<WorkerRun, "candidatePairs" | "research" | "humanReviewRequired" | "error"> & {
  status: "completed" | "failed";
};

export async function replayPair(run: WorkerRun, featureClose: string): Promise<ReplayResult> {
  // Copy verified bytes into an isolated directory so SQLite reads only the pinned files.
  const directory = await mkdtemp(path.join(tmpdir(), "trade-worker-"));
  try {
    await stageReplay(directory, run.id);
    const btc = await history(directory, "BTCUSD", run.decisionAt, featureClose);
    const eth = await history(directory, "ETHUSD", run.decisionAt, featureClose);
    if (btc.some((event, index) => !event || event !== eth[index])) {
      throw new Error("Unaligned pair history.");
    }
    return {
      status: "completed",
      research: {
        question: "Which synthetic USD quotes can be aligned for pair review?",
        method: "Compare the two replay histories at matching UTC event times.",
      },
      candidatePairs: [{ legs: ["BTCUSD", "ETHUSD"], alignedObservations: btc.length }],
      humanReviewRequired: true,
    };
  } catch (error) {
    const failure = error as { code?: number; stderr?: string };
    const message = "Archive publication prefix does not match the capture receipt";
    if (failure.code === 2 && failure.stderr?.includes(message)) {
      return { status: "failed", error: { code: "REPLAY_VERIFICATION_FAILED", message }, candidatePairs: [] };
    }
    throw error;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
