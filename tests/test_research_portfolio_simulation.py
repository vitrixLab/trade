import unittest

from tools.research_portfolio_simulation import Config, run_simulation, simulate_customer_value


class PortfolioSimulationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.result = run_simulation(Config(seed=17, paths=250, observations=40, product_users=500))

    def test_execution_order_is_preserved(self):
        self.assertEqual(
            self.result["execution_order"],
            [
                "evidence_and_data_integrity",
                "architecture_and_risk_controls",
                "empirical_strategy_validation",
                "product_differentiation_and_customer_value",
            ],
        )
        self.assertTrue(self.result["stage_order_enforced"])

    def test_integrity_gate_detects_injected_faults(self):
        integrity = self.result["stages"][0]
        self.assertTrue(integrity["all_gates_pass"])
        for name, case in integrity["cases"].items():
            self.assertEqual(case["admitted"], case["expected_admission"], name)

    def test_injected_faults_match_the_fixture(self):
        cases = self.result["stages"][0]["cases"]
        self.assertEqual(cases["clean_point_in_time"]["injected_faults"], [])
        for fault in ("lookahead", "duplicate", "stale", "missing", "survivorship"):
            name = next(key for key in cases if key.startswith(fault + "_"))
            self.assertEqual(cases[name]["injected_faults"], [fault])

    def test_customer_allocation_uses_every_user(self):
        for users in (200, 201):
            product = simulate_customer_value(Config(product_users=users))
            sizes = {"control": 100, "variant": users - 100}
            self.assertEqual(product["design"]["allocation"], sizes)
            for arm, size in sizes.items():
                for rate in product["observed_synthetic_rates"][arm].values():
                    self.assertAlmostEqual(rate * size, round(rate * size))

    def test_risk_controls_block_unsafe_scenarios(self):
        risk = self.result["stages"][1]
        self.assertTrue(risk["all_control_tests_pass"])
        self.assertTrue(risk["scenarios"][0]["permitted_for_research_evaluation"])
        self.assertTrue(all(not x["permitted_for_research_evaluation"] for x in risk["scenarios"][1:]))

    def test_strategy_results_are_explicitly_synthetic(self):
        strategy = self.result["stages"][2]
        self.assertEqual(strategy["empirical_validation_status"], "NOT_PERFORMED_NO_HISTORICAL_DATA")
        self.assertEqual(strategy["simulation"]["paths"], 250)

    def test_customer_experiment_is_not_claimed_as_real(self):
        product = self.result["stages"][3]
        self.assertEqual(product["experiment_status"], "SIMULATED_DESIGN_ONLY_NOT_CUSTOMER_EVIDENCE")
        self.assertEqual(product["design"]["users"], 500)


if __name__ == "__main__":
    unittest.main()
