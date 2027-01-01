from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.ai.demo_book import DemoBook
from paper_desk import create_app, HOST


class DeskTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "book.sqlite"
        self.book = DemoBook(self.path)

    def view(self):
        return self.book.view(1000)

    def change(self, action, **kw):
        self.book.change(action, self.view()["revision"], 1000, **kw)

    def test_partial_fill_cancel_restore(self):
        self.change("place", symbol="BTCUSD", side="bid", lots=16)
        self.assertEqual(Decimal(self.view()["reserved"]), Decimal("999.3984"))
        self.change("step")
        view = self.view()
        self.assertEqual(view["orders"][0]["remaining"], 6)
        self.assertEqual(Decimal(view["cash"]), Decimal("9375.7764"))
        self.assertEqual(Decimal(view["pairs"][0]["held"]), Decimal(".030"))
        self.assertEqual(Decimal(view["reserved"]), Decimal("374.7744"))
        self.book = DemoBook(self.path)
        self.assertEqual(self.view(), view)
        oid = view["orders"][0]["id"]
        self.change("cancel", order_id=oid)
        self.assertEqual(self.view()["reserved"], "0")
        with self.assertRaises(ValueError):
            self.change("cancel", order_id=oid)

    def test_ask_no_short_and_price_improvement(self):
        for sym, lots in (("BTCUSD", 21), ("ETHUSD", 1), ("BTCUSD", -1), ("BTCUSD", True)):
            with self.assertRaises(ValueError):
                self.change("place", symbol=sym, lots=lots, side="ask")
        self.change("place", symbol="BTCUSD", lots=10, side="ask")
        for _ in range(3):
            self.change("step")
        self.assertEqual(len(self.view()["orders"]), 1)
        self.change("step")
        self.assertEqual(self.view()["orders"], [])
        self.assertEqual(Decimal(self.view()["cash"]), Decimal("10624.1752"))
        self.assertEqual(self.view()["pairs"][0]["available"], "0.01")

    def test_revision_race(self):
        def place(_):
            try:
                self.book.change("place", 0, 1000, symbol="BTCUSD", lots=15, side="ask")
                return True
            except ValueError:
                return False
        with ThreadPoolExecutor(2) as pool:
            self.assertCountEqual(pool.map(place, range(2)), [True, False])
        with self.assertRaises(ValueError):
            self.book.change("step", 0, 1000)

    def test_rollback(self):
        self.change("place", symbol="BTCUSD", lots=12, side="bid")
        before = self.view()
        with patch.object(self.book, "event", side_effect=RuntimeError):
            with self.assertRaises(RuntimeError):
                self.change("step")
        self.assertEqual(before, self.view())

    def test_scheduled_once_pause_no_orders(self):
        self.change("start")
        self.assertEqual(self.book.research(4599, True), "idle")
        with ThreadPoolExecutor(2) as pool:
            results = list(pool.map(lambda _: self.book.research(4600, True), range(2)))
        self.assertCountEqual(results, ["idle", "review"])
        self.book = DemoBook(self.path)
        view = self.view()
        self.assertEqual(view["due"], 8200)
        self.assertEqual(len(view["runs"]), 1)
        self.assertTrue(view["runs"][0]["automatic"])
        self.assertEqual((view["step"], view["orders"], view["cash"]), (0, [], "10000"))
        self.assertEqual(self.book.research(8200, True), "unchanged")
        self.assertEqual(len(self.view()["runs"]), 1)
        self.change("step")
        self.assertEqual(self.book.research(11800, True), "review")
        self.change("pause")
        self.assertEqual(self.book.research(20000, True), "idle")

    def test_unknown_db(self):
        other = self.path.with_name("unrelated.db")
        other.write_bytes(b"")
        with self.assertRaises(ValueError):
            DemoBook(other)
        self.assertEqual(other.read_bytes(), b"")

    def test_http_controls(self):
        with TestClient(create_app(self.path), base_url="http://" + HOST) as client:
            self.assertEqual(client.get("/api/book").status_code, 403)
            self.assertEqual(client.get("/", headers={"host": "external.test"}).status_code, 403)
            self.assertEqual(client.get("/").status_code, 200)
            data = {"action": "step", "revision": 0}
            headers = {"origin": "http://" + HOST, "x-desk": "simulation"}
            url = "/api/command"
            self.assertEqual(client.post(url, json=data).status_code, 403)
            self.assertEqual(client.post(url, json=data, headers={**headers,"origin":"https://other.test"}).status_code, 403)
            self.assertEqual(client.post(url, json={**data,"owner":"x"}, headers=headers).status_code, 422)
            self.assertEqual(client.post(url, json=data, headers=headers).json()["step"], 1)
            self.assertEqual(client.post(url, json=data, headers=headers).status_code, 409)
