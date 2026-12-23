import io
import json
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch

import pa_openrouter


class ProviderCheckTests(unittest.TestCase):
    def setUp(self):
        self.config = {"OPENROUTER_API_KEY": "test-secret", "AI_MODEL": "example/model"}
        self.enterContext(patch("pa_openrouter.dotenv_values", return_value=self.config))
        self.run_curl = self.enterContext(patch("pa_openrouter.subprocess.run"))
        self.run_curl.return_value.returncode = 0
        self.out = self.enterContext(redirect_stdout(io.StringIO()))

    def test_default_checks_key_without_generation_or_disclosure(self):
        self.run_curl.return_value.stdout = b'{"data":{"label":"test-secret"}}\n200'
        self.assertEqual(pa_openrouter.main([]), 0)
        self.run_curl.assert_called_once()
        args, kwargs = self.run_curl.call_args
        self.assertEqual(args[0][-1], "https://openrouter.ai/api/v1/key")
        self.assertNotIn("test-secret", str(args) + self.out.getvalue())
        self.assertEqual(kwargs["input"], b"Authorization: Bearer test-secret\n")

    def test_generation_uses_configured_model(self):
        self.run_curl.return_value.stdout = (
            b'{"choices":[{"message":{"content":"OPENROUTER_CONNECTION_SUCCESS"}}]}\n200')
        self.assertEqual(pa_openrouter.main(["--generate"]), 0)
        args = self.run_curl.call_args.args[0]
        self.assertEqual(json.loads(args[-2])["model"], "example/model")
        self.assertEqual(args[-1], "https://openrouter.ai/api/v1/chat/completions")

    def test_fail_closed(self):
        for response in [b"test-secret\n401", b"<html>test-secret</html>\n200", b"{}\n200"]:
            self.run_curl.return_value.stdout = response
            self.assertNotEqual(pa_openrouter.main([]), 0)
        self.assertNotIn("test-secret", self.out.getvalue())
        self.run_curl.reset_mock()
        self.config.pop("AI_MODEL")
        self.assertNotEqual(pa_openrouter.main(["--generate"]), 0)
        self.config["OPENROUTER_API_KEY"] = "key\nextra"
        self.assertNotEqual(pa_openrouter.main([]), 0)
        self.run_curl.assert_not_called()
