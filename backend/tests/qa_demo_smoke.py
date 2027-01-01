"""Run in a separate process from the regular API tests."""
from datetime import datetime
from unittest.mock import patch
import os
from pathlib import Path
import sys

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from qa_demo import demo_app

origin = "https://qa.example.test"
os.environ.update(
    AUTH_FRONTEND_ORIGIN=origin,
    GOOGLE_CLIENT_ID="test-client",
    QA_DEMO_PASSWORD="admin",
    QA_DEMO_UNTIL="2030-01-01T00:00:00Z",
)
auth = "/api/v1/auth/"
credentials = {"username": "admin", "password": "admin"}
cutoff = datetime.fromisoformat("2030-01-01T00:00:00+00:00").timestamp()
with (
    patch("time.time", return_value=cutoff - 60) as clock,
    demo_app() as app,
    TestClient(app, base_url="https://127.0.0.1", headers={"Origin": origin}) as client,
):
    assert app.state.qa_demo_until == cutoff
    methods = client.get(auth + "methods").json()
    assert client.post(auth + "google/challenge").json()["client_id"] == "test-client"
    assert methods["google"] and methods["test_admin"] and methods["demo"]
    assert client.post(auth + "test-admin", json={**credentials, "password": "wrong"}).status_code == 401
    assert client.post(auth + "test-admin", json=credentials).status_code == 200
    assert client.get(auth + "session").json()["access_role"] == "user"
    # Manual shutdown must also work before the automatic deadline.
    app.state.qa_demo_until = 0
    assert client.get(auth + "session").status_code == 401
    assert client.post(auth + "test-admin", json=credentials).status_code == 404
    app.state.qa_demo_until = cutoff
    assert client.post(auth + "test-admin", json=credentials).status_code == 200
    clock.return_value = cutoff
    assert client.get(auth + "session").status_code == 401
    assert client.post(auth + "test-admin", json=credentials).status_code == 404
    assert client.get(auth + "methods").json()["google"]
