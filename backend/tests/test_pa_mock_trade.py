import io
import json
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch

import httpx
import pa_mock_trade


class PaperTradeTests(unittest.TestCase):
    def setUp(self):
        self.out = self.enterContext(redirect_stdout(io.StringIO()))
        self.config = self.enterContext(patch("pa_mock_trade.dotenv_values", return_value={
            "AI_PROVIDER": "openrouter", "AI_MODEL": "demo/model", "OPENROUTER_API_KEY": "fake-key",
        }))
        self.post = self.enterContext(patch("httpx.Client.post"))

    def test_offline(self):
        self.assertEqual(pa_mock_trade.main([]), 0)
        self.config.assert_not_called()
        self.post.assert_not_called()
        for amount in ("+0.10 USD", "-5.90 USD", "+9.09 USD"):
            self.assertIn(amount, self.out.getvalue())

    def test_completion(self):
        memo = dict(title="Test", executive_summary="Synthetic breakout",
                    bull_case="Reclaim", base_case="Range", bear_case="Reversal",
                    invalidation_conditions=["Lost support"], confidence="low")
        self.post.return_value = httpx.Response(200, json={
            "choices": [{"message": {"content": json.dumps(memo)}}]})
        self.assertEqual(pa_mock_trade.main(["--generate"]), 0)
        self.post.assert_called_once()
        args, kwargs = self.post.call_args
        self.assertEqual(args[0], "https://openrouter.ai/api/v1/chat/completions")
        self.assertEqual(kwargs["headers"]["Authorization"], "Bearer fake-key")
        self.assertEqual(kwargs["json"]["model"], "demo/model")
        self.assertIn("SIMULATION", str(kwargs["json"]))
        self.assertIn("Bear: Reversal", self.out.getvalue())
        self.assertNotIn("fake-key", self.out.getvalue() + str(kwargs["json"]))

    def test_invalid_output(self):
        self.post.return_value = httpx.Response(200, json={
            "choices": [{"message": {"content": "invalid memo"}}]})
        self.assertNotEqual(pa_mock_trade.main(["--generate"]), 0)
        self.assertNotIn("invalid memo", self.out.getvalue())
