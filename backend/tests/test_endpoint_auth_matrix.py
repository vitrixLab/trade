import os
import unittest
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

from app.core.config import Settings, settings
from app.core.security import ENDPOINT_AUTH_MATRIX, RESEARCH_BEARER_ACCESS, bearer_scheme, get_current_user
from app.main import app


class EndpointAuthMatrixTests(unittest.TestCase):
    def test_matrix_covers_openapi_operations_and_local_login(self):
        paths = app.openapi()["paths"]
        methods = {"get", "head", "post", "put", "patch", "delete", "options", "trace"}
        operations = {
            f"{method.upper()} {path}": item[method]
            for path, item in paths.items()
            for method in methods.intersection(item)
        }
        local_login = app.url_path_for("test_admin_login")
        self.assertNotIn(local_login, paths)
        self.assertSetEqual(set(ENDPOINT_AUTH_MATRIX), set(operations) | {f"POST {local_login}"})

        bearer_operations = {
            key for key, operation in operations.items()
            if any(bearer_scheme.scheme_name in requirement for requirement in operation.get("security", []))
        }
        self.assertSetEqual(
            {key for key, access in ENDPOINT_AUTH_MATRIX.items() if access == RESEARCH_BEARER_ACCESS},
            bearer_operations,
        )

    def test_research_endpoints_require_a_research_role(self):
        def viewer():
            return {"sub": "test-user", "role": "viewer"}

        with patch.dict(app.dependency_overrides, {get_current_user: viewer}), TestClient(app) as client:
            for key, access in ENDPOINT_AUTH_MATRIX.items():
                if access == RESEARCH_BEARER_ACCESS:
                    method, path = key.split()
                    with self.subTest(operation=key):
                        self.assertEqual(client.request(method, path).status_code, 403)

    def test_dev_auth_defaults_off(self):
        with patch.dict(os.environ, clear=True):
            config = Settings(_env_file=None, ENVIRONMENT="development", DEBUG=True)
        self.assertFalse(config.ENABLE_DEV_AUTH)

    def test_dev_auth_configuration_is_rejected_outside_development(self):
        for mode in ("staging", "production"):
            with self.subTest(mode=mode), self.assertRaisesRegex(ValueError, "ENABLE_DEV_AUTH"):
                Settings(_env_file=None, ENVIRONMENT=mode, ENABLE_DEV_AUTH=True)


class DevelopmentResearchAccessTests(unittest.IsolatedAsyncioTestCase):
    async def test_dev_research_access_is_explicitly_opt_in_and_local_only(self):
        for peer, mode, debug, enabled, expected in (
            ("127.0.0.1", "development", True, False, 401),
            ("127.0.0.1", "development", False, True, 401),
            ("127.0.0.1", "development", True, True, 200),
            ("::1", "development", True, True, 200),
            ("192.0.2.10", "development", True, True, 401),
            ("127.0.0.1", "staging", True, True, 401),
            ("127.0.0.1", "production", False, True, 401),
        ):
            with self.subTest(peer=peer, mode=mode, debug=debug, enabled=enabled), patch.multiple(
                settings, ENVIRONMENT=mode, DEBUG=debug, ENABLE_DEV_AUTH=enabled
            ):
                transport = httpx.ASGITransport(app=app, client=(peer, 12345))
                async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
                    response = await client.get("/api/v1/positions")
                self.assertEqual(response.status_code, expected, response.text)
