"""Offline cross-checks for the #135 working register. Read the checked-in files only."""

from __future__ import annotations

import csv
import hashlib
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent
QA = "6308ab21a3982bd859aa91b75ea820c349a5f285"
HEAD = "a0b0e0d3e04f76ac087cd5fd41772d8051531de0"


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def contents(root):
    return sorted(
        p for p in root.rglob("*")
        if p.is_file() and p != root / "SHA256SUMS"
        and "__pycache__" not in p.parts and p.suffix != ".pyc"
    )


def check_files(root):
    expected = [digest(p) + "  " + p.relative_to(root).as_posix() for p in contents(root)]
    actual = (root / "SHA256SUMS").read_text(encoding="ascii").splitlines()
    require(sorted(expected) == sorted(actual), f"File or digest mismatch under {root.name}")


def table(path, *keys):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream, strict=True)
        require(reader.fieldnames and len(set(reader.fieldnames)) == len(reader.fieldnames),
                f"Missing or duplicate header in {path.name}")
        data = {}
        for row in reader:
            require(None not in row and None not in row.values(), f"Row width in {path.name}")
            parts = tuple(row[k] for k in keys)
            key = parts[0] if len(parts) == 1 else parts
            require(all(parts) and key not in data, f"Empty or repeated key {key} in {path.name}")
            data[key] = row
    return data


def check_aliases(root, records, routes):
    initial = table(root / "batch1/source-index.csv", "source_url")
    byline = table(root / "batch5/a15/sources.csv", "source_url")
    sources = table(root / "sources.csv", "source_url")
    require(initial.keys() == byline.keys() == sources.keys() and len(sources) == 1062,
            "Source coverage")
    tasks = table(root / "batch1/occurrences.csv", "occurrence_id")
    history = table(root / "batch5/a15/occurrences.csv", "occurrence_id")
    working = table(root / "coverage.csv", "occurrence_id")
    require(tasks.keys() == history.keys() == working.keys() and len(working) == 1045,
            "Occurrence coverage")
    checked = table(root / "batch6/a17/checked.csv", "occurrence_id")
    require(checked.keys() == {k for k, v in tasks.items() if v["checkbox"] == "checked"},
            "Checked review coverage")
    require(Counter(x["disposition"] for x in checked.values()) ==
            {"CORROBORATED_SCOPE": 56, "PARTIAL": 199, "UNVERIFIED": 101, "RECONCILE": 22},
            "Claim counts")
    by_url = Counter(row["source_url"] for row in tasks.values())
    by_id = {}
    for url, entry in sources.items():
        n = entry["artifact"]
        uid = "SRC-" + hashlib.sha256(url.encode()).hexdigest()[:16]
        require(entry["source_id"] == uid and uid not in by_id, f"Source identity {url}")
        by_id[uid] = url
        require(n == byline[url]["artifact"] == initial[url]["artifact"] and
                records[n]["url"] == url.split("#")[0] and initial[url]["kind"] == entry["kind"]
                and byline[url]["source_updated"] == entry["refreshed"], f"Source linkage {url}")
        require(int(entry["occurrences"]) == int(initial[url]["checkbox_count"]) == by_url[url]
                and entry["next_action"] and entry["disposition"], f"Source disposition {url}")
        issue = entry["proposed_issue"]
        require(records[issue]["kind"] == "issue" and records[issue]["state"] == "OPEN",
                f"Invalid review issue for {url}")
        if n in routes:
            require(routes[n]["proposed_review_issue"] == issue, f"Source routing {url}")

    used = Counter()
    queues = Counter()
    for key, task in tasks.items():
        row, record = working[key], history[key]
        url = task["source_url"]
        require(by_id[row["source_id"]] == url and record["source_url"] == url and
                row["artifact"] == task["artifact"] == record["artifact"] == sources[url]["artifact"]
                and task["line"] == row["line"] == record["line"] and int(row["line"]) > 0 and
                task["checkbox"] == record["checkbox"] and
                row["text_group"] == record["text_group"] == task["text_group"], f"Alias {key}")
        require(row["working_key"] == (task["canonical_task_id"] or key) and
                row["proposed_issue"] == sources[url]["proposed_issue"] and
                row["acceptance"] == "pending" and row["triage_role"], f"Working route {key}")
        used[row["working_key"]] += 1
        if key in checked:
            result = checked[key]
            require(all(result[k] == row[k] for k in ("working_key", "line", "proposed_issue"))
                    and result["source_url"] == url and result["acceptance"] == "pending"
                    and result["suggested_amendment"] and result["observed"] and result["evidence_url"],
                    f"Checked review {key}")
            expected = "checked claim"
        else:
            expected = "open unchecked" if task["state"] == "OPEN" else "historical unchecked"
        require(row["queue"] == expected, f"Queue {key}")
        queues[expected] += 1
    require(queues == {"checked claim": 378, "open unchecked": 560, "historical unchecked": 107},
            "Queue totals")
    require(len(used) == 1036 and {k: v for k, v in used.items() if v > 1} ==
            {f"TRADE-132-T{i:03d}": 2 for i in range(1, 10)}, "Mirror grouping")
    for item in table(root / "batch5/a15/recovery.csv", "legacy_pr").values():
        for side, number in (("issue", "132"), ("pr", "133")):
            entry = working[item[side + "_occurrence_id"]]
            require(entry["artifact"] == number and entry["working_key"] == item["canonical_task_id"]
                    and entry["line"] == item[side + "_line"], "Recovery identity")
    pins = table(root / "pins.csv", "source_id", "line", "blob_url")
    for pin in pins.values():
        url = by_id[pin["source_id"]]
        require(sources[url]["artifact"] == pin["artifact"], "Pin source")
        if pin["occurrence_id"]:
            original = tasks[pin["occurrence_id"]]
            require(original["source_url"] == url and original["line"] == pin["line"], "Pin line")
    require(Counter(p["check"] for p in pins.values()) ==
            {"blob exists": 488, "range in bounds": 994, "outside file": 4}, "Pin results")


