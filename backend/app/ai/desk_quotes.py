"""Read the inside USD book for the local paper desk. No private exchange API.

https://docs.cdp.coinbase.com/api-reference/exchange-api/rest-api/products/get-product-book
Level 1 returns aggregated sizes. The order count is not a size multiplier.
"""
from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal
import json
import re
from time import monotonic, sleep, time

import httpx


SOURCE = "Coinbase Exchange"
MAX_AGE = 30
_PRODUCTS = {"BTCUSD": "BTC-USD", "ETHUSD": "ETH-USD", "SOLUSD": "SOL-USD"}
_ORIGIN = "https://api.exchange.coinbase.com"
_MAX_BYTES = 8192


class QuoteUnavailable(Exception):
    """No complete, actionable set of public quotes is available."""


@dataclass(frozen=True)
class Quote:
    symbol: str
    bid: int  # exact cents
    ask: int
    quoted_at: int  # UTC epoch seconds
    bid_lots: int  # complete 0.001-unit lots only
    ask_lots: int
    sequence: int  # per-product exchange sequence, not comparable across pairs


def _positive(value):
    if not isinstance(value, str) or not re.fullmatch(r"[0-9]{1,9}(?:\.[0-9]{1,18})?", value):
        raise ValueError()
    amount = Decimal(value)
    if amount <= 0:
        raise ValueError()
    return amount


def _inside(levels):
    if not isinstance(levels, list) or len(levels) != 1 or not isinstance(levels[0], list):
        raise ValueError()
    price, size, count = levels[0]
    cents = _positive(price) * 100
    if cents != int(cents) or type(count) is not int or count <= 0:
        raise ValueError()
    return int(cents), int(_positive(size) * 1000)


def _unique(items):
    obj = dict(items)
    if len(obj) != len(items):
        raise ValueError()
    return obj


def _read(response, symbol, deadline):
    if response.status_code != 200 or response.headers.get("content-encoding", "identity") != "identity":
        raise ValueError()
    raw = bytearray()
    for chunk in response.iter_bytes(chunk_size=_MAX_BYTES):
        if monotonic() > deadline or len(raw) + len(chunk) > _MAX_BYTES:
            raise ValueError()
        raw.extend(chunk)
    book = json.loads(raw, object_pairs_hook=_unique)
    if not isinstance(book, dict) or book.get("auction_mode") is not False or book.get("auction") is not None:
        raise ValueError()
    if book.get("product_id", _PRODUCTS[symbol]) != _PRODUCTS[symbol]:
        raise ValueError()
    if book.get("symbol", symbol) not in (symbol, _PRODUCTS[symbol]):
        raise ValueError()
    sequence = book["sequence"]
    if type(sequence) is not int or not 0 < sequence < 2**63:
        raise ValueError()
    stamp = book["time"]
    if not isinstance(stamp, str) or not re.fullmatch(
            r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]{1,9})?Z", stamp):
        raise ValueError()
    timestamp = datetime.fromisoformat(stamp[:-1] + "+00:00").timestamp()
    # A source clock can lead reception by a fraction of a second. Wait for
    # the observation to become current, never accept a still-future quote.
    lead = timestamp - time()
    if lead > 0:
        if lead > 0.5:
            raise ValueError()
        sleep(lead)
        if timestamp > time():
            raise ValueError()
    bid, bid_lots = _inside(book["bids"])
    ask, ask_lots = _inside(book["asks"])
    if bid >= ask:
        raise ValueError()
    return Quote(symbol, bid, ask, int(timestamp), bid_lots, ask_lots, sequence)


def fetch_quotes(*, transport=None) -> dict[str, Quote]:
    """Return a complete batch, or raise QuoteUnavailable without stale fallback."""
    deadline = monotonic() + 10
    quotes = {}
    try:
        with httpx.Client(base_url=_ORIGIN, trust_env=False, follow_redirects=False,
                          timeout=3, transport=transport, headers={
                              "Accept-Encoding": "identity", "Cache-Control": "no-cache"}) as client:
            for symbol, product in _PRODUCTS.items():
                client.cookies.clear()
                with client.stream("GET", f"/products/{product}/book", params={"level": 1}) as response:
                    quotes[symbol] = _read(response, symbol, deadline)
        now = time()
        if any(not 0 <= now - q.quoted_at <= MAX_AGE for q in quotes.values()):
            raise ValueError()
    except (httpx.HTTPError, KeyError, TypeError, ValueError, RecursionError, OverflowError, OSError):
        raise QuoteUnavailable("Fresh USD order books are unavailable.") from None
    return quotes
