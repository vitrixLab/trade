"""Run with python -m unittest discover -s docs/research/black-scholes-merton."""

import math
import unittest

from verify_reference import implied_vol, price


class ReferenceBoundaries(unittest.TestCase):
    def test_expiry_returns_payoff_but_has_no_implied_volatility(self):
        for side, spot, payoff in [(1, 100, 0), (1, 110, 10), (-1, 90, 10)]:
            inputs = (spot, 100, 0, -0.01, 0.02)
            self.assertEqual(price(side, *inputs, 0.2), payoff)
            with self.assertRaisesRegex(ValueError, "unidentifiable"):
                implied_vol(side, inputs, payoff)

    def test_exact_lower_bound_is_zero_volatility(self):
        self.assertEqual(implied_vol(-1, (110, 100, 1, 0, 0), 0), 0)
        for side in (-1, 1):
            for spot in (90, 110):
                inputs = (spot, 100, 1, -0.01, 0.02)
                lower = max(side * (spot * math.exp(-0.02) - 100 * math.exp(0.01)), 0)
                self.assertEqual(price(side, *inputs, 0), lower)
                self.assertEqual(implied_vol(side, inputs, lower), 0)

    def test_upper_bound_is_distinct_from_unbracketed_or_invalid_quote(self):
        for side, upper in [(1, 110), (-1, 100)]:
            inputs = (110, 100, 1, 0, 0)
            for quote, reason in [(upper, "Upper bound"), (upper - 1, "bracket"),
                                  (upper + 1, "no-arbitrage"), (-1, "no-arbitrage"),
                                  (math.nan, "finite"), (math.inf, "finite")]:
                with self.subTest(side=side, quote=quote), self.assertRaisesRegex(ValueError, reason):
                    implied_vol(side, inputs, quote)

    def test_invalid_contracts_and_volatility_fail_before_payoff(self):
        for index, invalid in [(0, 0), (1, 0), (2, -1), (3, math.nan), (4, math.inf)]:
            inputs = [100, 100, 0, 0, 0]
            inputs[index] = invalid
            with self.subTest(index=index):
                with self.assertRaises(ValueError):
                    price(1, *inputs, 0.2)
                with self.assertRaises(ValueError):
                    implied_vol(1, inputs, 0)
        for vol in (-0.2, math.nan, math.inf):
            with self.assertRaises(ValueError):
                price(1, 100, 100, 1, 0, 0, vol)
        with self.assertRaises(ValueError):
            price(0, 100, 100, 1, 0, 0, 0.2)
