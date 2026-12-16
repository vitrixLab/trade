#!/usr/bin/env python3
"""Deterministic synthetic Monte Carlo simulation of the research integration order.

Research-only: this module does not ingest market data, place orders, or approve strategies.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import random
import secrets
import stat
import sys
import statistics
from dataclasses import asdict, dataclass, replace
from pathlib import Path
from typing import Any

if __package__:
    from .market_scenarios import simulate_markets
else:
    from market_scenarios import simulate_markets


@dataclass(frozen=True)
class Config:
    seed: int = 20261216
    paths: int = 2000
    observations: int = 252
    annual_drift: float = 0.06
    annual_volatility: float = 0.20
    annual_cost: float = 0.015
    max_drawdown_limit: float = 0.20
    max_leverage: float = 1.0
    product_users: int = 4000


def _percentile(values: list[float], p: float) -> float:
    ordered = sorted(values)
    if not ordered:
        return 0.0
    index = (len(ordered) - 1) * p
    lo, hi = math.floor(index), math.ceil(index)
    if lo == hi:
        return ordered[lo]
    return ordered[lo] * (hi - index) + ordered[hi] * (index - lo)


@dataclass(frozen=True)
class Observation:
    instrument: str
    observed_day: int
    available_day: int
    price: float | None


def detect_faults(rows: list[Observation], universe: set[str], cutoff: int) -> list[str]:
    """Inspect actual records against the as-of universe, independently of fixture labels."""
    faults = set()
    keys = set()
    for row in rows:
        key = (row.instrument, row.observed_day)
        if key in keys:
            faults.add("duplicate")
        keys.add(key)
        if row.observed_day > cutoff or row.available_day > cutoff:
            faults.add("lookahead")
        if row.observed_day < cutoff - 1:
            faults.add("stale")
        if row.price is None or not math.isfinite(row.price):
            faults.add("missing")
    if {row.instrument for row in rows} != universe:
        faults.add("survivorship")
    return sorted(faults)


def simulate_data_integrity(cfg: Config) -> dict[str, Any]:
    """Both instruments belonged to the universe before B's later delisting."""
    a, b = Observation("A", 10, 10, 100.0), Observation("B", 10, 10, 25.0)
    cases = {
        "clean_point_in_time": ([a, b], []),
        "lookahead_leakage": ([replace(a, available_day=11), b], ["lookahead"]),
        "duplicate_observations": ([a, b, a], ["duplicate"]),
        "stale_observations": ([replace(a, observed_day=8), b], ["stale"]),
        "missing_observations": ([replace(a, price=None), b], ["missing"]),
        "survivorship_filter": ([a], ["survivorship"]),
    }
    results = {}
    for name, (rows, expected) in cases.items():
        detected = detect_faults(rows, {"A", "B"}, cutoff=10)
        results[name] = {
            "injected_faults": expected, "detected_faults": detected,
            "admitted": not detected, "expected_admission": not expected,
            "gate_pass": detected == expected,
        }
    return {
        "stage": "P0_evidence_and_data_integrity",
        "cases": results,
        "all_gates_pass": all(item["gate_pass"] for item in results.values()),
        "note": "Fault-injection fixtures are synthetic; detection rates are not estimates of real vendor-feed quality.",
    }


def simulate_architecture_risk(cfg: Config) -> dict[str, Any]:
    """Stress deterministic control gates before any strategy evaluation."""
    scenarios = [
        {"name": "normal", "leverage": 0.8, "drawdown": 0.05, "data_integrity": True, "human_review": True},
        {"name": "excess_leverage", "leverage": 1.8, "drawdown": 0.04, "data_integrity": True, "human_review": True},
        {"name": "drawdown_breach", "leverage": 0.8, "drawdown": 0.27, "data_integrity": True, "human_review": True},
        {"name": "bad_data", "leverage": 0.7, "drawdown": 0.02, "data_integrity": False, "human_review": True},
        {"name": "no_human_review", "leverage": 0.7, "drawdown": 0.02, "data_integrity": True, "human_review": False},
    ]
    evaluated = []
    for item in scenarios:
        checks = {
            "leverage_within_limit": item["leverage"] <= cfg.max_leverage,
            "drawdown_within_limit": item["drawdown"] <= cfg.max_drawdown_limit,
            "data_integrity_passed": item["data_integrity"],
            "human_review_present": item["human_review"],
        }
        evaluated.append({
            **item,
            "checks": checks,
            "permitted_for_research_evaluation": all(checks.values()),
        })
    return {
        "stage": "P1_architecture_and_risk_controls",
        "scenarios": evaluated,
        "all_control_tests_pass": (
            evaluated[0]["permitted_for_research_evaluation"]
            and all(not item["permitted_for_research_evaluation"] for item in evaluated[1:])
        ),
        "limits": {"max_leverage": cfg.max_leverage, "max_drawdown": cfg.max_drawdown_limit},
        "note": "These are illustrative policy gates, not configured production risk limits.",
    }


