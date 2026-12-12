"""Reproduce the synthetic European reference cases and hedge ledger offline."""

import csv
from math import exp, isfinite, log, sqrt
from pathlib import Path
from statistics import NormalDist

ROOT = Path(__file__).resolve().parent
N = NormalDist().cdf


def rows(name):
    with (ROOT / name).open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))


def discounted_terms(side, spot, strike, years, rate, carry):
    if side not in (-1, 1):
        raise ValueError("Use +1 for a call or -1 for a put")
    if not all(map(isfinite, (spot, strike, years, rate, carry))):
        raise ValueError("Contract inputs must be finite")
    if spot <= 0 or strike <= 0 or years < 0:
        raise ValueError("Spot and strike must be positive and years nonnegative")
    try:
        asset = spot * exp(-carry * years)
        cash = strike * exp(-rate * years)
    except OverflowError as exc:
        raise ValueError("Discount factors exceed numerical range") from exc
    if not (0 < asset < float("inf") and 0 < cash < float("inf")):
        raise ValueError("Discounted terms outside numerical range")
    return asset, cash


def price(side, spot, strike, years, rate, carry, vol):
    if not isfinite(vol) or vol < 0:
        raise ValueError("Volatility must be finite and nonnegative")
    asset, cash = discounted_terms(side, spot, strike, years, rate, carry)
    width = vol * sqrt(years)
    if width == 0:
        return max(side * (asset - cash), 0.0)
    if not isfinite(width):
        raise ValueError("Total volatility outside numerical range")
    d = (log(asset) - log(cash)) / width + width / 2
    return side * (asset * N(side * d) - cash * N(side * (d - width)))


def implied_vol(side, inputs, target):
    asset, cash = discounted_terms(side, *inputs)
    if not isfinite(target):
        raise ValueError("Quote must be finite")
    if inputs[2] == 0:
        raise ValueError("Implied volatility is unidentifiable at expiry")
    lower = max(side * (asset - cash), 0.0)
    upper = asset if side == 1 else cash
    if not lower <= target <= upper:
        raise ValueError("Quote outside no-arbitrage bounds")
    if target == upper:
        raise ValueError("Upper bound has no finite implied volatility")
    if target == lower:
        return 0.0
    lo, hi = 0.0, 3.0
    if target > price(side, *inputs, hi):
        raise ValueError(f"Valid quote {target} outside the reference volatility bracket")
    for _ in range(100):
        mid = (lo + hi) / 2
        if price(side, *inputs, mid) < target:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def check_contracts(check):
    cases = rows("european-reference.csv")
    if [r["case_id"] for r in cases] != ["ATM", "DIV", "NEG", "OPEN", "RESET"]:
        raise ValueError("Expected the five documented cases in order")
    fields = ("spot", "strike", "years", "rate", "yield_continuous", "volatility")
    for row in cases:
        case = row.pop("case_id")
        ref = {k: float(v) for k, v in row.items()}
        inputs = [ref[k] for k in fields]
        s, k, t, r, q, v = inputs
        parity = s * exp(-q * t) - k * exp(-r * t)
        check(case, "parity", ref["call"] - ref["put"] - parity)
        for side, label in ((1, "call"), (-1, "put")):
            name = f"{case} {label}"
            target = ref[label]
            p = price(side, *inputs)
            check(name, "price", target - p)
            pde = (
                ref[label + "_theta"] + (r - q) * s * ref[label + "_delta"]
                + 0.5 * v**2 * s**2 * ref["gamma"] - r * target
            )
            check(name, "PDE", pde, 1e-7)
            bumps = {0: label + "_delta", 2: label + "_theta", 3: label + "_rho", 5: "vega"}
            for index, greek in bumps.items():
                up, down = inputs.copy(), inputs.copy()
                step = s * 1e-4 if index == 0 else 1e-5
                up[index] += step
                down[index] -= step
                a, b = price(side, *up), price(side, *down)
                slope = (a - b) / (2 * step)
                if index == 2:
                    slope = -slope  # Calendar theta reverses the time-to-expiry bump.
                check(name, greek, slope - ref[greek], 1e-5)
                if index == 0:
                    check(name, "gamma", (a + b - 2 * p) / step**2 - ref["gamma"], 1e-5)
            vol = implied_vol(side, inputs[:-1], target)
            check(name, "IV", vol - v)
            check(name, "repricing", price(side, *inputs[:-1], vol) - target)


def check_hedge(check):
    ledger = rows("hedge-ledger.csv")
    path = [(0, 100), (0.25, 105), (0.5, 97)]
    cash = shares = 0.0
    for row, (elapsed, spot) in zip(ledger, path, strict=True):
        years = 0.5 - elapsed
        option = -price(1, spot, 100, years, 0, 0, 0.2) if elapsed == 0 else 0
        if years:
            target = -N((log(spot / 100) + 0.02 * years) / (0.2 * sqrt(years)))
        else:
            option = max(spot - 100, 0)
            target = 0.0
        trade = target - shares
        shares = target
        stock = -trade * spot
        fees = 0.01 * abs(trade) + (0.01 if elapsed == 0 else 0)
        cash += option + stock - fees
        expected = dict(
            years_elapsed=elapsed, spot=spot, call_cash=option, shares_after=shares,
            share_change=trade, stock_cash=stock, fees=fees, cash_after=cash,
        )
        for field, value in expected.items():
            check(f"t={elapsed} {field}", "ledger", float(row[field]) - value)
    print(f"Final cash USD {cash:.10f}, shares {shares:g}")


def main():
    worst = {}

    def check(case, metric, error, tolerance=1e-8):
        if not isfinite(error) or abs(error) > tolerance:
            raise ValueError(f"{case} {metric} error {error} exceeds {tolerance}")
        worst[metric] = max(worst.get(metric, (0, "")), (abs(error), case))

    check_contracts(check)
    check_hedge(check)
    for metric, (error, case) in sorted(worst.items()):
        print(f"{metric:12} {error:.3g}  {case}")


if __name__ == "__main__":
    main()
