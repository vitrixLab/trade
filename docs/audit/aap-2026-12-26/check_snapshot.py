"""Check the dated TR-01 capture offline. No GitHub credentials are needed."""

import csv
import hashlib
import json
import re
from collections import Counter
from operator import itemgetter
from pathlib import Path


ROOT = Path(__file__).resolve().parent
REVISION = "6308ab21a3982bd859aa91b75ea820c349a5f285"
COUNTS = {"records": 126, "tasks": 1038, "sources": 1053, "relations": 487,
          "threads": 8, "branches": 86}
# GitHub isCrossRepository at capture. records.csv lacks the head repository,
# so a fork's branch name alone must never create a local development link.
FORK_PRS = {"5", "16", "26", "27", "65", "118", "119"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def load(name, *keys):
    with (ROOT / f"{name}.csv").open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.DictReader(stream, strict=True))
    require(all(None not in row and None not in row.values() for row in rows),
            f"{name}: malformed row")
    require(all(row[k] for row in rows for k in keys), f"{name}: empty identifier")
    key = itemgetter(*keys)
    index = {key(row): row for row in rows}
    require(len(index) == len(rows) == COUNTS[name],
            f"{name}: duplicate identifier or unexpected row count")
    return index


def check_branch_links(branches, records):
    for field, kind, reverse in (
        ("linked_issues", "issue", "development_branches"),
        ("pr_heads", "PR", "head"),
    ):
        expected = set()
        for number, record in records.items():
            if record["kind"] != kind or number in FORK_PRS:
                continue
            names = record[reverse].split()
            require(len(set(names)) == len(names),
                    f"#{number} {reverse}: duplicate branch")
            if kind == "PR":
                require(len(names) == 1, f"#{number} head: expected one branch")
            expected.update((name, number) for name in names)
        seen = set()
        for name, row in branches.items():
            prefix = f"{name} {field}: "
            for tag in row[field].split():
                require(re.fullmatch(r"#[1-9][0-9]*", tag), prefix + f"malformed {tag}")
                number = tag[1:]
                require((name, number) not in seen, prefix + f"duplicate {tag}")
                require(number in records, prefix + f"unknown record {tag}")
                require(records[number]["kind"] == kind, prefix + f"wrong kind {tag}")
                require(number not in FORK_PRS, prefix + f"fork {tag}")
                # A branch can advance after merge. Compare names, not tip SHAs.
                require((name, number) in expected, prefix + f"wrong branch {tag}")
                seen.add((name, number))
        for name, number in sorted(expected - seen):
            raise ValueError(f"{name} {field}: missing reference #{number}")


def main():
    names = sorted(["plan.json"] + [f"{name}.csv" for name in COUNTS])
    manifest = (ROOT / "SHA256SUMS").read_text(encoding="ascii").splitlines()
    expected = [hashlib.sha256((ROOT / name).read_bytes()).hexdigest() + "  " + name
                for name in names]
    require(manifest == expected, "Snapshot integrity check failed. Inspect SHA256SUMS.")

    plan = json.loads((ROOT / "plan.json").read_text(encoding="utf-8"))
    require(plan["revision"] == plan["source"]["revision"] == REVISION and
            plan["id"] == "QA-TRACE-20261226" and plan["schema_version"] == "1.2.2" and
            plan["conformance_level"] == "L1" and plan["claim_status"] == "PLANNED" and
            plan["lifecycle_status"] == "DRAFT", "Unexpected plan metadata")

    records = load("records", "number")
    sources = load("sources", "source_url")
    tasks = load("tasks", "occurrence_id")
    threads = load("threads", "url")
    branches = load("branches", "branch")
    require(branches["qa/fe-localhost-eye-test-v2"]["tip"] == REVISION, "QA tip mismatch")
    require(Counter(r["kind"] for r in records.values()) == {"issue": 38, "PR": 88},
            "Artifact counts disagree")
    check_branch_links(branches, records)
    for url, source in sources.items():
        record = records[source["artifact"]]
        require(url.split("#")[0] == record["url"], f"Mislinked source {url}")
    by_record = Counter()
    by_url = Counter()
    for key, row in tasks.items():
        url = row["source_url"]
        require(sources[url]["artifact"] == row["artifact"] and
                sources[url]["kind"] == row["source"], f"Mislinked task {key}")
        by_url[url] += 1
        by_record[row["artifact"], row["checkbox"]] += 1
    for url, source in sources.items():
        require(by_url[url] == int(source["checkbox_count"]), f"Task count mismatch at {url}")
    require(Counter(t["checkbox"] for t in tasks.values()) == {"checked": 377, "unchecked": 661},
            "Unexpected checkbox totals")
    require(len({t["text_group"] for t in tasks.values()}) == 912, "Text groups changed")
    thread_counts = Counter(t["pr"] for t in threads.values())
    for url, row in threads.items():
        require(sources[url]["artifact"] == row["pr"] and sources[url]["kind"] == "inline",
                f"Review thread has no matching comment {url}")
    for number, record in records.items():
        require(sources[record["url"]]["kind"] == "body", f"Missing body for #{number}")
        require(thread_counts[number] == int(record["open_threads"]), f"Threads on #{number}")
        for status in ("checked", "unchecked"):
            require(by_record[number, status] == int(record[status]), f"{status} on #{number}")
        if record["parent"]:
            require(records[record["parent"]]["kind"] == "issue", f"Invalid parent for #{number}")
    for link in load("relations", "issue", "pr").values():
        for key, kind in (("issue", "issue"), ("pr", "PR")):
            target = records[link[key]]
            require(target["kind"] == kind and target["url"] == link[key + "_url"],
                    f"Incorrect {kind} in relationship {link}")
    print("TR-01 verified locally: seven digests and six related registers agree.")


if __name__ == "__main__":
    main()
