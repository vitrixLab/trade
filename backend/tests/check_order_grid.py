"""Exhaustive author check for the default 100-unit strategy schedule."""

from decimal import Decimal

from app.strategies.baseline import MeanReversionSignal, TrendFollowingSignal


def check():
    keys = ("commission", "exchange_fee", "spread", "slippage", "tax", "total")
    for n in range(1, 100001):
        # n cents per unit gives exactly n currency units for 100 units.
        for strategy, direction in ((TrendFollowingSignal(), 1), (MeanReversionSignal(), -1)):
            for side, sign in (("BUY", -1), ("SELL", 1)):
                # Exactly representable prior prices force a crossover on the last tick.
                prior = 1 / 256 if direction * sign < 0 else 1001
                plan = strategy.compute("SYN", [prior] * 30 + [n / 100]).suggested_plan
                costs = plan["estimated_costs"]
                bps = (0, 0, 5, 2, 0)
                cents = [(n * rate + 50) // 100 for rate in bps]
                assert plan["currency"] == costs["currency"] == "USD"
                assert costs["amounts_cents"] == dict(zip(keys, cents + [sum(cents)]))
                actual = [Decimal(str(costs[key])) * 100 for key in keys]
                if plan["side"] != side or actual != cents + [sum(cents)]:
                    raise AssertionError((n, type(strategy).__name__, side, plan, cents))
    print("400000 proposals passed")


if __name__ == "__main__":
    check()
