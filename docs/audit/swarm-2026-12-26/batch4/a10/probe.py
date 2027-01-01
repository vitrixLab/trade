"""Offline A10 arithmetic and time probes. Run with a QA checkout as argument."""
import json
import sys
from contextlib import closing
from dataclasses import replace
from datetime import datetime, timezone
from decimal import Decimal as D
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

ROOT = Path(sys.argv[1]).resolve()
sys.path.insert(0, str(ROOT / "backend"))
from app import gold_paper as gold, market_data as market
from app.strategies.cost_model import DEFAULT_COST_MODEL as usd, quoted_price


def reject(call):
    try:
        call()
    except ValueError:
        return True
    return False


def fees():
    keys = ["commission", "exchange_fee", "spread", "slippage", "tax", "total"]
    # n is whole USD. Rates are basis points. The oracle uses only integers.
    def verify(model, n, buy, custom=False):
        costs = model.compute_costs(n, is_buy=buy, include_cents=True)
        bps = [25, 1, 5, 2, 0 if buy else 60] if custom else [0, 0, 5, 2, 0]
        cents = [(n * r + 50) // 100 for r in bps]
        if custom:
            cents[0] = max(2000, cents[0])
        cents.append(sum(cents))
        assert costs["amounts_cents"] == dict(zip(keys, cents))
        assert all(D(str(costs[k])) * 100 == v for k, v in zip(keys, cents))
        assert costs["min_commission_applied"] is (custom and n < 8000)
        assert D(str(costs["total_rate"])) * 10000 == sum(bps)
        assert D(str(costs["effective_rate"])) * 1000000 == (2*cents[-1]*10000+n)//(2*n)
        assert costs["currency"] == "USD"
        assert costs["cost_model_version"] == ("audit-only" if custom else "usd-synthetic-v1")
        return cents
    for n in range(1, 100001):
        for buy in [True, False]:
            verify(usd, n, buy)
    print("USD direct checks 200000, differences 0")
    custom = replace(usd, commission_rate=.0025, exchange_fee_rate=.0001,
                     min_commission=20, tax_rate=.006, version="audit-only")
    for n in [7, 7999, 8000, 8001, 8002, 8050, 8150]:
        print("custom", n, "buy/sell cents", *(verify(custom, n, b, True) for b in [True, False]))
    for v in [.0049, 0, -1, float("nan"), float("inf")]:
        assert reject(lambda: quoted_price(v))
    for v in [0, -1, float("nan"), float("inf")]:
        assert reject(lambda: usd.compute_costs(v))
    assert [quoted_price(x) for x in [.005, 1.005, 100.0951]] == [D(".01"), D("1.01"), D("100.10")]
    print("invalid/quote checks 12 passed")
    print("custom negative spread USD", replace(usd, spread_bps=-5).compute_costs(10000)["total"])


def profit():
    signal, case = (gold.read_json(ROOT / "examples" / ("usgold-" + name + ".sample.json"))
                    for name in ["entry", "paper"])
    result = gold.replay(signal, case)
    assert result["net_pnl_usd"] == D("191.00") and result["open_oz"] == 0
    assert gold.replay(signal, dict(case, events=case["events"][:1]))["net_pnl_usd"] is None
    # Split the same full exit and change only the last price by one tick.
    last = case["events"][-1]
    when = "2026-12-04T01:04:01Z"
    split = [*case["events"][:-1], dict(last, bid_size_oz=3),
             dict(last, at=when, observed_at=when, received_at=when,
                  bid_size_oz=7, bid=D("3520.561"))]
    assert gold.replay(signal, dict(case, events=split))["net_pnl_usd"] == D("191.007")
    print("net USD 191, open null, split 191.007")
    for fraction in ["0000000", "0000001", "0000010"]:
        time = "2026-12-04T01:02:00." + fraction + "Z"
        quote = dict(case["quote"], received_at=time, observed_at=time)
        invalid = reject(lambda: gold.evaluate(signal, dict(case, quote=quote)))
        print("USGOLD quote", time, "rejected", invalid)


def replay():
    when = "2026-01-01T00:00:00.000001Z"
    close = "2025-12-31T23:59:59.999999Z"
    def payload(event, price):
        return dict(symbol="XAU", currency="USD", updatedAt=event, price=price)
    assert reject(lambda: market.normalize("XAUUSD", payload("2026-01-01T00:00:00.0000001Z", 100)))
    class Clock(datetime):
        @classmethod
        def now(cls, tz=timezone.utc):
            return datetime.fromisoformat(when)
    with TemporaryDirectory() as temp, closing(market.connect(Path(temp))) as db:
        def add(event, price, retrieved=when):
            raw = json.dumps(payload(event, price)).encode()
            with db:
                key = db.execute("INSERT INTO retrievals VALUES(NULL, 'XAUUSD', 'fixture', 'offline', ?, 'saved', NULL, ?)",
                                 (retrieved, raw)).lastrowid
                db.execute("INSERT INTO replay_publications(retrieval_id) VALUES(?)", (key,))
        add("2026-01-01T07:59:59.999999+08:00", 100)
        add(close, 101)
        add("2026-01-01T00:00:00.000Z", 102)
        add(close, 103, "2026-01-01T00:00:00.000002Z")
        with patch.object(market, "datetime", Clock):
            decision = market.capture_replay_decision(db)
        add(close, 104, close)
        def select(feature):
            return market.history_as_of(db, "XAUUSD", 1, Clock.now(), decision=decision,
                                        feature_close=datetime.fromisoformat(feature))
        assert select(close)[0]["value"] == "101" and select(when)[0]["value"] == "102"
        assert select("2025-12-31T23:59:59.999998Z") == []
        assert reject(lambda: select("2026-01-01T00:00:00.000002Z"))
        print("XAUUSD finer precision rejected, cutoff 101, decision 102, prior empty, later close rejected")


if __name__ == "__main__":
    assert __debug__
    fees()
    profit()
    replay()
