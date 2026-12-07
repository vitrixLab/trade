import unittest
from unittest.mock import patch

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

    def test_dev_auth_configuration_is_rejected_outside_development(self):
        for mode in ("staging", "production"):
            with self.subTest(mode=mode), self.assertRaises(ValueError):
                Settings(ENVIRONMENT=mode, ENABLE_DEV_AUTH=True)

    def test_dev_research_access_is_explicitly_opt_in_and_local_only(self):
        with TestClient(app, client=("127.0.0.1", 12345)) as client:
            for mode, debug, enabled, expected in (
                ("development", True, False, 401),
                ("development", False, True, 401),
                ("development", True, True, 200),
                ("staging", True, True, 401),
                ("production", False, True, 401),
            ):
                with self.subTest(mode=mode, debug=debug, enabled=enabled), patch.multiple(settings, ENVIRONMENT=mode, DEBUG=debug, ENABLE_DEV_AUTH=enabled):
                    self.assertEqual(client.get("/api/v1/positions").status_code, expected)
            with patch.multiple(settings, ENVIRONMENT="development", DEBUG=True, ENABLE_DEV_AUTH=True):
                with TestClient(app, client=("192.0.2.10", 12345)) as remote:
                    self.assertEqual(remote.get("/api/v1/positions").status_code, 401)
