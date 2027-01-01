# Repository audit results · PR #136

**Six batches completed. Keep [#135](https://github.com/vitrixLab/trade/issues/135) open.** The audit accounts for all 1,045 checklist occurrences. The current release still has independently reproduced defects, missing decisions and evidence gaps. No original checkboxes, assignments, review states or deployment settings changed.

Start with [14 regression cases](batch6/a16/evidence.csv), [checked claims](batch6/a17/checked.csv) and [47 scope exceptions](scope-exceptions.csv). The [proposed review order](batch6/README.md#proposed-review-sequence) puts persistence, rollback and duplicate AI requests first.

## What changed

- The [offline checker](../aap-2026-12-26/check_snapshot.py) rejects inconsistent branch references, including duplicate names on either side and a same-repository PR with zero or multiple heads. The historical CSVs, plan and checksums are unchanged.
- The [new working register](coverage.csv) preserves 378 checked, 560 open unchecked and 107 historical unchecked occurrences. Nine mirrored #132/#133 pairs share proposed identifiers. This yields 1,036 working keys. Other similar text remains separate pending decisions.
- The [browser register](batch3/browser.csv) covers 151 distinct repository tests across default, finance and seeded runs. Additional probes reproduced lost saved reports, lost reading reactions and indistinguishable forced-color keys. Passing tests alone do not establish release readiness.
- [A17](batch6/a17/README.md) corroborated the narrow scope of 56 checked lines, found partial support for 199, could not verify 101 and flagged 22 for reconciliation. All 378 await acceptance. A checked line can describe a historical document, a narrow test or a decision.

## Read the evidence

| Batch | Assignments | Primary use |
|---|---|---|
| [1 · Capture](batch1/README.md) | A01–A03 | Find the original [criterion and source line](batch1/occurrences.csv), matching records, duplicate wording and branch history. |
| [2 · API, access and deployment](batch2/README.md) | A04–A06 | Recheck UTC persistence, legacy constraints, workspace roles and Git rollback. |
| [3 · Browser and publishing](batch3/README.md) | A07–A09 | Review guest paths, accessibility, submission retries and isolated browser checks. |
| [4 · Finance and AI](batch4/README.md) | A10–A12 | Reproduce cutoff, model cost, request concurrency, approval and provenance cases using fixtures. |
| [5 · Governance](batch5/README.md) | A13–A15 | Inspect AAP revisions, setup and source credits, [who contributed](batch5/a15/records.csv) and [historical handoffs](batch5/a15/decisions.csv). |
| [6 · Verification](batch6/README.md) | A16–A18 | Review the independent checks, [ten open discussions](batch6/threads.csv), [preview failures](batch6/hosting.csv) and [file references](pins.csv). |

## Where work remains

[Issue #51](https://github.com/vitrixLab/trade/issues/51) coordinates the work. [#135](https://github.com/vitrixLab/trade/issues/135) owns reconciliation. [#132](https://github.com/vitrixLab/trade/issues/132) and [PR #133](https://github.com/vitrixLab/trade/pull/133) own the separate recovery proposal. The review dates below are suggestions. No person has accepted a new assignment through this report.

| Task | Result | Next decision proposed for 28 December 2026 UTC |
|---|---|---|
| TR-01 · Capture | The historical capture checks out and retains all 1,038 aliases. #135 contributed seven more. | Keep the dated evidence intact. |
| TR-02 · Ownership | All 74 open records have assignees, including the original 22 gaps. 73 are assigned to vitrixLab and one to lexusvp. | Confirm accountable people, backups and eligible reviewers separately. The 111 review events were comments. |
| TR-03 · Scope | [89 PR routes](pr-routes.csv) and [87 branch tips](batch1/a03/branches.csv) have a recorded purpose or question. [16 issues, 25 PRs and six branches](scope-exceptions.csv) require confirmation. | Recognize valid coordination-only exceptions. Confirm the proposed destinations. Two issues, #2 and #102, have linked branches without a matching PR. |
| TR-04 · Decisions | [All ten open threads](batch6/threads.md) have observations and proposed actions. The six failing open-PR check contexts belong to #65, #109 and #118. | Confirm fixes against their exact revisions. Address #134’s stored-history and request risks separately. Keep #132 open. |
| TR-05 · Coverage | [Every source](sources.csv) and [every occurrence](coverage.csv) has a working disposition. The 107 historical unchecked entries comprise 78 transferred, eight on superseded PRs and 21 on merged PRs. | Confirm implicit actions, compare the 47 uncertain repeated-text groups and preserve the [four conflicting states](batch5/a15/README.md#mixed-group-ed2de2264d7a28c9). |
| TR-06 · Evidence | All 378 checked claims have individual findings and proposed amendments. Specialist reports A04–A14 cite 425 distinct occurrences directly. | Seek criterion-specific evidence on the remaining 620 and resolve partial or conflicting findings. A routing label conveys no test result. |
| TR-07 · Recheck | [#132, #133 and #134](batch6/threads.md#governance-and-ci) were compared with the refreshed capture. All 487 dated relationship pairs remain in [570 current pairs](relations.csv). | Recheck changed revisions before acting on earlier evidence. No relationship or task was retired by this audit. |

## How to trace a line

1. Find the OBS identifier in [Batch 1](batch1/occurrences.csv). Join it to [coverage](coverage.csv) and [A15 history](batch5/a15/occurrences.csv). Follow the working key only where identity is established. The other keys retain occurrence identity.
2. For checked lines, join the same OBS identifier to [A17](batch6/a17/checked.csv). For any PR consult [its route](pr-routes.csv) and [all relationships](relations.csv). Review destinations refine A15’s historical coordination labels. All 311 source entries on the 21 legacy PRs now route to #132, including #66, #67 and #70.
3. Use the source identifier to look up [source metadata](sources.csv) and [literal file pins](pins.csv). Possible prose lines and triage roles are search aids. Read context before deciding. The screen flagged 624 prose sources, 117 mixed checklist and prose sources and 44 unclassified prose entries. Other rows distinguish hosting notices, empty bodies, thread roots and replies. No automated filter establishes that prose has no work.

## Snapshot and verification

The product comparison is [QA v2 6308ab2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285). The audit branch is `docs/135-aap-repository-traceability`. Batch 1 captured [adfe5c0](https://github.com/vitrixLab/trade/commit/adfe5c0af0ff5db3b47fc423949fabd29d197f8b). The second capture on 27 December at 16:36:03–16:36:27 UTC recorded [a0b0e0d](https://github.com/vitrixLab/trade/commit/a0b0e0d3e04f76ac087cd5fd41772d8051531de0). Only the #136 tip changed. Its body timestamp moved, and one hosting comment changed. No source URL was lost, and the same 90 review threads included ten unresolved. The subsequent timeline comparison ended at 16:59:13 UTC. The publication commit naturally falls outside its own capture.

Run from the repository root with Python 3.12. These commands only use the checked-in registers and temporary test copies.

```sh
python -I -B docs/audit/aap-2026-12-26/check_snapshot.py
python -I -B docs/audit/aap-2026-12-26/test_check_snapshot.py -v
python -I -B docs/audit/swarm-2026-12-26/verify.py
python -I -B docs/audit/swarm-2026-12-26/test_verify.py -v
```

The [manifest](SHA256SUMS) and checks detect drift and inconsistent joins. To establish provenance, compare to a trusted Git revision. Raw discussion exports, live sessions and service keys are excluded. [AAP record](aap.json) · L1 draft, inferred findings · OpenAI Codex, GPT-6, Codex CLI 0.176.0. No L2 or L3 sign-off, live trade or paid generation.
