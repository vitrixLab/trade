"""Run the disposable QA API with this workstation's local login settings."""

import hashlib
import json
import os
from pathlib import Path
import re
import sys


def main():
    path = Path(os.environ["LOCALAPPDATA"]) / "TradeAnalysis" / "QA-130" / "access.json"
    if not path.is_file():
        raise SystemExit(f"Configure local QA credentials in {path} first.")
    config = json.loads(path.read_text(encoding="utf-8-sig"))
    password = config.get("password")
    invite = config.get("invite")
    if (config.get("username") != "admin" or not isinstance(password, str) or not password
            or not isinstance(invite, str) or not re.fullmatch(r"[A-Za-z0-9_-]{43}", invite)):
        raise SystemExit("Invalid local QA username, password or invite.")

    # Configure before importing the API. serve_api binds only to 127.0.0.1.
    os.environ.pop("TRADE_E2E_PUBLIC_JWK", None)
    os.environ.update(
        ENVIRONMENT="development",
        AUTH_FRONTEND_ORIGIN="http://127.0.0.1:3000",
        LOCAL_TEST_ADMIN_PASSWORD=password,
        BETA_INVITE_SHA256=hashlib.sha256(invite.encode()).hexdigest(),
    )
    os.environ.setdefault("TRADE_TEST_PORT", "18529")
    sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
    from serve_api import main as serve

    serve()


if __name__ == "__main__":
    main()
