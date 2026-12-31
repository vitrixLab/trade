"""Start the real API with a collector snapshot in a disposable directory."""

import io
import json
import os
from pathlib import Path
import tempfile
from unittest.mock import patch

import uvicorn

from app import market_data


def main():
    with tempfile.TemporaryDirectory() as temp:
        directory = Path(temp)
        os.environ.update(
            DATABASE_URL=f"sqlite:///{directory / 'research.sqlite'}",
            MARKET_DATA_DIR=str(directory),
            ENVIRONMENT="development",
            ALLOWED_HOSTS='["127.0.0.1"]',
        )
        quote = b'{"symbol":"XAU","currency":"USD","price":2600.25,"updatedAt":"2025-01-02T12:00:00Z"}'
        with patch.object(market_data, "urlopen", return_value=io.BytesIO(quote)):
            result = market_data.collect(["XAUUSD"], directory)
        if result[0]["status"] != "saved":
            raise RuntimeError(f"Failed to publish the synthetic gold observation: {result}")
        from app.db.accounts import engine
        from app.db.plans import metadata  # Includes account tables and the workspace review queue.
        metadata.create_all(engine)
        preview = os.getenv("TRADE_LOCAL_MEMBER_PREVIEW") == "1"
        if preview or "TRADE_E2E_PUBLIC_JWK" in os.environ:
            from app.api.v1.endpoints.account import google_keys, settings

            # Only individual synthetic Google identities receive member access.
            from app.db.accounts import users, app_grants, members, workspaces
            from sqlalchemy import insert
            import time
            with engine.begin() as db:
                for uid, name in (("fixture-user", None), ("fixture-member", "Member"),
                                  ("fixture-reviewer", "Reviewer"), ("fixture-pilot", "Pilot")):
                    db.execute(insert(users).values(user_id=uid, google_subject=uid,
                        email=uid+"@example.test", display_name=name))
                    db.execute(insert(app_grants).values(user_id=uid, kind="invited", expires=int(time.time())+86400))
                workspace = "00000000-0000-4000-8000-000000000002"
                db.execute(insert(workspaces).values(workspace_id=workspace, name="Member workspace"))
                db.execute(insert(members).values(workspace_id=workspace, user_id="fixture-member", role="owner", status="active"))
                db.execute(insert(members).values(workspace_id=workspace, user_id="fixture-reviewer",
                                                  role="reviewer", status="active"))
            if preview:
                # Only this disposable loopback fixture can sign in as the seeded member.
                # Keep the real shared admin and default denial tests unentitled.
                from app.api.v1.endpoints import account
                if (settings.ENVIRONMENT != "development"
                        or settings.AUTH_FRONTEND_ORIGIN != "http://127.0.0.1:3000"
                        or engine.url.database != str(directory / "research.sqlite")):
                    raise RuntimeError("Member preview requires the isolated local QA database.")
                with patch.object(account, "TEST_ADMIN_SUBJECT", "fixture-member"):
                    uvicorn.run("app.main:app", host="127.0.0.1", port=int(os.environ["TRADE_TEST_PORT"]))
                return
            keys = {"keys": [json.loads(os.environ["TRADE_E2E_PUBLIC_JWK"])]}
            with (patch.object(settings, "GOOGLE_CLIENT_ID", "test-web-client"),
                  patch.object(google_keys, "fetch_data", return_value=keys)):
                uvicorn.run("app.main:app", host="127.0.0.1", port=18000)
        else:
            uvicorn.run("app.main:app", host="127.0.0.1", port=int(os.getenv("TRADE_TEST_PORT", "18000")))


if __name__ == "__main__":
    main()
