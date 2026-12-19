"""Reproduce the static document checks for the PR 87 review, without network access.

Run from anywhere inside a Trade checkout containing the publication commit.
This inspects one Markdown snapshot. It does not validate AAP records, execute
the mapped tests, or assess an adopter's conformance.

OpenAI Codex (GPT-6), 2026-12-16. Role: review tooling for this snapshot only.
"""

import hashlib
import json
import re
import subprocess
from collections import Counter


BASE = "38e327789fd2428c9e2a5eb686c8dac6b6af011c"
HEAD = "98c687bfb2ff2200516fe62b32e0bbb0663ab19d"
DOC = "docs/AAP_V1.2.2.md"
BLOB = "d94038be21f3a0e8b137e108e01c9725761f2721"
DIGEST = "acc7480d164cba8e216f5579d3890784b8e05f6f8d13e213db5980c0ee151678"


def git(*args):
    return subprocess.check_output(["git", *args])


def require(ok, description):
    if not ok:
        raise ValueError(description)


def unique_keys(pairs):
    obj = dict(pairs)
    require(len(obj) == len(pairs), "Duplicate member in the JSON example")
    return obj


def inspect_tables(text):
    section = text.split("## 10. Validation and Acceptance Checks", 1)[1]
    section = section.split("## 11. Conformance Levels", 1)[0]
    rules, rest = section.split("### 10.1 ", 1)
    negatives, mapping = rest.split("### 10.2 ", 1)
    expected = [f"VAL-{i:02}" for i in range(1, 18)]
    for group, part in (("rules", rules), ("negative inventory", negatives),
                        ("mapping", mapping)):
        ids = re.findall(r"^(?:\| |\- )(VAL-\d{2})\b", part, re.M)
        require(ids == expected, f"Unexpected order, omissions or duplicates in {group}")
    rows = []
    for key in expected:
        spec = next(line for line in negatives.splitlines() if line.startswith("- " + key + ":"))
        mapped = next(line for line in mapping.splitlines() if line.startswith("| " + key + " |"))
        pattern = r"\bTC-\d{2}N\d*\b"
        stated = re.findall(pattern, spec)
        listed = re.findall(pattern, mapped)
        positive = re.findall(r"\bTC-\d{2}P\b", mapped)
        stem = "TC-" + key[-2:]
        require(positive == [stem + "P"], f"Wrong positive case for {key}")
        require(stated and Counter(stated) == Counter(listed), f"Negative mismatch for {key}")
        require(len(set(stated)) == len(stated), f"Repeated negative ID for {key}")
        require(all(case.startswith(stem + "N") for case in stated), f"Wrong owner for {key}")
        rows.append({"rule": key, "positive": positive[0], "negative": stated})
    require(sum(len(r["negative"]) for r in rows) == 38, "Changed negative case count")
    return rows


def inspect_example(text):
    examples = re.findall(r"^`{3}json\n(.*?)^`{3}$", text, re.M | re.S)
    require(len(examples) == 1, "Expected a single JSON example")
    example = json.loads(examples[0], object_pairs_hook=unique_keys)
    fields = text.split("### 7.1 Logical field table", 1)[1].split("#### 7.1.1", 1)[0]
    known = set(re.findall(r"^\| ([a-z_]+) \|", fields, re.M))
    relationships = text.split("## 8. Relationship Model", 1)[1].split("## 9.", 1)[0]
    defined = set(re.findall(r"^\| ([a-z_]+) \|", relationships, re.M))
    used = {item["type"] for item in example["relationships"]}
    return {
        "top_level_keys": len(example),
        "fields_missing_from_example": sorted(known - example.keys()),
        "fields_outside_table": sorted(example.keys() - known),
        "relationship_types_used_but_not_listed": sorted(used - defined),
        "extensions_permitted": "MAY extend the vocabulary" in relationships,
        "decision": example["decision"],
        "criterion_ref": example["criterion_ref"],
        "validation_results": [item["result"] for item in example["validation_refs"]],
    }


def main():
    require(git("rev-parse", HEAD + "^").decode().strip() == BASE, "Wrong parent")
    require(git("diff", "--name-status", BASE, HEAD).decode().strip() == "A\t" + DOC,
            "Scope differs from the one-file publication")
    require(git("rev-parse", HEAD + ":" + DOC).decode().strip() == BLOB, "Wrong blob")
    data = git("show", HEAD + ":" + DOC)
    digest = hashlib.sha256(data).hexdigest()
    require(digest == DIGEST, "The publication bytes differ from the review snapshot")
    text = data.decode("utf-8")
    rows = inspect_tables(text)
    print(json.dumps({
        "scope": "Static publication checks only. No conformance tests were executed.",
        "base": BASE, "commit": HEAD, "file": DOC, "git_blob": BLOB, "sha256": digest,
        "bytes": len(data), "characters": len(text), "lines": len(text.splitlines()),
        "markdown_links_to_github": text.count("](https://github.com/"),
        "hard_break_lines": [i for i, line in enumerate(text.splitlines(), 1)
                             if line.endswith("  ")],
        "illustration": inspect_example(text),
        "rules": len(rows), "positive_ids": len(rows),
        "negative_ids": sum(len(row["negative"]) for row in rows),
        "mapping": rows,
        "ai_transparency": {
            "tool": "OpenAI Codex", "model": "GPT-6", "role": "Technical reviewer",
            "date_utc": "2026-12-16", "scope": "Static publication inventory only",
        },
    }, indent=2))


if __name__ == "__main__":
    main()
