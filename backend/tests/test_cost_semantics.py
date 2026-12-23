"""Regression checks for cost rounding, provenance and rate semantics."""

from sqlalchemy.pool import NullPool
import tempfile
import unittest
from dataclasses import replace
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, insert, select
from sqlalchemy.orm import sessionmaker

from app.core.security import require_researcher
from app.db.research import research_records
from app.db.session import get_db
from app.main import app
from app.schemas.ai_research import EstimatedCosts, SignalRequest, SignalResponse
from app.strategies.baseline import MeanReversionSignal, TrendFollowingSignal, compute_all_signals
from app.strategies.cost_model import (
    COST_MODEL_VERSION,
    DEFAULT_COST_MODEL,
    LEGACY_COST_MODEL_VERSION,
    resolve_cost_model_version,
)


CENT = Decimal("0.01")
RATE = Decimal("0.000001")


def quantize_amount(value):
    return Decimal(str(value)).quantize(CENT, rounding=ROUND_HALF_UP)


def quantize_rate(value):
    return Decimal(str(value)).quantize(RATE, rounding=ROUND_HALF_UP)


def schedule_oracle(notional, is_buy):
    """Recompute the documented schedule without using compute_costs output."""
    model = DEFAULT_COST_MODEL
    commission_due = model.commission_rate * notional
    commission = quantize_amount(max(commission_due, model.min_commission))
    exchange_fee = quantize_amount(model.exchange_fee_rate * notional)
    spread = quantize_amount(model.spread_bps / 10000 * notional)
    slippage = quantize_amount(model.slippage_bps / 10000 * notional)
    tax = quantize_amount(model.tax_rate * notional if not is_buy else 0.0)
    total = (commission + exchange_fee + spread + slippage + tax).quantize(CENT)
    effective_rate = quantize_rate(total / Decimal(str(notional)))

    schedule_rate = quantize_rate(
        model.commission_rate
        + model.exchange_fee_rate
        + model.spread_bps / 10000
        + model.slippage_bps / 10000
        + (model.tax_rate if not is_buy else 0.0)
    )

    return {
        "currency": "USD",
        "commission": float(commission),
        "exchange_fee": float(exchange_fee),
        "spread": float(spread),
        "slippage": float(slippage),
        "tax": float(tax),
        "total": float(total),
        "total_rate": float(schedule_rate),
        "effective_rate": float(effective_rate),
        "min_commission_applied": (
            Decimal(str(model.min_commission)) > Decimal(str(commission_due))
        ),
        "cost_model_version": COST_MODEL_VERSION,
    }