def check_records(root):
    records = table(root / "batch5/a15/records.csv", "artifact")
    routes = table(root / "pr-routes.csv", "pr")
    require(Counter(r["kind"] for r in records.values()) == {"issue": 39, "PR": 89}
            and routes.keys() == {k for k, r in records.items() if r["kind"] == "PR"}, "Records")
    require(records["135"]["issue_parent"].lstrip("#") == "51" and
            records["132"]["issue_parent"].lstrip("#") == "135", "Issue hierarchy")
    recover = table(root / "batch5/a15/recovery.csv", "legacy_pr")
    require(len(recover) == 21 and {k for k, r in routes.items() if r["recovery_key"]} == recover.keys(),
            "Recovery PR set")
    for n, r in routes.items():
        require(r["head_at_recheck"] == records[n]["head_sha"] and
                r["source_url"] == records[n]["url"], f"PR identity {n}")
        if n in recover:
            require(r["proposed_review_issue"] == "132" and
                    r["recovery_key"] == recover[n]["canonical_task_id"], f"Recovery route {n}")
    require(routes["136"]["head_at_recheck"] == HEAD, "Capture revision")
    branches = table(root / "batch1/a03/branches.csv", "branch")
    require(len(branches) == 87 and branches["qa/fe-localhost-eye-test-v2"]["tip"] == QA,
            "Branch register")
    links = table(root / "relations.csv", "issue", "pr")
    require(Counter(r["strongest_signal"] for r in links.values()) ==
            {"closing relationship": 31, "development branch": 6, "mention": 455, "timeline": 78},
            "Relationship counts")
    for (i, p), rel in links.items():
        require(records[i]["kind"] == "issue" and records[i]["url"] == rel["issue_url"] and
                routes[p]["source_url"] == rel["pr_url"], f"Relationship {i}/{p}")
        expected = ("closing relationship" if rel["closing_reference"] == "yes" else
                    "development branch" if rel["branch_match"] == "yes" else
                    "mention" if rel["mention"] == "yes" else "timeline")
        require(expected == rel["strongest_signal"] and
                (expected != "timeline" or int(rel["cross_reference_count"]) > 0),
                f"Relationship strength {i}/{p}")
    exceptions = table(root / "scope-exceptions.csv", "kind", "record")
    require(Counter(k for k, _ in exceptions) == {"issue": 16, "PR": 25, "branch": 6},
            "Scope exceptions")
    threads = table(root / "batch6/threads.csv", "thread_url")
    require(len(threads) == 10 and threads.keys() ==
            table(root / "batch1/a02/threads.csv", "thread_url").keys(), "Review threads")
    for row in threads.values():
        require(row["thread_state"] == "open" and row["head_at_recheck"] ==
                routes[row["pr"]]["head_at_recheck"] and (root / row["local_evidence"]).is_file(),
                "Review evidence")
    tests = table(root / "batch3/browser.csv", "file", "line", "test")
    require(len(tests) == 151 and all("passed" in [x[k] for k in
            ("default", "finance_pilot", "seeded_accounts")] for x in tests.values()), "Browser coverage")
    return records, routes


def verify(root=ROOT):
    check_files(root)
    check_files(root / "batch1")
    annotation = json.loads((root / "aap.json").read_bytes())
    require(annotation["revision"] == QA and annotation["source"]["revision"] == HEAD
            and annotation["conformance_level"] == "L1" and annotation["claim_status"] == "INFERRED"
            and annotation["lifecycle_status"] == "DRAFT", "AAP status")
    check_aliases(root, *check_records(root))


if __name__ == "__main__":
    verify()
    print("128 records, 1,062 sources, 1,045 occurrences, 378 checked reviews and 570 links agree.")
