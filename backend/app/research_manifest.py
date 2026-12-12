"""Offline consistency checks for schema-validated research manifests."""

import re
from datetime import datetime
from hashlib import sha256


def _timestamp_key(value: str) -> tuple[datetime, str]:
    # Preserve RFC 3339 fractional precision beyond datetime's microseconds.
    fraction = re.search(r"\.([0-9]+)", value)
    time = datetime.fromisoformat(value.upper().replace("Z", "+00:00"))
    if time.utcoffset() is None:
        raise ValueError("Timestamps must include an offset")
    return time.replace(microsecond=0), fraction[1].rstrip("0") if fraction else ""


def _artifact_conflicts(artifacts: list, label: str, digests: dict) -> list[str]:
    errors = []
    for index, artifact in enumerate(artifacts):
        digest = artifact.get("sha256")
        if digest is not None and digests.setdefault(artifact["path"], digest.lower()) != digest.lower():
            errors.append(f"{label}[{index}].sha256: conflicts with an earlier digest for this path")
    return errors


def split_consistency_errors(splits: list, *, parse_time=_timestamp_key) -> list[str]:
    """Apply the same half-open fold rules with the consumer's timestamp precision."""
    errors = []
    previous_test_start = previous_test_end = None
    for index, fold in enumerate(splits):
        label = f"splits[{index}]"
        previous_end = None
        for phase in ("train", "validation", "test"):
            window = fold[phase]
            if phase == "validation" and window is None:
                continue
            if not isinstance(window, dict):
                errors.append(f"{label}.{phase}: expected a time window")
                continue
            start = parse_time(window["start"])
            end = parse_time(window["end"])
            if start >= end:
                errors.append(f"{label}.{phase}: start must precede end")
            if previous_end is not None and start < previous_end:
                errors.append(f"{label}.{phase}: overlaps or precedes the preceding phase")
            previous_end = end

        if not isinstance(fold["test"], dict):
            continue
        test_start = parse_time(fold["test"]["start"])
        if previous_test_start is not None and test_start < previous_test_start:
            errors.append(f"{label}.test: folds must be listed in test-start order")
        elif previous_test_end is not None and test_start < previous_test_end:
            errors.append(f"{label}.test: overlaps the preceding test window")
        previous_test_start = test_start
        previous_test_end = parse_time(fold["test"]["end"])
    return errors


def manifest_consistency_errors(manifest: dict) -> list[str]:
    """Check relationships after schema validation with RFC 3339 format checks."""
    try:
        return _check_manifest(manifest)
    except (KeyError, TypeError, ValueError, OverflowError) as exc:
        return [f"Invalid manifest structure or timestamp: {exc}"]


def _check_manifest(manifest: dict) -> list[str]:
    errors = []
    digests = {}
    for index, dataset in enumerate(manifest["datasets"]):
        label = f"datasets[{index}]"
        window = dataset["observation_window"]
        if _timestamp_key(window["start"]) > _timestamp_key(window["end"]):
            errors.append(f"{label}.observation_window: start must not follow end")
        errors.extend(_artifact_conflicts(dataset["artifacts"], f"{label}.artifacts", digests))
    errors.extend(_artifact_conflicts(manifest["outputs"], "outputs", digests))

    errors.extend(split_consistency_errors(manifest["splits"]))

    if manifest["status"] != "planned":
        if _timestamp_key(manifest["finished_at"]) < _timestamp_key(manifest["started_at"]):
            errors.append("finished_at: must not precede started_at")
    return errors


def artifact_digest_matches(artifact: dict, content: bytes) -> bool:
    """Compare a recorded digest with caller-supplied bytes without opening a reference."""
    digest = artifact.get("sha256")
    return isinstance(digest, str) and digest.lower() == sha256(content).hexdigest()
