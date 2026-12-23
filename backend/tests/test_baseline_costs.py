import unittest
from dataclasses import replace
from unittest.mock import patch

from app.strategies.baseline import MeanReversionSignal, TrendFollowingSignal
from app.strategies.cost_model import DEFAULT_COST_MODEL


class BaselineOrderCostTests(unittest.TestCase):
    def test_both_strategies_cost_the_full_buy_and_sell_orders(self):
        cases = [
            (TrendFollowingSignal(), 99, "BUY", 0.0, 7.0),
            (TrendFollowingSignal(), 101, "SELL", 0.0, 7.0),
            (MeanReversionSignal(), 101, "BUY", 0.0, 7.0),
            (MeanReversionSignal(), 99, "SELL", 0.0, 7.0),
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
                self.assertEqual(costs["commission"], 0.0)
                self.assertEqual(costs["exchange_fee"], 0.0)
                self.assertEqual(costs["spread"], 5.0)
                self.assertEqual(costs["slippage"], 2.0)
                self.assertEqual(costs["tax"], tax)
                self.assertEqual(costs["total"], total)

    def test_sell_cost_uses_the_price_quoted_in_the_plan(self):
        cases = [(TrendFollowingSignal(), 101), (MeanReversionSignal(), 99)]
        for strategy, prior_price in cases:
            with self.subTest(strategy=type(strategy).__name__):
                signal = strategy.compute("EXAMPLE", [prior_price] * 30 + [100.0951])
                self.assertEqual(signal.side, "SELL")
                self.assertEqual(signal.price, 100.0951)
                self.assertEqual(signal.suggested_plan["price"], "100.10")
                self.assertEqual(signal.suggested_plan["estimated_costs"]["total"], 7.01)

    def test_hold_has_no_proposed_order_or_transaction_cost(self):
        for strategy in (TrendFollowingSignal(), MeanReversionSignal()):
            with self.subTest(strategy=type(strategy).__name__), patch.object(
                type(DEFAULT_COST_MODEL), "compute_costs"
            ) as compute_costs:
                signal = strategy.compute("EXAMPLE", [100] * 31)
                self.assertEqual(signal.side, "HOLD")
                self.assertIsNone(signal.suggested_plan)
                compute_costs.assert_not_called()

    def test_small_order_does_not_inherit_a_legacy_minimum(self):
        for buy in (True, False):
            costs = DEFAULT_COST_MODEL.compute_costs(100, is_buy=buy)
            self.assertEqual(costs["currency"], "USD")
            self.assertEqual(costs["total"], 0.07)
            self.assertFalse(costs["min_commission_applied"])

    def test_both_strategies_respect_explicit_custom_minimum_and_sell_tax(self):
        model = replace(DEFAULT_COST_MODEL, commission_rate=0.0001, min_commission=1.0,
                        tax_rate=0.0002, version="test-only")
        for strategy in (TrendFollowingSignal(), MeanReversionSignal()):
            for prior in (49, 51):
                plan = strategy.compute("EXAMPLE", [prior] * 30 + [50], cost_model=model).suggested_plan
                costs = plan["estimated_costs"]
                self.assertEqual(costs["commission"], 1.0)
                self.assertTrue(costs["min_commission_applied"])
                self.assertEqual(costs["total"], 4.50 if plan["side"] == "BUY" else 5.50)
