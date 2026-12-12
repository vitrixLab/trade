"""Inspect a local fixture's as-of inputs at chronological test decisions."""

import argparse
from datetime import timezone

from .precise_time import parse_instant
from decimal import Decimal, InvalidOperation
import json
from pathlib import Path
import sys


def instant(text):
    value = parse_instant(text)
    if value.utcoffset() is None:
        raise ValueError("Timestamps must include an offset")
    return value.astimezone(timezone.utc)


def utc_text(value):
    return value.isoformat().replace("+00:00", "Z")


def index_editions(rows, time_field, value_field):
    editions = {}
    for row in rows:
        instrument = row["instrument_id"]
        effective = instant(row[time_field])
        available = instant(row["available_at"])
        key = (instrument, effective, available)
        if key in editions:
            raise ValueError(f"Duplicate {time_field} edition for {instrument}")

        value = row[value_field]
        if value_field == "close":
            if available < effective:
                raise ValueError("A close cannot be available before it was observed")
            if not isinstance(value, str):
                raise ValueError("A close must be a positive finite decimal string")
            price = Decimal(value)
            if not price.is_finite() or price <= 0:
                raise ValueError("A close must be a positive finite decimal string")
        elif type(value) is not bool:
            raise ValueError("Eligibility must be a boolean")
        editions[key] = value
    return editions


def as_of(eligibility, observations, decision, expected_close):
    # Sort by effective time and then by availability, so later visible
    # editions replace earlier ones independently of the input record order.
    membership = {}
    for (instrument, effective, available), eligible in sorted(eligibility.items()):
        if effective <= decision and available <= decision:
            membership[instrument] = eligible

    histories = {instrument: {} for instrument, eligible in membership.items() if eligible}
    for (instrument, observed, available), close in sorted(observations.items()):
        if instrument in histories and observed <= expected_close and available <= decision:
            histories[instrument][observed] = {
                "observed_at": utc_text(observed),
                "available_at": utc_text(available),
                "close": close,
            }

    return {
        "decision_at": utc_text(decision),
        "expected_close_at": utc_text(expected_close),
        "histories": {instrument: list(editions.values()) for instrument, editions in histories.items()},
        "missing_expected_close": [
            instrument for instrument, editions in histories.items() if expected_close not in editions
        ],
    }


def evaluate(fixture):
    eligibility = index_editions(fixture["eligibility"], "effective_at", "eligible")
    observations = index_editions(fixture["observations"], "observed_at", "close")
    decisions = {}
    for row in fixture["decisions"]:
        decision = instant(row["decision_at"])
        expected = instant(row["expected_close_at"])
        if decision in decisions or expected > decision:
            raise ValueError("Decisions must be unique and at or after their expected close")
        decisions[decision] = expected

    results = []
    previous_test_end = None
    for fold in fixture["splits"]:
        members = {}
        previous_end = None
        for phase in ("train", "validation", "test"):
            if phase == "validation" and fold[phase] is None:
                members[phase] = []
                continue
            start, end = (instant(fold[phase][edge]) for edge in ("start", "end"))
            if start >= end or (previous_end is not None and start < previous_end):
                raise ValueError("Fold windows must be nonempty, chronological and disjoint")
            if phase == "test" and previous_test_end is not None and start < previous_test_end:
                raise ValueError("Test windows must be chronological and disjoint across folds")
            members[phase] = sorted(decision for decision in decisions if start <= decision < end)
            if not members[phase]:
                raise ValueError(f"{phase} window contains no decisions")
            previous_end = end
        previous_test_end = previous_end
        results.append({
            "train": [utc_text(decision) for decision in members["train"]],
            "validation": [utc_text(decision) for decision in members["validation"]],
            "test": [as_of(eligibility, observations, decision, decisions[decision])
                     for decision in members["test"]],
        })
    if not results:
        raise ValueError("At least one fold is required")
    return {"dataset_id": fixture["dataset_id"], "version": fixture["version"], "folds": results}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fixture", type=Path)
    args = parser.parse_args()
    try:
        fixture = json.loads(args.fixture.read_text(encoding="utf-8"))
        result = evaluate(fixture)
    except (OSError, KeyError, TypeError, ValueError, InvalidOperation) as exc:
        parser.error(str(exc))
    sys.stdout.buffer.write((json.dumps(result, indent=2, sort_keys=True) + "\n").encode("utf-8"))


if __name__ == "__main__":
    main()
