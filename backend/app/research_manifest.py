"""Offline consistency checks for schema-validated research manifests."""

import re
from datetime import datetime, timezone
from decimal import Decimal
from hashlib import sha256

from jsonschema import Draft202012Validator, FormatChecker
from referencing import Registry, Resource


_RFC3339 = re.compile(
    r"^(?P<base>\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})"
    r"(?:\.(?P<fraction>\d+))?"
    r"(?P<offset>Z|[+-]\d{2}:\d{2})$"
)


def _timestamp_key(value: str) -> tuple[datetime, Decimal]:
    match = _RFC3339.fullmatch(value.upper())
    if match is None:
        raise ValueError(f"invalid RFC 3339 timestamp: {value}")
    offset = match.group("offset")
    offset_text = "+00:00" if offset == "Z" else offset
    time = datetime.fromisoformat(match.group("base") + offset_text).astimezone(timezone.utc)
    fraction = Decimal("0." + match.group("fraction")) if match.group("fraction") else Decimal(0)
    return time.replace(microsecond=0), fraction


def build_research_manifest_validator(schema: dict, common: dict) -> Draft202012Validator:
    """Build a format-checking validator with the external common schema registered."""
    schema_resource = Resource.from_contents(schema)
    common_resource = Resource.from_contents(common)
    registry = (
        Registry()
        .with_resource(schema["$id"], schema_resource)
        .with_resource(common["$id"], common_resource)
        .with_resource("common.schema.json", common_resource)
    )
    return Draft202012Validator(
        schema,
        registry=registry,
        format_checker=FormatChecker(),
    )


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

    previous_test_start = None
    previous_test_end = None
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

        test_window = fold["test"]
        test_start = _timestamp_key(test_window["start"])
        test_end = _timestamp_key(test_window["end"])
        if previous_test_start is not None and test_start < previous_test_start:
            errors.append(f"{label}.test: folds must be listed in test-start order")
        if previous_test_end is not None and test_start < previous_test_end:
            errors.append(f"{label}.test: overlaps or precedes the preceding test-window end")
        previous_test_start = test_start
        previous_test_end = test_end

    if manifest["status"] != "planned":
        if _timestamp_key(manifest["finished_at"]) < _timestamp_key(manifest["started_at"]):
            errors.append("finished_at: must not precede started_at")
    return errors


def artifact_digest_matches(artifact: dict, content: bytes) -> bool:
    """Compare a recorded digest with caller-supplied bytes without opening a reference."""
    return artifact.get("sha256") == sha256(content).hexdigest()
