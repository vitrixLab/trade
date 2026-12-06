import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.core.config import settings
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

    def test_debug_research_access_requires_development_mode(self):
        with TestClient(app) as client:
            for mode, debug, expected in (
                ("development", True, 200),
                ("development", False, 401),
                ("staging", True, 401),
                ("production", False, 401),
            ):
                with self.subTest(mode=mode, debug=debug), patch.multiple(settings, ENVIRONMENT=mode, DEBUG=debug):
                    self.assertEqual(client.get("/api/v1/positions").status_code, expected)