class CostSemanticsTests(unittest.TestCase):
    def test_signal_request_bounds_and_timeline(self):
        args = dict(instrument_id="SYN", strategy_family="trend")
        first, second = "2026-01-01T00:00:00Z", "2026-01-02T00:00:00Z"
        SignalRequest(**args, prices=[1, 2], timestamps=[first, second])
        for times in ([first], [second, first], [first, first], ["2026-01-01", second]):
            with self.assertRaises(ValueError):
                SignalRequest(**args, prices=[1, 2], timestamps=times)
        with self.assertRaises(ValueError):
            SignalRequest(**args, prices=[1] * 10001)

    def test_replay_uses_last_observation_or_unknown_time(self):
        for times in (None, ["2026-01-03T00:00:00Z"] * 31):
            args = ("INSTR-US-DEMO-001", [1] * 30 + [2], times)
            signals = compute_all_signals(*args)
            self.assertEqual(signals, compute_all_signals(*args))
            expected = times[-1] if times else None
            self.assertEqual(signals["timestamp"], expected)
            for family in ("trend", "mean_reversion"):
                self.assertEqual(signals[family]["timestamp"], expected)
                self.assertEqual(signals[family]["suggested_plan"]["timestamp"], expected)

    def test_independent_schedule_oracle_matches_every_field(self):
        notionals = [
            1.0,
            7.0,
            8.0,
            7999.99,
            8000.0,
            8000.01,
            8150.0,
            10000.0,
            100001.0,
        ]
        notionals += list(range(1, 2001))
        for notional in notionals:
            for is_buy in (True, False):
                with self.subTest(notional=notional, is_buy=is_buy):
                    self.assertEqual(
                        DEFAULT_COST_MODEL.compute_costs(notional, is_buy=is_buy),
                        schedule_oracle(notional, is_buy),
                    )

    def test_non_positive_notional_is_rejected(self):
        for notional in (0, -1000):
            with self.subTest(notional=notional):
                with self.assertRaises(ValueError):
                    DEFAULT_COST_MODEL.compute_costs(notional)

    def test_legacy_instruments_are_rejected_before_strategy_dispatch(self):
        for prices in ([], [10] * 31, [1] * 30 + [10], [20] * 30 + [10]):
            for strategy in (TrendFollowingSignal(), MeanReversionSignal()):
                with self.assertRaises(ValueError):
                    strategy.compute("INSTR-PSE-MER-001", prices)

    def test_cost_schema_normalizes_legacy_versions(self):
        base = {
            "commission": 20.0,
            "exchange_fee": 0.0,
            "spread": 0.01,
            "slippage": 0.0,
            "tax": 0.0,
            "total": 20.01,
            "total_rate": 0.0033,
        }
        for version in (None, "", 7):
            with self.subTest(version=version):
                costs = EstimatedCosts.model_validate(
                    {**base, "cost_model_version": version}
                )
                self.assertEqual(
                    costs.cost_model_version, LEGACY_COST_MODEL_VERSION
                )
                self.assertIsNone(costs.effective_rate)
                self.assertIsNone(costs.min_commission_applied)
        legacy = EstimatedCosts.model_validate(base)
        self.assertEqual(
            legacy.cost_model_version, LEGACY_COST_MODEL_VERSION
        )
        current = EstimatedCosts.model_validate({
            **base,
            "cost_model_version": COST_MODEL_VERSION,
            "effective_rate": 2.001,
            "min_commission_applied": True,
        })
        self.assertEqual(current.cost_model_version, COST_MODEL_VERSION)
        self.assertEqual(current.effective_rate, 2.001)
        self.assertTrue(current.min_commission_applied)

    def test_signal_response_normalizes_top_level_version(self):
        base = {
            "signal_id": "SIG-LEGACY",
            "instrument_id": "EXAMPLE",
            "side": "HOLD",
            "strength": 0.0,
            "reasoning": "legacy record",
            "evidence_classification": "HYPOTHESIS",
            "generated_at": "2026-12-12T00:00:00Z",
        }
        for version in (None, "", 7):
            with self.subTest(version=version):
                record = SignalResponse.model_validate(
                    {**base, "cost_model_version": version}
                )
                self.assertEqual(
                    record.cost_model_version, LEGACY_COST_MODEL_VERSION
                )
        self.assertEqual(
            SignalResponse.model_validate(base).cost_model_version,
            LEGACY_COST_MODEL_VERSION,
        )

    def test_schedule_rate_excludes_minimum_commission(self):
        model = replace(DEFAULT_COST_MODEL, commission_rate=0.001,
                        min_commission=1.0, version="test-minimum")
        for notional, expected_total, applied in [
            (100, 1.07, True), (999.99, 1.70, True), (1000, 1.70, False),
            (1000.01, 1.70, False), (1005, 1.71, False),
        ]:
            costs = model.compute_costs(notional)
            self.assertEqual(costs["total"], expected_total)
            self.assertEqual(costs["total_rate"], 0.0017)
            self.assertEqual(costs["effective_rate"], round(expected_total / notional, 6))
            self.assertEqual(costs["min_commission_applied"], applied)

    def test_effective_rate_tracks_total_when_minimum_does_not_apply(self):
        cases = [(True, 7.0, 0.0007), (False, 7.0, 0.0007)]
        for is_buy, expected_total, expected_rate in cases:
            with self.subTest(is_buy=is_buy):
                costs = DEFAULT_COST_MODEL.compute_costs(10000, is_buy=is_buy)
                self.assertEqual(costs["total"], expected_total)
                self.assertEqual(costs["total_rate"], expected_rate)
                self.assertEqual(costs["effective_rate"], expected_rate)
                self.assertFalse(costs["min_commission_applied"])

    def test_missing_cost_model_version_resolves_to_legacy(self):
        legacy_payloads = [
            None,
            {},
            {"cost_model_version": None},
            {"cost_model_version": ""},
            {"cost_model_version": 7},
        ]
        for payload in legacy_payloads:
            with self.subTest(payload=payload):
                self.assertEqual(
                    resolve_cost_model_version(payload), LEGACY_COST_MODEL_VERSION
                )
        self.assertEqual(
            resolve_cost_model_version({"cost_model_version": COST_MODEL_VERSION}),
            COST_MODEL_VERSION,
        )

    def test_baseline_plans_report_cost_model_version(self):
        cases = [
            (TrendFollowingSignal(), 99),
            (MeanReversionSignal(), 101),
        ]
        for strategy, prior_price in cases:
            with self.subTest(strategy=type(strategy).__name__):
                signal = strategy.compute("EXAMPLE", [prior_price] * 30 + [100])
                self.assertEqual(signal.side, "BUY")
                costs = signal.suggested_plan["estimated_costs"]
                self.assertEqual(costs["cost_model_version"], COST_MODEL_VERSION)
                self.assertEqual(
                    costs["total"],
                    float(
                        sum(
                            quantize_amount(costs[k])
                            for k in (
                                "commission",
                                "exchange_fee",
                                "spread",
                                "slippage",
                                "tax",
                            )
                        ).quantize(CENT)
                    ),
                )


