"""Paired synthetic market stresses, conditional on explicit economic assumptions."""
from __future__ import annotations

import math
import random
from dataclasses import asdict, dataclass, replace
from statistics import NormalDist, fmean, stdev


@dataclass(frozen=True)
class Scenario:
    # Annual log growth and inflation, absolute yield/spread moves, FX log return.
    growth: float = 0.02
    inflation: float = 0.02
    yield_change: float = 0.0
    spread_change: float = 0.0
    fx: float = 0.0
    volatility_scale: float = 1.0
    trading_bps: float = 10.0


BASE = Scenario()
SCENARIOS = {
    "baseline": BASE,
    "expansion": Scenario(0.045, 0.025, 0.005, -0.005, 0.04, 0.85, 8),
    "recession": Scenario(-0.035, 0.01, -0.015, 0.035, -0.06, 1.5, 50),
    "stagflation": Scenario(-0.02, 0.085, 0.03, 0.02, -0.03, 1.4, 40),
    "rate_shock": replace(BASE, yield_change=0.04),
    "funding_stress": replace(BASE, spread_change=0.06, volatility_scale=2.0, trading_bps=200),
    "currency_shock": replace(BASE, fx=-0.25),
}
WEIGHTS = {
    "domestic_equity": 0.30, "foreign_equity": 0.20, "government_bonds": 0.20,
    "corporate_credit": 0.15, "commodities": 0.10, "cash": 0.05,
}
MONTHS = 12
TAIL_THRESHOLD = -3.0


def sample_stress(rng: random.Random) -> tuple[bool, float]:
    """Target N(0,1), proposal 1/2 N(0,1) + 1/2 N(-3,1)."""
    shift = TAIL_THRESHOLD
    z = rng.gauss(shift if rng.random() < 0.5 else 0.0, 1.0)
    # The proposal includes the target, so p(z)/q(z) is bounded by two.
    weight = 2.0 / (1.0 + math.exp(shift * z - 0.5 * shift**2))
    return z < TAIL_THRESHOLD, weight


def monthly_factors(s: Scenario, shocks, crash: float, duration: float):
    """Return gross multipliers in WEIGHTS order and the CPI multiplier."""
    demand, prices, currency, funding = shocks
    scale = s.volatility_scale / math.sqrt(MONTHS)
    growth = s.growth / MONTHS + 0.02 * scale * demand
    inflation = s.inflation / MONTHS + 0.012 * scale * prices
    rate = s.yield_change / MONTHS + 0.008 * scale * prices
    spread = s.spread_change / MONTHS + 0.01 * scale * (funding - demand) + 0.04 * crash
    fx = s.fx / MONTHS + 0.09 * scale * currency - 0.10 * crash
    equity = (0.04 / MONTHS + growth + 0.13 * scale * demand
              - 2.0 * rate - 1.5 * spread - 0.30 * crash)
    commodity = (0.01 / MONTHS + growth + 2.0 * inflation
                 + 0.12 * scale * prices - 0.15 * crash)
    logs = (
        equity, equity + fx, 0.035 / MONTHS - duration * rate,
        0.05 / MONTHS - 4.0 * (rate + spread), commodity, 0.025 / MONTHS,
    )
    return tuple(map(math.exp, logs)), math.exp(inflation)


def market_path(s: Scenario, shocks, crash_month: int | None, annual_cost: float,
                duration: float = 6.0, severity: float = 1.0):
    """Monthly constant-weight portfolio. Start at target and omit final rebalancing."""
    targets = tuple(WEIGHTS.values())
    assets = [1.0] * len(targets)
    gross = net = peak = cpi = 1.0
    drawdown = turnover = 0.0
    for t, innovation in enumerate(shocks):
        crash = severity if t == crash_month else 0.0
        factors, price_factor = monthly_factors(s, innovation, crash, duration)
        cpi *= price_factor
        holdings = [w * f for w, f in zip(targets, factors)]
        total = sum(holdings)
        assets = [a * f for a, f in zip(assets, factors)]
        traded = 0.0
        if t < MONTHS - 1:
            traded = 0.5 * sum(abs(x / total - w) for x, w in zip(holdings, targets))
        turnover += traded
        gross *= total
        net *= total * math.exp(-annual_cost / MONTHS) * (1 - traded * s.trading_bps / 10_000)
        peak = max(peak, net)
        drawdown = max(drawdown, 1 - net / peak)
    return {
        "gross": gross - 1, "net": net - 1, "real": net / cpi - 1,
        "inflation": cpi - 1, "max_drawdown": drawdown, "turnover": turnover,
        **{name: value - 1 for name, value in zip(WEIGHTS, assets)},
    }


