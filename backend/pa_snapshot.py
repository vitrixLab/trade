"""Read-only PythonAnywhere snapshot check. No application imports or provider calls."""

import argparse
import json
import re
import sys
from collections import Counter
from datetime import date, datetime, timezone
from pathlib import Path


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def instant(value):
    try:
        result = datetime.fromisoformat(value)
        require(result.tzinfo is not None, "timezone required")
        return result.astimezone(timezone.utc)
    except (TypeError, ValueError, OverflowError):
        raise ValueError("expected a timezone-aware timestamp") from None


def observed_at(symbol, value):
    if symbol == "EURUSD" and isinstance(value, str) and len(value) == 10:
        day = date.fromisoformat(value)
        require(day.isoformat() == value, "expected YYYY-MM-DD")
        require(day <= datetime.now(timezone.utc).date(), "future reference date")
        return "date " + day.isoformat()
    return instant(value).isoformat()


def summarize(doc):
    require(isinstance(doc, dict) and doc.get("currency") == "USD", "expected USD")
    rows = doc.get("series")
    require(isinstance(rows, list) and rows, "missing series")
    seen = set()
    results = []
    for row in rows:
        require(isinstance(row, dict), "invalid row")
        symbol = row.get("symbol")
        require(isinstance(symbol, str) and re.fullmatch(r"[A-Z0-9]{1,9}USD", symbol), "invalid symbol")
        require(symbol not in seen, "duplicate symbol")
        seen.add(symbol)
        attempt = row.get("lastAttempt")
        observation = row.get("observation")
        status = attempted = observed = retrieved = "missing"
        if attempt is not None:
            require(isinstance(attempt, dict), "invalid attempt")
            status = attempt.get("status")
            require(status in ("saved", "unchanged", "empty", "error"), "invalid status")
            latest = instant(attempt.get("retrievedAt"))
            attempted = latest.isoformat()
        if status in ("saved", "unchanged"):
            require(observation is not None, "successful attempt without observation")
        if observation is not None:
            require(isinstance(observation, dict) and attempt is not None, "invalid or orphan observation")
            when = instant(observation.get("retrievedAt"))
            # History orders by provider date. A later poll can return an older trade.
            require(when <= latest, "observation retrieval follows latest attempt")
            observed = observed_at(symbol, observation.get("observedAt"))
            retrieved = when.isoformat()
        state = "absent"
        if "minuteBaseline" in row:
            state = "present-null" if row["minuteBaseline"] is None else "populated"
        results.append((symbol, status, attempted, observed, retrieved, state))
    return results


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path, help="confirmed latest.json path")
    path = parser.parse_args(argv).snapshot
    try:
        require(not any(p.is_symlink() for p in (path, *path.parents)), "symlink")
        require(path.is_file(), "expected snapshot file")
        results = summarize(json.loads(path.read_bytes()))
    except (OSError, ValueError, RecursionError):
        # Avoid leaking paths, raw provider data or decoder exceptions into tickets.
        print("STOP: check snapshot path, JSON, series and timestamps privately.", file=sys.stderr)
        return 1
    counts = Counter(row[-1] for row in results)
    print("Series:", len(results))
    for state in ("absent", "present-null", "populated"):
        print(state, counts[state])
    print("Symbol | status | attempt UTC | observed date or UTC | observation retrieval UTC | baseline field")
    for record in results:
        print(*record, sep=" | ")
    return 0


if __name__ == "__main__":
    sys.exit(main())
