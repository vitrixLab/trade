from datetime import datetime, timezone
import unittest
from unittest.mock import patch

import httpx

from app.ai.desk_quotes import MAX_AGE, QuoteUnavailable, fetch_quotes


NOW = 1800000000


def stamp(second):
    return datetime.fromtimestamp(second, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def book(**changes):
    return {"bids": [["49142.89", "0.00020364", 1]], "asks": [["49142.9", "0.04120364", 2]],
            "time": stamp(NOW - 1).replace("Z", ".772907302Z"), "sequence": 143066909979,
            "auction_mode": False, "auction": None, **changes}


class DeskQuotesTests(unittest.TestCase):
    def read(self, handler):
        with patch("app.ai.desk_quotes.time", return_value=NOW):
            return fetch_quotes(transport=httpx.MockTransport(handler))

    def test_fresh_exact_and_credential_free(self):
        paths = []

        def handle(req):
            self.assertEqual(req.method, "GET")
            self.assertEqual(req.url.scheme, "https")
            self.assertEqual(req.url.host, "api.exchange.coinbase.com")
            self.assertEqual(req.url.query, b"level=1")
            self.assertNotIn("authorization", req.headers)
            self.assertNotIn("cookie", req.headers)
            paths.append(req.url.path)
            return httpx.Response(200, json=book(), headers={"Set-Cookie": "unneeded=1; Path=/"})

        quotes = self.read(handle)
        self.assertEqual(set(quotes), {"BTCUSD", "ETHUSD", "SOLUSD"})
        self.assertEqual(paths, [f"/products/{s}-USD/book" for s in ("BTC", "ETH", "SOL")])
        quote = quotes["BTCUSD"]
        self.assertEqual((quote.symbol, quote.bid, quote.ask), ("BTCUSD", 4914289, 4914290))
        self.assertEqual((quote.bid_lots, quote.ask_lots), (0, 41))
        self.assertEqual((quote.quoted_at, quote.sequence), (NOW - 1, 143066909979))

    def test_third_book_failure_rejects_batch(self):
        for changes in ({"time": stamp(NOW - MAX_AGE - 1)}, {"time": stamp(NOW + 1)},
                        {"time": None}, {"time": stamp(NOW)[:-1]}, {"sequence": True},
                        {"product_id": "ETH-USD"}, {"symbol": "BTCUSD"},
                        {"auction_mode": True}, {"auction": {}}, {"bids": []},
                        {"bids": [["0", "10", 1]]}, {"asks": [["1", "2", 1]]},
                        {"bids": [["49142.9", "10", 1]]}, {"bids": [["0.001", "1", 1]]},
                        {"bids": [["1.00", "NaN", 1]]}, {"asks": [["50000", "2", False]]}):
            with self.subTest(changes=changes), self.assertRaises(QuoteUnavailable):
                self.read(lambda req: httpx.Response(200, json=book(**changes)
                          if "SOL-USD" in req.url.path else book()))

    def test_no_redirect_retry_or_raw_error(self):
        for code in (307, 429, 500):
            calls = []

            def handle(req):
                calls.append(req.url)
                return httpx.Response(code, headers={"location": "https://other.invalid"}, text="discard")

            with self.assertRaises(QuoteUnavailable) as exc:
                self.read(handle)
            self.assertNotIn("discard", str(exc.exception))
            self.assertEqual(len(calls), 1)

    def test_timeout_or_invalid_body(self):
        def timeout(req):
            raise httpx.ReadTimeout("fixture")

        with self.assertRaises(QuoteUnavailable):
            self.read(timeout)
        for data in (b"invalid", b"[]" + b" " * 8200, b'{"sequence":1,"sequence":2}'):
            with self.assertRaises(QuoteUnavailable):
                self.read(lambda req: httpx.Response(200, content=data))

    def test_small_clock_lead_requires_actual_catch_up(self):
        def handler(req):
            return httpx.Response(200, json=book(time=stamp(NOW)))

        with patch("app.ai.desk_quotes.sleep") as wait:
            with patch("app.ai.desk_quotes.time", side_effect=[NOW-0.25, NOW, NOW, NOW, NOW]):
                self.assertEqual(len(fetch_quotes(transport=httpx.MockTransport(handler))), 3)
            wait.assert_called_once_with(0.25)
            with patch("app.ai.desk_quotes.time", return_value=NOW-0.25):
                with self.assertRaises(QuoteUnavailable):
                    fetch_quotes(transport=httpx.MockTransport(handler))

    def test_recheck_first_quote_after_last_read(self):
        with patch("app.ai.desk_quotes.time", side_effect=[NOW, NOW, NOW, NOW + MAX_AGE]):
            with self.assertRaises(QuoteUnavailable):
                fetch_quotes(transport=httpx.MockTransport(lambda req: httpx.Response(200, json=book())))
