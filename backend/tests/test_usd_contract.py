"""Exercise USD amounts across the public research contracts and demo data."""

import json
import unittest
from decimal import Decimal
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from jsonschema import Draft202012Validator
from referencing import Registry, Resource

from app.api.v1.endpoints import orders, positions, transactions
from app.core.security import require_researcher
from app.main import app
from app.market_data import normalize
from app.strategies.baseline import compute_all_signals


ROOT = Path(__file__).resolve().parents[2]


def load(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


class UsdContractTests(unittest.TestCase):
    def test_missing_and_foreign_units_fail_closed_on_read(self):
        with patch.dict(app.dependency_overrides, {require_researcher: lambda: {"sub": "demo"}}):
            with TestClient(app) as client:
                for path, store in (("transactions", transactions._transaction_store),
                                    ("orders", orders._order_store), ("positions", positions._position_store)):
                    for invalid in ({}, {"currency": "EUR"}):
                        with self.subTest(path=path, invalid=invalid), patch.dict(store, {"extra": invalid}):
                            response = client.get(f"/api/v1/{path}")
                            self.assertEqual(response.status_code, 503)
                            self.assertNotIn("data", response.json())

    def test_read_only_records_and_examples_require_usd_and_reconcile(self):
        common = load("schemas/common.schema.json")
        registry = Registry().with_resource(common["$id"], Resource.from_contents(common))
        samples = {
            "market-bar": load("examples/market-bars.sample.json"),
            "portfolio-snapshot": load("examples/portfolio-snapshot.sample.json"),
        }
        with patch.dict(app.dependency_overrides, {require_researcher: lambda: {"sub": "demo"}}):
            with TestClient(app) as client:
                for name in ("transaction", "order", "position"):
                    response = client.get(f"/api/v1/{name}s")
                    self.assertEqual(response.status_code, 200)
                    self.assertTrue(response.json()["illustrative"])
                    samples[name], = response.json()["data"]
        for name, sample in samples.items():
            with self.subTest(schema=name):
                schema = load(f"schemas/{name}.schema.json")
                validator = Draft202012Validator(schema, registry=registry)
                validator.validate(sample)
                key = "base_currency" if name == "portfolio-snapshot" else "currency"
                self.assertEqual(sample[key], "USD")
                self.assertFalse(validator.is_valid({**sample, key: "EUR"}))
                self.assertFalse(validator.is_valid({k: v for k, v in sample.items() if k != key}))
        txn, position = samples["transaction"], samples["position"]
        portfolio = samples["portfolio-snapshot"]
        holding, = portfolio["positions"]
        for item in (holding, position, samples["order"], samples["market-bar"]):
            self.assertEqual(item["instrument_id"], txn["instrument_id"])
        self.assertEqual(int(holding["quantity"]), position["shares_held"])
        self.assertEqual(holding["average_cost"], position["average_cost_per_share"])
        self.assertEqual(portfolio["cash_balance"], position["available_cash"])
        gross = txn["quantity"] * Decimal(txn["price"])
        self.assertEqual(gross, Decimal(txn["gross_amount"]))
        self.assertEqual(-gross - Decimal(txn["fees"]), Decimal(txn["net_cash_flow"]))

    def test_currency_survives_direct_signal_export(self):
        for prices in ([], [10] * 31, [1] * 30 + [10], [20] * 30 + [10]):
            result = compute_all_signals("INSTR-US-DEMO-001", prices)
            self.assertEqual(result["currency"], "USD")
            for family in ("trend", "mean_reversion"):
                self.assertEqual(result[family]["currency"], "USD")
                plan = result[family]["suggested_plan"]
                if plan:
                    self.assertEqual(plan["currency"], "USD")
                    costs = plan["estimated_costs"]
                    self.assertEqual(costs["currency"], "USD")
                    self.assertEqual(costs["cost_model_version"], "usd-synthetic-v1")
                    self.assertEqual(costs["amounts_cents"]["total"], 70)

    def test_market_feed_currency_is_the_quote_currency(self):
        rate = {"base": "EUR", "quote": "USD", "date": "2025-01-02", "rate": "1.05"}
        self.assertEqual(normalize("EURUSD", rate)[2], "1.05")
        with self.assertRaises(ValueError):
            normalize("EURUSD", {**rate, "quote": "GBP"})
        trade = {"price": "100", "time": 1700000000000, "id": 1}
        for mismatch in ({"currency": "EUR"}, {"symbol": "BTCEUR"}):
            with self.assertRaises(ValueError):
                normalize("BTCUSD", [{**trade, **mismatch}])