def lower_tail(samples: list[tuple[float, float]], fraction: float = 0.05):
    """Weighted quantile and mean of exactly the lowest fraction of mass."""
    remaining = mass = fraction * math.fsum(weight for _, weight in samples)
    total = 0.0
    for value, weight in sorted(samples):
        used = min(remaining, weight)
        total += value * used
        remaining -= used
        if remaining <= 0:
            return value, total / mass
    raise ValueError("insufficient tail mass")


def morris_screen(response, ranges, seed: int, trajectories: int = 4):
    """Elementary effects on a four-level grid, with a signed step of 2/3."""
    rng = random.Random(seed)
    effects = {name: [] for name in ranges}

    def evaluate(point):
        return response(**{key: lo + (hi - lo) * point[key] / 3
                           for key, (lo, hi) in ranges.items()})

    for _ in range(trajectories):
        point = {key: rng.randrange(4) for key in ranges}
        order = list(point)
        rng.shuffle(order)
        before = evaluate(point)
        for key in order:
            step = 2 if point[key] < 2 else -2
            point[key] += step
            after = evaluate(point)
            effects[key].append((after - before) / (step / 3))
            before = after
    return {
        "response": "baseline mean real return", "seed": seed, "trajectories": trajectories,
        "ranges": ranges,
        "effects": {key: {"mu_star": fmean(map(abs, values)), "sigma": stdev(values)}
                    for key, values in effects.items()},
    }


def simulate_markets(seed: int, paths: int, annual_cost: float, drawdown_limit: float):
    rng = random.Random(seed)
    # Each alternative uses the same standard normals and event month as its baseline.
    draws = []
    for _ in range(paths):
        crash, weight = sample_stress(rng)
        month = rng.randrange(MONTHS)
        shocks = [tuple(rng.gauss(0, 1) for _ in range(4)) for _ in range(MONTHS)]
        draws.append((shocks, month if crash else None, weight))
    weights = [w for _, _, w in draws]
    mass = math.fsum(weights)

    def mean(values):
        return math.fsum(x * w for x, w in zip(values, weights, strict=True)) / mass

    def evaluate(s, cost=annual_cost, duration=6.0, severity=1.0):
        return [market_path(s, shocks, month, cost, duration, severity)
                for shocks, month, _ in draws]

    baseline = evaluate(BASE)
    results = {}
    for name, scenario in SCENARIOS.items():
        rows = baseline if name == "baseline" else evaluate(scenario)
        p05, tail = lower_tail([(r["real"], w) for r, w in zip(rows, weights)])
        results[name] = {
            "inputs": asdict(scenario),
            "means": {key: mean(r[key] for r in rows) for key in rows[0]},
            "real_p05": p05,
            "worst_5pct_mean_real_return": tail,
            "probability_real_loss": mean(r["real"] < 0 for r in rows),
            "probability_drawdown_breach": mean(r["max_drawdown"] > drawdown_limit for r in rows),
            "paired_real_change": mean(r["real"] - b["real"] for r, b in zip(rows, baseline)),
        }

    # One-factor sweeps keep model uncertainty separate from path randomness.
    sensitivity = {}
    ranges = {"cost": [0.0, annual_cost + 0.01], "duration": [3.0, 9.0], "severity": [0.5, 1.5]}
    for key, bounds in ranges.items():
        sensitivity[key] = []
        for value in bounds:
            rows = evaluate(BASE, **{key: value})
            sensitivity[key].append({
                "input": value, "mean_real": mean(r["real"] for r in rows),
                "probability_drawdown_breach": mean(r["max_drawdown"] > drawdown_limit for r in rows),
            })

    def mean_real(**params):
        return mean(row["real"] for row in evaluate(BASE, **params))

    return {
        "model": "synthetic-macro-v1", "seed": seed, "paths_per_scenario": paths,
        "months": MONTHS, "target_weights": WEIGHTS.copy(), "annual_cost": annual_cost,
        "drawdown_limit": drawdown_limit, "scenarios": results, "baseline_sensitivity": sensitivity,
        "morris": morris_screen(mean_real, ranges, seed + 1),
        "sampling": {
            "method": "paired common random numbers, self-normalized mixture importance sampling",
            "threshold": TAIL_THRESHOLD, "target_tail_mass": NormalDist().cdf(TAIL_THRESHOLD),
            "weighted_tail_mass": mean(month is not None for _, month, _ in draws),
            "proposal_event_count": sum(month is not None for _, month, _ in draws),
            "effective_sample_size": mass**2 / math.fsum(w * w for w in weights),
        },
        "validation": "SYNTHETIC_ONLY_NO_HISTORICAL_HOLDOUT",
    }