class CostProvenancePersistenceTests(unittest.TestCase):
    def test_persisted_legacy_payloads_adapt_through_the_response_schema(self):
        versions = [None, "", 7, "missing"]
        now = datetime.now(timezone.utc)
        with tempfile.TemporaryDirectory() as tmp:
            url = "sqlite:///" + str(Path(tmp) / "legacy.sqlite")
            engine = create_engine(url)
            research_records.create(engine)
            with engine.begin() as db:
                for index, version in enumerate(versions):
                    payload = {
                        "signal_id": f"SIG-LEGACY-{index}",
                        "instrument_id": "EXAMPLE",
                        "side": "BUY",
                        "strength": 0.5,
                        "reasoning": "legacy record",
                        "evidence_classification": "HYPOTHESIS",
                        "suggested_plan": {
                            "instrument_id": "EXAMPLE",
                            "side": "BUY",
                            "quantity": 100,
                            "price": "100.00",
                            "timestamp": "2026-12-12T00:00:00Z",
                            "thesis": "legacy",
                            "evidence": "legacy",
                            "human_approval": False,
                            "estimated_costs": {
                                "commission": 20.0,
                                "exchange_fee": 0.01,
                                "spread": 0.05,
                                "slippage": 0.02,
                                "tax": 0.0,
                                "total": 20.08,
                                "total_rate": 0.0033,
                            },
                        },
                        "human_review_required": True,
                        "generated_at": "2026-12-12T00:00:00Z",
                        "strategy_family": "trend",
                    }
                    if version != "missing":
                        payload["cost_model_version"] = version
                    db.execute(
                        insert(research_records).values(
                            record_id=f"legacy-{index}",
                            kind="signal",
                            submitted_by="reviewer",
                            created_at=now,
                            payload=payload,
                        )
                    )
            engine.dispose()

            reopened = create_engine(url)
            try:
                with reopened.connect() as db:
                    payloads = list(
                        db.execute(select(research_records.c.payload)).scalars()
                    )
                records = [SignalResponse.model_validate(p) for p in payloads]
                self.assertEqual(len(records), len(versions))
                for record in records:
                    self.assertEqual(
                        record.cost_model_version, LEGACY_COST_MODEL_VERSION
                    )
                    costs = record.suggested_plan.estimated_costs
                    self.assertEqual(
                        costs.cost_model_version, LEGACY_COST_MODEL_VERSION
                    )
                    self.assertIsNone(record.currency)
                    self.assertIsNone(record.suggested_plan.currency)
                    self.assertIsNone(costs.currency)
                    self.assertIsNone(costs.effective_rate)
                    self.assertIsNone(costs.min_commission_applied)
            finally:
                reopened.dispose()

    def test_quote_validation_and_fallback_before_persistence(self):
        with tempfile.TemporaryDirectory() as tmp:
            url = "sqlite:///" + str(Path(tmp) / "quotes.sqlite")
            engine = create_engine(url)
            research_records.create(engine)
            session = sessionmaker(engine)

            def database():
                with session() as db:
                    yield db

            try:
                with patch.dict(app.dependency_overrides, {
                    get_db: database,
                    require_researcher: lambda: {"sub": "reviewer"},
                }), TestClient(app) as client:
                    def submit(family, price, prior=2, instrument="EXAMPLE"):
                        return client.post("/api/v1/ai/signal", json={
                            "instrument_id": instrument, "strategy_family": family,
                            "prices": [prior] * 30 + [price],
                        })

                    for family in ("trend", "mean_reversion", "unsupported"):
                        for price in (0, 0.001):
                            self.assertEqual(submit(family, price).status_code, 422)
                    with engine.connect() as db:
                        self.assertEqual(db.execute(select(research_records)).all(), [])
                    for currency in ("EUR", "PHP", "", None):
                        response = client.post("/api/v1/ai/signal", json={
                            "instrument_id": "SYN", "strategy_family": "trend",
                            "currency": currency, "prices": [1] * 30 + [10],
                        })
                        self.assertEqual(response.status_code, 422)
                    for instrument in ("INSTR-PSE-MER-001", "XAUUSD", "EURUSD", "BTCUSD", "ETHUSD", "UNKNOWN"):
                        self.assertEqual(submit("trend", 2.30, instrument=instrument).status_code, 422)
                    for prior in (0, -1, 1e308, "NaN", "Infinity", "-Infinity"):
                        self.assertEqual(submit("trend", 2.30, prior).status_code, 422)
                    with engine.connect() as db:
                        self.assertEqual(db.execute(select(research_records)).all(), [])
                    for prior in (1 / 256, 0.001):
                        for family, side, total in (("trend", "BUY", 0.17),
                                                    ("mean_reversion", "SELL", 0.17)):
                            instrument = "INSTR-US-DEMO-001" if prior == 1 / 256 else "SYN"
                            response = submit(family, 2.30, prior, instrument)
                            self.assertEqual(response.status_code, 200)
                            plan = response.json()["suggested_plan"]
                            self.assertEqual(plan["instrument_id"], instrument)
                            self.assertEqual((plan["side"], plan["price"]), (side, "2.30"))
                            self.assertEqual(plan["estimated_costs"]["total"], total)
                    fallback = submit("unsupported", 1).json()
                    self.assertEqual(fallback["side"], "HOLD")
                    self.assertIsNone(fallback["suggested_plan"])
                    for family in ("trend", "mean_reversion"):
                        data = submit(family, 1.145).json()
                        plan = data["suggested_plan"]
                        self.assertEqual(plan["price"], "1.15")
                        costs = plan["estimated_costs"]
                        self.assertEqual(costs["cost_model_version"], COST_MODEL_VERSION)
                        self.assertEqual(costs["total"], 0.08)
            finally:
                engine.dispose()
            with create_engine(url, poolclass=NullPool).connect() as db:
                saved = db.execute(select(research_records.c.payload)).scalars().all()
                self.assertEqual(len(saved), 7)
                for item in saved:
                    self.assertEqual(item["currency"], "USD")
                    if item["suggested_plan"]:
                        self.assertEqual(item["suggested_plan"]["currency"], "USD")
                        self.assertEqual(item["suggested_plan"]["estimated_costs"]["currency"], "USD")
                        costs = item["suggested_plan"]["estimated_costs"]
                        cents = costs["amounts_cents"]
                        self.assertEqual(cents["total"], sum(v for k, v in cents.items() if k != "total"))
                        for key, value in cents.items():
                            self.assertEqual(Decimal(str(costs[key])) * 100, value)
                self.assertEqual(sorted(p["suggested_plan"]["estimated_costs"]["total"]
                                        for p in saved if p["suggested_plan"]),
                                 [0.08, 0.08, 0.17, 0.17, 0.17, 0.17])

    def test_signal_record_persists_cost_model_version(self):
        with tempfile.TemporaryDirectory() as tmp:
            url = "sqlite:///" + str(Path(tmp) / "research.sqlite")
            engine = create_engine(url)
            research_records.create(engine)
            session = sessionmaker(engine)

            def database():
                with session() as db:
                    yield db

            with patch.dict(app.dependency_overrides, {
                get_db: database,
                require_researcher: lambda: {"sub": "reviewer"},
            }), TestClient(app) as client:
                response = client.post("/api/v1/ai/signal", json={
                    "instrument_id": "EXAMPLE",
                    "strategy_family": "trend",
                    "prices": [99] * 30 + [100],
                })
                self.assertEqual(response.status_code, 200)
                payload = response.json()
                self.assertEqual(payload["side"], "BUY")
                self.assertEqual(payload["cost_model_version"], COST_MODEL_VERSION)
                signal_id = payload["signal_id"]
            engine.dispose()

            reopened = create_engine(url)
            try:
                with reopened.connect() as db:
                    saved = db.execute(
                        select(research_records).where(
                            research_records.c.record_id == signal_id
                        )
                    ).mappings().one()
                    stored = saved["payload"]
                    self.assertEqual(
                        stored["cost_model_version"], COST_MODEL_VERSION
                    )
                    costs = stored["suggested_plan"]["estimated_costs"]
                    self.assertEqual(
                        costs["cost_model_version"], COST_MODEL_VERSION
                    )
                    self.assertEqual(
                        costs["total"],
                        float(
                            sum(
                                quantize_amount(costs[k])
                                for k in (
                                    "commission",
                                    "exchange_fee",
                                    "spread",
                                    "slippage",
                                    "tax",
                                )
                            ).quantize(CENT)
                        ),
                    )
            finally:
                reopened.dispose()