def _max_drawdown(equity: list[float]) -> float:
    peak, worst = equity[0], 0.0
    for value in equity:
        peak = max(peak, value)
        worst = max(worst, (peak - value) / peak)
    return worst


def simulate_strategy_validation(cfg: Config) -> dict[str, Any]:
    """Generate independent synthetic gross and net paths plus paired market stresses."""
    rng = random.Random(cfg.seed + 1)
    mu = cfg.annual_drift / cfg.observations
    sigma = cfg.annual_volatility / math.sqrt(cfg.observations)
    daily_cost = cfg.annual_cost / cfg.observations
    net_returns: list[float] = []
    gross_returns: list[float] = []
    drawdowns: list[float] = []
    positive_paths = 0
    for _ in range(cfg.paths):
        equity = [1.0]
        gross_path = []
        for _day in range(cfg.observations):
            gross = rng.gauss(mu, sigma)
            gross_path.append(gross)
            net = gross - daily_cost
            equity.append(equity[-1] * (1.0 + net))
        gross_returns.append(math.prod(1.0 + x for x in gross_path) - 1.0)
        total = equity[-1] - 1.0
        net_returns.append(total)
        drawdowns.append(_max_drawdown(equity))
        positive_paths += total > 0
    return {
        "stage": "P2_empirical_strategy_validation",
        "simulation": {
            "paths": cfg.paths,
            "observations_per_path": cfg.observations,
            "annualized_drift_assumption": cfg.annual_drift,
            "annualized_volatility_assumption": cfg.annual_volatility,
            "annualized_cost_assumption": cfg.annual_cost,
            "seed": cfg.seed + 1,
        },
        "markets": simulate_markets(cfg.seed + 3, cfg.paths, cfg.annual_cost, cfg.max_drawdown_limit),
        "synthetic_net_return": {
            "mean": statistics.fmean(net_returns),
            "median": statistics.median(net_returns),
            "p05": _percentile(net_returns, 0.05),
            "p95": _percentile(net_returns, 0.95),
            "probability_positive": positive_paths / cfg.paths,
        },
        "synthetic_gross_return_mean": statistics.fmean(gross_returns),
        "max_drawdown_distribution": {
            "median": statistics.median(drawdowns),
            "p95": _percentile(drawdowns, 0.95),
        },
        "interpretation": "Assumption-driven synthetic outcomes only; not historical evidence, a forecast, or a strategy pass.",
        "empirical_validation_status": "NOT_PERFORMED_NO_HISTORICAL_DATA",
    }


def simulate_customer_value(cfg: Config) -> dict[str, Any]:
    """Randomized synthetic A/B experiment to demonstrate predeclared product metrics."""
    rng = random.Random(cfg.seed + 2)
    n = cfg.product_users
    # Hypothetical rates are explicit inputs to a demonstration, not observed product analytics.
    control_completion, variant_completion = 0.42, 0.47
    control_trust, variant_trust = 0.70, 0.705
    control_conversion, variant_conversion = 0.08, 0.083
    def sample_rate(rate: float, count: int) -> float:
        return sum(rng.random() < rate for _ in range(count)) / count
    control_n = n // 2
    variant_n = n - control_n
    control = {
        "task_completion": sample_rate(control_completion, control_n),
        "trust_positive": sample_rate(control_trust, control_n),
        "conversion": sample_rate(control_conversion, control_n),
    }
    variant = {
        "task_completion": sample_rate(variant_completion, variant_n),
        "trust_positive": sample_rate(variant_trust, variant_n),
        "conversion": sample_rate(variant_conversion, variant_n),
    }
    deltas = {key: variant[key] - control[key] for key in control}
    guardrails = {
        "task_completion_non_decrease": deltas["task_completion"] >= 0,
        "trust_not_materially_worse": deltas["trust_positive"] >= -0.02,
        "conversion_not_materially_worse": deltas["conversion"] >= -0.01,
    }
    return {
        "stage": "P3_product_differentiation_and_customer_value",
        "design": {
            "users": n,
            "allocation": {"control": control_n, "variant": variant_n},
            "assumed_control_rates": {
                "task_completion": control_completion,
                "trust_positive": control_trust,
                "conversion": control_conversion,
            },
            "assumed_variant_rates": {
                "task_completion": variant_completion,
                "trust_positive": variant_trust,
                "conversion": variant_conversion,
            },
            "seed": cfg.seed + 2,
        },
        "observed_synthetic_rates": {"control": control, "variant": variant, "variant_minus_control": deltas},
        "guardrails": guardrails,
        "guardrails_pass": all(guardrails.values()),
        "experiment_status": "SIMULATED_DESIGN_ONLY_NOT_CUSTOMER_EVIDENCE",
        "note": "Replace assumptions with consented, privacy-reviewed product telemetry and a pre-registered analysis plan.",
    }


