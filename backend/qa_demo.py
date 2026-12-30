"""Run a single disposable QA API behind an access-controlled HTTPS proxy."""
from contextlib import contextmanager
from datetime import datetime
import json
import os
from pathlib import Path
import secrets
from tempfile import TemporaryDirectory
import time

import uvicorn


DEMO_CUTOFF = datetime.fromisoformat("2027-01-09T00:00:00+08:00").timestamp()


def demo_deadline(value: str, now: float) -> float:
    deadline = datetime.fromisoformat(value)
    if deadline.utcoffset() is None:
        raise ValueError("Provide QA_DEMO_UNTIL with a UTC offset")
    effective = min(deadline.timestamp(), DEMO_CUTOFF)
    if effective <= now:
        raise ValueError("The QA demo window has ended")
    return effective


@contextmanager
def demo_app():
    deadline = demo_deadline(os.environ["QA_DEMO_UNTIL"], time.time())
    origin = os.environ["AUTH_FRONTEND_ORIGIN"]
    password = os.environ["QA_DEMO_PASSWORD"]
    if not password or not os.environ["GOOGLE_CLIENT_ID"].strip():
        raise ValueError("Configure both the demo password and Google client ID")

    with TemporaryDirectory() as directory:
        database = Path(directory) / "demo.sqlite"
        os.environ.update(
            DATABASE_URL=f"sqlite:///{database.as_posix()}",
            MARKET_DATA_DIR=directory,
            ENVIRONMENT="production",
            DEBUG="false",
            SECRET_KEY=secrets.token_urlsafe(48),
            LOCAL_TEST_ADMIN_PASSWORD=password,
            BETA_INVITE_SHA256="",
            ALLOWED_HOSTS=json.dumps(["127.0.0.1"]),
            CORS_ORIGINS=json.dumps([origin]),
        )
        from app.db.accounts import engine
        from app.db.plans import metadata
        from app.main import app

        if Path(engine.url.database) != database:
            raise RuntimeError("Start QA in a fresh process with an isolated database")
        try:
            metadata.create_all(engine)
            app.state.qa_demo_until = deadline
            yield app
        finally:
            app.state.qa_demo_until = 0
            engine.dispose()


if __name__ == "__main__":
    with demo_app() as api:
        uvicorn.run(api, host="127.0.0.1", port=int(os.getenv("QA_DEMO_PORT", "18530")))
