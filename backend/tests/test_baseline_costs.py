import unittest
from unittest.mock import patch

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

    def test_sell_cost_uses_the_price_quoted_in_the_plan(self):
        cases = [(TrendFollowingSignal(), 101), (MeanReversionSignal(), 99)]
        for strategy, prior_price in cases:
            with self.subTest(strategy=type(strategy).__name__):
                signal = strategy.compute("EXAMPLE", [prior_price] * 30 + [100.0051])
                self.assertEqual(signal.side, "SELL")
                self.assertEqual(signal.price, 100.0051)
                self.assertEqual(signal.suggested_plan["price"], "100.01")
                self.assertEqual(signal.suggested_plan["estimated_costs"]["total"], 93.01)

    def test_hold_has_no_proposed_order_or_transaction_cost(self):
        for strategy in (TrendFollowingSignal(), MeanReversionSignal()):
            with self.subTest(strategy=type(strategy).__name__), patch.object(
                type(DEFAULT_COST_MODEL), "compute_costs"
            ) as compute_costs:
                signal = strategy.compute("EXAMPLE", [100] * 31)
                self.assertEqual(signal.side, "HOLD")
                self.assertIsNone(signal.suggested_plan)
                compute_costs.assert_not_called()

    def test_single_unit_buy_still_uses_minimum_commission(self):
        costs = DEFAULT_COST_MODEL.compute_costs(100, is_buy=True)
        self.assertEqual(costs["commission"], 20.0)
        self.assertEqual(costs["total"], 20.08)

    def test_both_strategies_apply_minimum_commission_to_low_notional_orders(self):
        cases = [
            (TrendFollowingSignal(), 49, "BUY", 0.0, 24.0),
            (TrendFollowingSignal(), 51, "SELL", 30.0, 54.0),
            (MeanReversionSignal(), 51, "BUY", 0.0, 24.0),
            (MeanReversionSignal(), 49, "SELL", 30.0, 54.0),
        ]
        for strategy, prior_price, side, tax, total in cases:
            with self.subTest(strategy=type(strategy).__name__, side=side):
                signal = strategy.compute("EXAMPLE", [prior_price] * 30 + [50])
                self.assertEqual(signal.side, side)
                plan = signal.suggested_plan
                self.assertIsNotNone(plan)
                self.assertEqual(plan["side"], side)
                self.assertEqual(plan["quantity"], 100)
                self.assertEqual(plan["price"], "50.00")

                # At 5,000 notional, the 0.25% commission is 12.50 before the minimum.
                costs = plan["estimated_costs"]
                self.assertEqual(costs["commission"], 20.0)
                self.assertEqual(costs["exchange_fee"], 0.50)
                self.assertEqual(costs["spread"], 2.50)
                self.assertEqual(costs["slippage"], 1.00)
                self.assertEqual(costs["tax"], tax)
                self.assertEqual(costs["total"], total)
