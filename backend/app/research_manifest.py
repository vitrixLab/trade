"""Offline consistency checks for schema-validated research manifests."""

import re
from datetime import datetime
from hashlib import sha256


def _timestamp_key(value: str) -> tuple[datetime, str]:
    # Preserve RFC 3339 fractional precision beyond datetime's microseconds.
    fraction = re.search(r"\.([0-9]+)", value)
    time = datetime.fromisoformat(value.upper().replace("Z", "+00:00"))
    return time.replace(microsecond=0), fraction[1].rstrip("0") if fraction else ""


def _artifact_conflicts(artifacts: list, label: str) -> list[str]:
    digests = {}
    errors = []
    for index, artifact in enumerate(artifacts):
        digest = artifact.get("sha256")
        if digest is not None and digests.setdefault(artifact["path"], digest) != digest:
            errors.append(f"{label}[{index}].sha256: conflicts with an earlier digest for this path")
    return errors


def manifest_consistency_errors(manifest: dict) -> list[str]:
    """Check relationships after schema validation with RFC 3339 format checks."""
    errors = []
    for index, dataset in enumerate(manifest["datasets"]):
        label = f"datasets[{index}]"
        window = dataset["observation_window"]
        if _timestamp_key(window["start"]) > _timestamp_key(window["end"]):
            errors.append(f"{label}.observation_window: start must not follow end")
        errors.extend(_artifact_conflicts(dataset["artifacts"], f"{label}.artifacts"))
    errors.extend(_artifact_conflicts(manifest["outputs"], "outputs"))

    previous_test_start = previous_test_end = None
    for index, fold in enumerate(manifest["splits"]):
        label = f"splits[{index}]"
        previous_end = None
        for phase in ("train", "validation", "test"):
            window = fold[phase]
            if window is None:
                continue
            start = _timestamp_key(window["start"])
            end = _timestamp_key(window["end"])
            if start >= end:
                errors.append(f"{label}.{phase}: start must precede end")
            if previous_end is not None and start < previous_end:
                errors.append(f"{label}.{phase}: overlaps or precedes the preceding phase")
            previous_end = end

        test_start = _timestamp_key(fold["test"]["start"])
        if previous_test_start is not None and test_start < previous_test_start:
            errors.append(f"{label}.test: folds must be listed in test-start order")
        elif previous_test_end is not None and test_start < previous_test_end:
            errors.append(f"{label}.test: overlaps the preceding test window")
        previous_test_start = test_start
        previous_test_end = _timestamp_key(fold["test"]["end"])

    if manifest["status"] != "planned":
        if _timestamp_key(manifest["finished_at"]) < _timestamp_key(manifest["started_at"]):
            errors.append("finished_at: must not precede started_at")
    return errors


def artifact_digest_matches(artifact: dict, content: bytes) -> bool:
    """Compare a recorded digest with caller-supplied bytes without opening a reference."""
    return artifact.get("sha256") == sha256(content).hexdigest()
