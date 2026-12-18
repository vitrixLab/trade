import os
import unittest
from unittest.mock import patch

import httpx
from fastapi.routing import APIRoute
from fastapi.testclient import TestClient

from app.core.config import Settings, settings
from app.core.security import bearer_scheme, get_current_user, require_researcher
from app.main import app


class EndpointAuthMatrixTests(unittest.TestCase):
    def test_generated_openapi_publishes_each_route_authorization_contract(self):
        schema = app.openapi()
        paths = schema["paths"]
        methods = {"get", "head", "post", "put", "patch", "delete", "options", "trace"}
        operations = {
            (method.upper(), path): item[method]
            for path, item in paths.items()
            for method in methods.intersection(item)
        }
        routes = {
            (method.upper(), route.path): route
            for route in app.routes
            if isinstance(route, APIRoute) and route.include_in_schema
            for method in (route.methods or set())
            if method.lower() in methods
        }
        self.assertSetEqual(set(operations), set(routes))
        for key, operation in operations.items():
            with self.subTest(operation=key):
                metadata = routes[key].openapi_extra or {}
                self.assertIn("x-authorization", metadata)
                self.assertEqual(operation.get("x-authorization"), metadata["x-authorization"])
                self.assertIsInstance(operation["x-authorization"], str)
                self.assertTrue(operation["x-authorization"].strip())

        hidden_login = next(
            route for route in app.routes
            if isinstance(route, APIRoute) and route.name == "test_admin_login"
        )
        self.assertFalse(hidden_login.include_in_schema)
        self.assertNotIn(hidden_login.path, paths)
        hidden_metadata = hidden_login.openapi_extra or {}
        self.assertIn("x-authorization", hidden_metadata)
        self.assertIn("loopback", hidden_metadata["x-authorization"].lower())

    def test_bearer_openapi_security_matches_actual_researcher_dependency(self):
        schema = app.openapi()
        methods = {"get", "head", "post", "put", "patch", "delete", "options", "trace"}
        for route in app.routes:
            if not isinstance(route, APIRoute) or not route.include_in_schema:
                continue
            for method in (route.methods or set()):
                if method.lower() not in methods:
                    continue
                operation = schema["paths"][route.path][method.lower()]
                dependency_calls = {dependency.call for dependency in route.dependant.dependencies}
                requires_researcher = require_researcher in dependency_calls
                security = operation.get("security", [])
                advertises_bearer = any(
                    bearer_scheme.scheme_name in requirement for requirement in security
                )
                if requires_researcher:
                    self.assertTrue(advertises_bearer, route.path)
                    self.assertIn("researcher", operation["x-authorization"].lower())
                else:
                    self.assertFalse(advertises_bearer, route.path)

    def test_research_endpoints_reject_viewer_role(self):
        def viewer():
            return {"sub": "test-user", "role": "viewer"}

        with patch.dict(app.dependency_overrides, {get_current_user: viewer}), TestClient(app) as client:
            for route in app.routes:
                if not isinstance(route, APIRoute) or not route.include_in_schema:
                    continue
                if require_researcher not in {d.call for d in route.dependant.dependencies}:
                    continue
                for method in route.methods or set():
                    if method.lower() in {"get", "post", "put", "patch", "delete"}:
                        with self.subTest(operation=f"{method} {route.path}"):
                            self.assertEqual(client.request(method, route.path).status_code, 403)

    def test_legacy_dev_user_bearer_role_remains_compatible(self):
        user = {"sub": "legacy-test-user", "role": "dev-user"}
        self.assertIs(require_researcher(user), user)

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
