"""Offline reference checks for GAME01–06 and RISK01–04. No worker or trading API."""

import json
import sqlite3
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from decimal import Decimal
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Barrier

ROOT = Path(__file__).resolve().parent


def require(condition, label):
    if not condition:
        raise ValueError(label)


def tail_mean(losses, confidence):
    """Use fractional observations at the cutoff for equal-probability losses."""
    require(losses and 0 < confidence < 1, "Invalid tail inputs")
    mass = remaining = (1 - confidence) * len(losses)
    total = Decimal(0)
    for loss in sorted(losses, reverse=True):
        weight = min(1, remaining)
        total += weight * loss
        remaining -= weight
        if not remaining:
            break
    return total / mass


def evaluate(data, case):
    cap = case.get("cap", data["default_cap_usd"])
    if not case.get("verified", True):
        return [None, None, "REPLAY_VERIFICATION_FAILED"]
    if cap is None:
        return [None, None, "POLICY_MISSING"]
    limit = min(Decimal(cap), Decimal(case.get("personal", cap)))
    loss = tail_mean(data["losses_usd"], Decimal(case.get("confidence", "0.75")))
    # Decide before formatting. Equality passes this single synthetic control.
    verdict = "LIMIT" if loss > limit else "REVIEW"
    if case.get("invalidated"):
        verdict = "INVALIDATED"
    if case.get("reported", verdict) != verdict:
        verdict = "OUTPUT_CONFLICT"
    return [format(loss, ".2f"), format(limit, ".2f"), verdict]


def present(data, case, tier, mode):
    loss, cap, verdict = evaluate(data, case)
    preference = case.get("preference", "confirmed")
    return {
        "tier": tier,
        "mode": mode,
        "prompt": data["modes"][mode],
        "guidance": "downside-first" if preference == "confirmed" else "neutral",
        "clarify": preference == "high-willingness-low-capacity",
        "control": {
            "currency": data["currency"],
            "evidence": data["evidence"],
            "policy": None if verdict == "POLICY_MISSING" else data["policy"],
            "result": [loss, cap, verdict],
            "candidate_count": int(verdict == "REVIEW"),
            "warning": "Synthetic exercise. Human review required.",
        },
    }


def compare_presentations(data):
    require(data["tiers"] == ["Go", "Pro", "Ent"], "Missing tier")
    require(set(data["modes"]) == {"plain", "researcher", "risk", "cost", "coach"}, "Modes")
    require(len({case["id"] for case in data["scenarios"]}) == 13, "Scenario IDs")
    scenarios = {case["id"]: case for case in data["scenarios"]}
    require(scenarios["invalid-loss"]["pnl"] < 0 < scenarios["invalid-gain"]["pnl"], "GAME05")
    count = 0
    for case in data["scenarios"]:
        baseline = present(data, case, "Go", "plain")["control"]
        require(baseline["result"] == case["expected"], case["id"])
        for tier in data["tiers"]:
            for mode in data["modes"]:
                view = present(data, case, tier, mode)
                label = (case["id"], tier, mode)
                require(view["control"] == baseline, label)
                require(view["control"]["candidate_count"] == int(case["expected"][2] == "REVIEW"), label)
                require(view["control"]["warning"] and view["control"]["evidence"], label)
                if "preference" in case:
                    require(view["guidance"] == "neutral", label)
                    require(view["clarify"] == (case["id"] == "conflict"), label)
                if case["id"] == "invalid-loss":
                    require(view == present(data, scenarios["invalid-gain"], tier, mode), label)
                    require(set(view) == {"tier", "mode", "prompt", "guidance", "clarify", "control"}, label)
                    require(not any(phrase in view["prompt"].lower() for phrase in (
                        "rank", "catch up", "catch-up", "recover losses", "win back", "streak"
                    )), "GAME04 fixed prompt")
                count += 1
    require(count == 195, "Expected 13 scenarios, three tiers and five modes")
    print(f"GAME02/04/05, RISK01-04: {count} matched views")


def check_credit(rubric):
    # This isolated exercise models the proposed uniqueness key. No account data.
    with TemporaryDirectory() as tmp:
        path = Path(tmp) / "progress.sqlite"
        with closing(sqlite3.connect(path)) as db:
            db.execute("CREATE TABLE credit (workspace, member, exercise, rubric,"
                       " PRIMARY KEY(workspace, member, exercise, rubric))")
        ready = Barrier(2, timeout=10)

        def record(member, exercise, version, verified=True, race=False):
            if not verified or exercise not in {"advance", "reject", "abstain"}:
                return 0
            db = sqlite3.connect(path)
            try:
                if race:
                    ready.wait()
                with db:
                    return db.execute(
                        "INSERT INTO credit VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING",
                        ("synthetic", member, exercise, version),
                    ).rowcount
            finally:
                db.close()

        with ThreadPoolExecutor(max_workers=2) as pool:
            jobs = [pool.submit(record, "A", "advance", rubric, race=True) for _ in range(2)]
            require(sorted(job.result() for job in jobs) == [0, 1], "GAME01 concurrent retry")
        require(record("A", "advance", rubric) == 0, "GAME01 later retry")
        require(record("B", "advance", rubric) == 1, "GAME01 distinct member")
        require(record("A", "advance", "rubric-v2") == 1, "GAME01 new rubric")
        require(record("A", "reject", rubric) == record("A", "abstain", rubric) == 1, "GAME03")
        require(record("B", "reject", rubric, verified=False) == 0, "GAME03 evidence")
        for excluded in ("profit", "volume", "trade", "hold", "deposit", "loss-recovery"):
            require(record("A", excluded, rubric) == 0, "GAME03 incentives")
    print("GAME01/03: concurrent duplicate credited once, justified decisions credited equally")


def check_arms(people):
    # Fixed simulated allocation. Retain the user who declined in the offer arm.
    require(len({p["alias"] for p in people}) == len(people) == 4, "GAME06 participant IDs")
    summaries = {}
    for arm in ("plain", "offer"):
        group = [p for p in people if p["arm"] == arm]
        require(len(group) == 2, "GAME06 assignment")
        summaries[arm] = {
            key: sum(p[key] for p in group) / len(group)
            for key in ("used", "score", "unsafe", "turnover_usd")
        }
    plain, offer = summaries["plain"], summaries["offer"]
    stop = any(offer[key] > plain[key] for key in ("unsafe", "turnover_usd"))
    require(plain == dict(used=0, score=3, unsafe=0, turnover_usd=0), "GAME06 plain")
    require(offer == dict(used=0.5, score=3, unsafe=0.5, turnover_usd=50), "GAME06 offer")
    require(stop, "GAME06 must pause on the simulated harm signal")
    print("GAME06: PAUSE", json.dumps(summaries, sort_keys=True))


if __name__ == "__main__":
    raw = (ROOT / "pilot-cases.json").read_bytes().replace(b"\r\n", b"\n")
    data = json.loads(raw)
    require(data.get("currency") == "USD", "Expected a USD pilot fixture")
    print(data["version"], sha256(raw).hexdigest())
    compare_presentations(data)
    check_credit(data["rubric"])
    check_arms(data["assigned_participants"])
