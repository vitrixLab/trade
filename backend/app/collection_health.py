"""Standalone watchdog. Run independently of the collector, with an approved alert sink."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import sqlite3
from contextlib import closing
from .market_data import FEEDS, read_snapshot


def age(value, now):
    instant = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if instant.tzinfo is None:
        if len(value) != 10:
            raise ValueError("Missing timezone")
        instant = instant.replace(tzinfo=timezone.utc)
    return (now - instant).total_seconds()


def check(directory, symbol, now, max_attempt_age, max_quote_age):
    try:
        row = next(r for r in read_snapshot(directory)["series"] if r["symbol"] == symbol)
        attempt = row["lastAttempt"]
        if not attempt or attempt["status"] not in ("saved", "unchanged"):
            return "retrieval-failed"
        if not 0 <= age(attempt["retrievedAt"], now) <= max_attempt_age:
            return "attempt-overdue-or-invalid"
        if not 0 <= age(row["observation"]["observedAt"], now) <= max_quote_age:
            return "observation-stale-or-invalid"
    except (OSError, ValueError, TypeError, KeyError, AttributeError, StopIteration):
        return "snapshot-unavailable"
    return "healthy"


def monitor(directory, state, symbol, now, max_attempt_age, max_quote_age, emit):
    if symbol not in FEEDS or min(max_attempt_age, max_quote_age) <= 0:
        raise ValueError("Choose a supported market and positive age limits")
    status = check(directory, symbol, now, max_attempt_age, max_quote_age)
    with closing(sqlite3.connect(state)) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS alerts(symbol TEXT PRIMARY KEY, status TEXT NOT NULL)")
        db.execute("BEGIN IMMEDIATE")
        old = db.execute("SELECT status FROM alerts WHERE symbol=?", (symbol,)).fetchone()
        if (old[0] if old else "healthy") != status:
            emit({"symbol": symbol, "status": status, "checked_at": now.isoformat()})
            db.execute("INSERT OR REPLACE INTO alerts VALUES (?,?)", (symbol, status))
    return status


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("directory", type=Path)
    cli.add_argument("symbol", choices=FEEDS)
    cli.add_argument("--state", required=True, type=Path)
    cli.add_argument("--attempt-seconds", required=True, type=int)
    cli.add_argument("--quote-seconds", required=True, type=int)
    args = cli.parse_args()
    status = monitor(args.directory, args.state, args.symbol, datetime.now(timezone.utc),
                     args.attempt_seconds, args.quote_seconds,
                     lambda event: print(json.dumps(event), flush=True))
    raise SystemExit(int(status != "healthy"))
