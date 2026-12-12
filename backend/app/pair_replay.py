"""Run the pinned synthetic #50 replay before fitting a local research model."""

from hashlib import sha256
import json
import os
from pathlib import Path
from statistics import linear_regression
import subprocess
import sys
from tempfile import TemporaryDirectory

MANIFEST = "4adf9201381d5c1bec68a016214865cbb930d8094f0a84df1c0729bce8222cdc"
READER = "83a2b2431d0dc7a5ebf0c16a1c6d82b85bfa868e3489b6335ac5ba6befefe38d"
MODEL = "synthetic-btc-on-eth-ols-v1"


def checked(path, digest, *, source=False):
    data = path.read_bytes()
    if source:
        data = data.replace(b"\r\n", b"\n")
    if sha256(data).hexdigest() != digest:
        raise ValueError("Unverified replay input")
    return data


def fit_pair(btc, eth):
    times = [row["observedAt"] for row in btc]
    if len(times) != 3 or len(set(times)) != 3 or times != [row["observedAt"] for row in eth]:
        raise ValueError("Incomplete or unaligned replay")
    fit = linear_regression([float(row["value"]) for row in eth],
                            [float(row["value"]) for row in btc])
    return {"model": MODEL, "slope": fit.slope, "intercept": fit.intercept,
            "synthetic": True, "human_review_required": True}


def run_pair(fixture):
    root = Path(os.environ["TRADE_WORKER_FIXTURE_DIR"])
    reader = Path(os.environ["TRADE_WORKER_REPLAY_ROOT"]) / "backend/app/market_data.py"
    hashes = json.loads(checked(root / "SHA256SUMS.json", MANIFEST))
    trace = json.loads(checked(root / "frontend-runs.json", hashes["frontend-runs.json"]))
    run = next(item for item in trace["runs"] if item["id"] == fixture)
    archive = Path(run["evidenceLink"]).parent
    with TemporaryDirectory() as temp:
        stage = Path(temp)
        (stage / "market_data.py").write_bytes(checked(reader, READER, source=True))
        inputs = {}
        for path in (archive / "observations.sqlite", archive / "observations.decisions.sqlite",
                     Path(trace["decision"])):
            inputs[path.as_posix()] = hashes[path.as_posix()]
            (stage / path.name).write_bytes(checked(root / path, hashes[path.as_posix()]))

        def history(symbol):
            output = subprocess.check_output([
                sys.executable, "-I", "-B", "-S", "market_data.py", "--directory", ".",
                "history", symbol, "--as-of", run["decisionAt"], "--decision-snapshot",
                "decision.json", "--feature-close", trace["featureClose"], "--limit", "3",
            ], cwd=stage, stderr=subprocess.PIPE, timeout=15)
            return json.loads(output)

        btc, eth = history("BTCUSD"), history("ETHUSD")
        evidence = {"reader": trace["commit"], "manifest": MANIFEST, "files": inputs,
                    "decision": run["decisionAt"], "feature_close": trace["featureClose"],
                    "fixture": fixture, "BTCUSD": btc, "ETHUSD": eth}
        return fit_pair(btc, eth), evidence
