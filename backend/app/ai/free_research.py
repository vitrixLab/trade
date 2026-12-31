"""Strict public quote protocol for the simulation bot."""
from decimal import Decimal
import json
import re


def payload(model, snapshots):
    if not re.fullmatch(r"[a-z0-9-]+/[a-z0-9._-]+:free", model):
        raise ValueError("Pin a free model")
    if not 1 <= len(snapshots) <= 32:
        raise ValueError("Invalid batch")
    seen = set()
    for row in snapshots:
        if set(row) != {"symbol", "bid", "ask"}:
            raise ValueError("Unexpected market fields")
        symbol = row["symbol"]
        if not re.fullmatch(r"[A-Z0-9]{1,16}USD", symbol) or symbol in seen or symbol == "USDUSD":
            raise ValueError("Invalid symbol")
        seen.add(symbol)
        for key in ("bid", "ask"):
            if not re.fullmatch(r"[0-9]{1,18}(?:\.[0-9]{1,18})?", row[key]):
                raise ValueError("Expected exact USD prices")
        if not 0 < Decimal(row["bid"]) < Decimal(row["ask"]):
            raise ValueError("Invalid spread")
    public = sorted(snapshots, key=lambda row: row["symbol"])
    return {
        "model": model, "max_tokens": 512,
        "provider": {"allow_fallbacks": False, "data_collection": "deny", "zdr": True,
                     "max_price": {"prompt": 0, "completion": 0, "request": 0}},
        "messages": [
            {"role": "system", "content": 'Rank these simulated quotes by relative spread, lowest first. '
             'Only return JSON {"ranked":["BTCUSD"]} using supplied symbols or an empty array to abstain.'},
            {"role": "user", "content": json.dumps(public, sort_keys=True, separators=(",", ":"))},
        ],
    }


def parse(content, symbols):
    def unique(pairs):
        if len(pairs) != 1 or pairs[0][0] != "ranked":
            raise ValueError("Unexpected fields")
        return dict(pairs)

    if not isinstance(content, str) or len(content) > 2048:
        raise ValueError("Invalid model output")
    data = json.loads(content, object_pairs_hook=unique)
    ranked = data.get("ranked") if isinstance(data, dict) else None
    if (not isinstance(ranked, list) or any(type(x) is not str or x not in symbols for x in ranked)
            or len(set(ranked)) != len(ranked)):
        raise ValueError("Invalid shortlist")
    return ranked
