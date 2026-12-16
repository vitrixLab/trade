"""Analytic checks and failure cases for the standalone synthetic research tool."""
import json
import math
import os
import random
import stat
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from statistics import NormalDist
from unittest.mock import patch

from tools import market_scenarios as market
from tools import research_portfolio_simulation as sim


class PrerequisiteTests(unittest.TestCase):
    def test_fault_labels_and_independent_observations(self):
        cases = sim.simulate_data_integrity(sim.Config())["cases"]
        self.assertEqual(cases["clean_point_in_time"]["injected_faults"], [])
        for name, case in cases.items():
            if name != "clean_point_in_time":
                self.assertEqual(len(case["injected_faults"]), 1)
                self.assertEqual(case["injected_faults"], case["detected_faults"])
        row = sim.Observation("A", 1, 5, math.nan)
        self.assertEqual(sim.detect_faults([row, row], {"A", "B"}, 4),
                         ["duplicate", "lookahead", "missing", "stale", "survivorship"])

    def test_broken_detector_stops_before_risk(self):
        with patch.object(sim, "detect_faults", return_value=[]), \
             patch.object(sim, "simulate_architecture_risk") as risk:
            result = sim.run_simulation(sim.Config())
        risk.assert_not_called()
        self.assertEqual(result["overall_status"], "BLOCKED")
        self.assertEqual(len(result["stages"]), 1)

    def test_failed_risk_stops_before_sampling(self):
        with patch.object(sim, "simulate_strategy_validation") as strategy, \
             patch.object(sim, "simulate_customer_value") as product:
            result = sim.run_simulation(sim.Config(max_leverage=0.5))
        strategy.assert_not_called()
        product.assert_not_called()
        self.assertEqual(len(result["execution_order"]), 2)
        self.assertEqual(result["blocked_by"], "P1_architecture_and_risk_controls")

    def test_odd_users_contribute_to_each_metric(self):
        with patch.object(sim.random.Random, "random", return_value=0.1) as draw:
            result = sim.simulate_customer_value(sim.Config(product_users=201))
        self.assertEqual(result["design"]["allocation"], {"control": 100, "variant": 101})
        self.assertEqual(draw.call_count, 3 * 201)


class MarketTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.run_data = market.simulate_markets(7, 120, 0.015, 0.20)
        cls.scenarios = cls.run_data["scenarios"]

    def test_paired_replay(self):
        self.assertEqual(self.run_data, market.simulate_markets(7, 120, 0.015, 0.20))
        self.assertNotEqual(self.run_data["scenarios"], market.simulate_markets(8, 120, 0.015, 0.20)["scenarios"])
        self.assertEqual(self.scenarios["baseline"]["paired_real_change"], 0)
        self.assertAlmostEqual(sum(market.WEIGHTS.values()), 1)
        self.assertEqual(len(market.WEIGHTS), 6)
        for row in self.scenarios.values():
            self.assertLess(row["means"]["net"], row["means"]["gross"])
            self.assertLessEqual(row["worst_5pct_mean_real_return"], row["real_p05"])
            self.assertAlmostEqual(row["paired_real_change"],
                                   row["means"]["real"] - self.scenarios["baseline"]["means"]["real"])

    def test_regime_transmission(self):
        s = self.scenarios
        base = s["baseline"]["means"]
        self.assertGreater(s["expansion"]["means"]["domestic_equity"], base["domestic_equity"])
        self.assertLess(s["recession"]["means"]["domestic_equity"], base["domestic_equity"])
        self.assertGreater(s["stagflation"]["means"]["inflation"], base["inflation"])
        self.assertGreater(s["stagflation"]["means"]["commodities"], base["commodities"])
        self.assertLess(s["funding_stress"]["means"]["corporate_credit"], base["corporate_credit"])
        rate = s["rate_shock"]["means"]
        self.assertAlmostEqual((1 + rate["government_bonds"]) / (1 + base["government_bonds"]),
                               math.exp(-6 * 0.04))
        fx = s["currency_shock"]["means"]
        self.assertAlmostEqual((1 + fx["foreign_equity"]) / (1 + base["foreign_equity"]),
                               math.exp(-0.25))
        self.assertEqual(fx["domestic_equity"], base["domestic_equity"])
        self.assertEqual(fx["cash"], base["cash"])

    def test_accounting_and_jump(self):
        shocks = [(0, 0, 0, 0)] * 12
        scenario = market.Scenario(trading_bps=0)
        base = market.market_path(scenario, shocks, None, 0.015)
        self.assertAlmostEqual((1 + base["net"]) / (1 + base["gross"]), math.exp(-0.015))
        self.assertAlmostEqual((1 + base["real"]) / (1 + base["net"]), math.exp(-0.02))
        self.assertAlmostEqual(base["cash"], math.exp(0.025) - 1)
        charged = market.market_path(market.BASE, shocks, None, 0.015)
        self.assertGreater(charged["turnover"], 0)
        self.assertLess(charged["net"], base["net"])
        crash = market.market_path(scenario, shocks, 5, 0.015)
        self.assertGreater(crash["max_drawdown"], base["max_drawdown"])
        self.assertLess(crash["real"], base["real"])

    def test_importance_weights_recover_known_tail_on_two_seeds(self):
        for seed in (17, 901):
            rng = random.Random(seed)
            draws = [market.sample_stress(rng) for _ in range(30_000)]
            self.assertGreater(sum(event for event, _ in draws), 5_000)
            mass = sum(w for _, w in draws)
            self.assertAlmostEqual(mass / len(draws), 1.0, delta=0.025)
            probability = sum(w for event, w in draws if event) / mass
            self.assertAlmostEqual(probability, NormalDist().cdf(-3), delta=0.00015)

    def test_fractional_tail_and_sensitivity(self):
        cutoff, tail = market.lower_tail([(-0.5, 2), (-0.1, 8), (0.2, 90)])
        self.assertEqual(cutoff, -0.1)
        self.assertAlmostEqual(tail, -0.26)
        sweep = self.run_data["baseline_sensitivity"]
        self.assertEqual(set(sweep), {"duration", "severity", "cost"})
        for key in ("cost", "severity"):
            self.assertGreater(sweep[key][0]["mean_real"], sweep[key][1]["mean_real"])
        self.assertNotEqual(sweep["duration"][0]["mean_real"], sweep["duration"][1]["mean_real"])

    def test_morris_recovers_known_normalized_effects(self):
        screen = market.morris_screen(lambda x, y: 2 * x - 3 * y,
                                      {"x": [0, 10], "y": [1, 3]}, 3)
        self.assertAlmostEqual(screen["effects"]["x"]["mu_star"], 20)
        self.assertAlmostEqual(screen["effects"]["y"]["mu_star"], 6)
        self.assertAlmostEqual(screen["effects"]["x"]["sigma"], 0)
        self.assertEqual(self.run_data["morris"]["ranges"]["duration"], [3, 9])


class ReportTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "result.json"
        self.command = [sys.executable, "-B", "-m", "tools.research_portfolio_simulation",
                        "--paths", "100", "--observations", "20", "--users", "201",
                        "--output", str(self.path)]

    def test_cli_replay_and_metadata(self):
        subprocess.run(self.command, check=True)
        payload = self.path.read_bytes()
        subprocess.run(self.command, check=True)
        self.assertEqual(payload, self.path.read_bytes())
        result = json.loads(payload)
        self.assertEqual(result["config"]["product_users"], 201)
        self.assertEqual(result["stages"][2]["markets"]["seed"], result["config"]["seed"] + 3)
        self.assertEqual(len(result["source_sha256"]), 2)
        self.assertEqual(list(self.path.parent.iterdir()), [self.path])

    def test_blocked_or_invalid_generation_preserves_file(self):
        self.path.write_bytes(b"old")
        for option in (["--max-leverage", "0.5"], ["--annual-cost", "nan"]):
            failed = subprocess.run(self.command + option, capture_output=True)
            self.assertNotEqual(failed.returncode, 0)
            self.assertEqual(self.path.read_bytes(), b"old")
            self.assertEqual(list(self.path.parent.iterdir()), [self.path])

    def test_sync_and_replace_failures_clean_up(self):
        self.path.write_bytes(b"old")
        for operation in ("fsync", "replace"):
            with patch.object(os, operation, side_effect=OSError("injected")), self.assertRaises(OSError):
                sim.write_report(self.path, "new")
            self.assertEqual(self.path.read_bytes(), b"old")
            self.assertEqual(list(self.path.parent.iterdir()), [self.path])

    @unittest.skipUnless(os.name == "posix", "POSIX mode bits")
    def test_new_file_umask_and_replacement_mode(self):
        previous = os.umask(0o027)
        try:
            sim.write_report(self.path, "first")
            self.assertEqual(stat.S_IMODE(self.path.stat().st_mode), 0o640)
            self.path.chmod(0o660)
            sim.write_report(self.path, "second")
            self.assertEqual(stat.S_IMODE(self.path.stat().st_mode), 0o660)
        finally:
            os.umask(previous)


if __name__ == "__main__":
    unittest.main()