def run_simulation(cfg: Config) -> dict[str, Any]:
    if cfg.paths < 1 or cfg.observations < 1 or cfg.product_users < 2:
        raise ValueError("positive path and observation counts and two users required")
    parameters = (cfg.annual_cost, cfg.annual_volatility, cfg.max_leverage, cfg.max_drawdown_limit)
    if any(not math.isfinite(x) or x < 0 for x in parameters) or not math.isfinite(cfg.annual_drift):
        raise ValueError("invalid simulation inputs")
    stages = [simulate_data_integrity(cfg)]
    if stages[0]["all_gates_pass"]:
        stages.append(simulate_architecture_risk(cfg))
        if stages[1]["all_control_tests_pass"]:
            stages.append(simulate_strategy_validation(cfg))
            stages.append(simulate_customer_value(cfg))
    complete = len(stages) == 4
    sources = ("research_portfolio_simulation.py", "market_scenarios.py")
    return {
        "simulation_id": f"TRADE-PORTFOLIO-MC-{cfg.seed}",
        "source_sha256": {
            name: hashlib.sha256(Path(__file__).with_name(name).read_bytes()).hexdigest()
            for name in sources
        },
        "python_version": sys.version.split()[0],
        "execution_order": [stage["stage"].split("_", 1)[1] for stage in stages],
        "config": asdict(cfg),
        "stages": stages,
        "overall_status": "SYNTHETIC_RESEARCH_ONLY" if complete else "BLOCKED",
        "blocked_by": None if complete else stages[-1]["stage"],
        "stage_order_enforced": complete,
        "safety_boundary": "No live data, broker, order routing, deployment, strategy promotion, or customer-benefit claim.",
    }


def write_report(path: Path, content: str) -> None:
    """Publish a completed report by replacing a sibling file on the same filesystem."""
    try:
        mode = path.lstat().st_mode
    except FileNotFoundError:
        mode = None
    if mode is not None and not stat.S_ISREG(mode):
        raise ValueError("output must be a regular file")
    if os.name == "nt" and mode is not None and not mode & stat.S_IWRITE:
        raise PermissionError("output is read-only")
    staged = path.with_name(f".{path.name}.{secrets.token_hex(12)}.tmp")
    # Exclusive creation respects the caller's umask. Keep replacements private until written.
    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL
    fd = os.open(staged, flags, 0o666 if mode is None else 0o600)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as stream:
            stream.write(content)
            stream.flush()
            os.fsync(stream.fileno())
        if mode is not None:
            os.chmod(staged, stat.S_IMODE(mode))
        os.replace(staged, path)
    except BaseException:
        staged.unlink(missing_ok=True)
        raise


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, default=Config.seed)
    parser.add_argument("--paths", type=int, default=Config.paths)
    parser.add_argument("--observations", type=int, default=Config.observations)
    parser.add_argument("--users", type=int, default=Config.product_users)
    parser.add_argument("--annual-cost", type=float, default=Config.annual_cost)
    parser.add_argument("--max-leverage", type=float, default=Config.max_leverage)
    parser.add_argument("--output", type=Path, help="atomically publish JSON on success")
    args = parser.parse_args()
    if args.paths < 100 or args.observations < 20 or args.users < 200:
        parser.error("use at least 100 paths, 20 observations, and 200 synthetic users")
    try:
        result = run_simulation(Config(
            seed=args.seed, paths=args.paths, observations=args.observations,
            product_users=args.users, annual_cost=args.annual_cost, max_leverage=args.max_leverage,
        ))
        if result["blocked_by"]:
            parser.exit(1, f"Simulation blocked by {result['blocked_by']}\n")
        payload = json.dumps(result, indent=2, sort_keys=True, allow_nan=False) + "\n"
        if args.output is None:
            sys.stdout.write(payload)
        else:
            write_report(args.output, payload)
    except (OSError, ValueError, OverflowError) as exc:
        parser.exit(1, f"Simulation failed: {exc}\n")


if __name__ == "__main__":
    main()
