// Only the explicit QA commands enable this public, loopback-only pilot.
import { spawnSync } from "node:child_process";

const mode = process.argv[2];
if (mode !== "build" && mode !== "start") throw new Error("Choose build or start.");
const args = mode === "build" ? ["build", "--webpack"] : ["start", "--hostname", "127.0.0.1"];
const result = spawnSync(process.execPath, ["node_modules/next/dist/bin/next", ...args], {
  stdio: "inherit",
  env: {
    ...process.env,
    BACKEND_ORIGIN: "http://127.0.0.1:18529",
    FINANCE_RESEARCH_PILOT: "1",
  },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
