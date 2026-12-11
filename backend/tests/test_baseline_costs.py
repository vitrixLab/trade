import unittest

from app.strategies.baseline import MeanReversionSignal, TrendFollowingSignal
from app.strategies.cost_model import DEFAULT_COST_MODEL


class BaselineOrderCostTests(unittest.TestCase):
    def test_both_strategies_cost_the_full_buy_and_sell_orders(self):
        cases = [
            (TrendFollowingSignal(), 99, "BUY", 0.0, 33.0),
            (TrendFollowingSignal(), 101, "SELL", 60.0, 93.0),
            (MeanReversionSignal(), 101, "BUY", 0.0, 33.0),
            (MeanReversionSignal(), 99, "SELL", 60.0, 93.0),
        ]
        for strategy, prior_price, side, tax, total in cases:
            with self.subTest(strategy=type(strategy).__name__, side=side):
                signal = strategy.compute("EXAMPLE", [prior_price] * 30 + [100])
                self.assertEqual(signal.side, side)
                plan = signal.suggested_plan
                self.assertIsNotNone(plan)
                self.assertEqual(plan["side"], side)
                self.assertEqual(plan["quantity"], 100)
                self.assertEqual(plan["price"], "100.00")
                costs = plan["estimated_costs"]
                self.assertEqual(costs["commission"], 25.0)
                self.assertEqual(costs["exchange_fee"], 1.0)
                self.assertEqual(costs["spread"], 5.0)
                self.assertEqual(costs["slippage"], 2.0)
                self.assertEqual(costs["tax"], tax)
                self.assertEqual(costs["total"], total)

    def test_hold_has_no_proposed_order(self):
        for strategy in (TrendFollowingSignal(), MeanReversionSignal()):
            with self.subTest(strategy=type(strategy).__name__):
                signal = strategy.compute("EXAMPLE", [100] * 31)
                self.assertEqual(signal.side, "HOLD")
                self.assertIsNone(signal.suggested_plan)

    def test_single_unit_buy_still_uses_minimum_commission(self):
        costs = DEFAULT_COST_MODEL.compute_costs(100, is_buy=True)
        self.assertEqual(costs["commission"], 20.0)
        self.assertEqual(costs["total"], 20.08)
