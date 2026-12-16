import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.core.security import get_current_user
from app.main import app


class FixtureProvenanceTests(unittest.TestCase):
    def test_orders_and_positions_mark_each_fixture_as_unverified(self):
        def researcher():
            return {"sub": "fixture-test", "role": "researcher"}

        with patch.dict(app.dependency_overrides, {get_current_user: researcher}), TestClient(app) as client:
            for path in ("/api/v1/orders", "/api/v1/positions"):
                with self.subTest(path=path):
                    response = client.get(path)
                    self.assertEqual(response.status_code, 200, response.text)
                    payload = response.json()
                    self.assertIs(payload["illustrative"], True)
                    self.assertGreaterEqual(len(payload["data"]), 1)
                    for record in payload["data"]:
                        self.assertEqual(record["source"]["provenance_status"], "unverified")
                        self.assertEqual(record["quality"]["freshness"], "unknown")
                        self.assertNotIn("confidence", record["quality"])
