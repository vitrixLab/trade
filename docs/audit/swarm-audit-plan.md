# Repository audit plan for 18 agent assignments

**Draft · Planning only · 26 December 2026**

**Execution update · 27 December 2026 UTC.** The [six-batch working report](swarm-2026-12-26/README.md) records the subsequent run. This document preserves the starting plan and the original counts.

Coordinate under [#51](https://github.com/vitrixLab/trade/issues/51) → [#135](https://github.com/vitrixLab/trade/issues/135) and publish audit evidence in [PR #136](https://github.com/vitrixLab/trade/pull/136). Route verified QA recovery gaps to [#132](https://github.com/vitrixLab/trade/issues/132) and [PR #133](https://github.com/vitrixLab/trade/pull/133).

The proposed audit is read-only on GitHub. Publishing this plan starts no agents, creates no batch issues and changes no checklist status. Keep the [dated registers](aap-2026-12-26/README.md) intact. Record new observations in a separate working register.

## Starting point

| Historical checkbox occurrences | Checked | Unchecked | Total |
|---|---:|---:|---:|
| Open issues and PRs | 260 | 554 | 814 |
| Merged PRs | 46 | 21 | 67 |
| Closed issues and unmerged PRs | 71 | 86 | 157 |
| Total | 377 | 661 | 1,038 |

Start with the 107 unchecked occurrences on closed or merged records. Verify all 377 checked claims too. The 912 distinct normalized texts are comparison hints. Preserve separate release criteria even if their wording matches. For example, map the mirrored #132 and #133 checklists to shared task IDs while retaining both source URLs.

## Execution sequence

1. **Freeze and refresh.** Run `python docs/audit/aap-2026-12-26/check_snapshot.py`. Record capture time, base and head SHAs. Refresh all pages of issues, PRs, comments, reviews, threads and branch links, including #135 and #136. Keep additions, edits and removals visible alongside the baseline. Record inaccessible sources as gaps.
2. **Audit.** Run batches 1–5 sequentially with up to three concurrent assignments per batch, subject to capacity. The coordinator partitions work by stable ID, records actual contributors and a backup, and reconciles conflicting results before the next handoff. A role ID does not assign a person.
3. **Verify independently.** Batch 6 reproduces findings against the same revisions. Reviewers must be independent of the original change and finding. Use isolated fixtures and mocks for deployments, paid generation and trading. No production changes or live orders.
4. **Plan resolutions.** Publish the evidence register and exception list for review. Propose one tracking sub-issue per batch under #135 if adopted. Link each fix to its owning issue. Keep unrelated work outside the recovery PR.
5. **Implement after review.** In a separate implementation phase, test fixes, attach revision-specific evidence and propose individual checklist amendments. Preserve history and contributor credit. Refresh changed heads before accepting prior results.

## Batch assignments

| Batch | Role | Scope | Required handoff |
|---|---|---|---|
| 1 | A01 | Issue bodies and discussion | Criteria and source lines, including prose-only actions |
| 1 | A02 | PR bodies, reviews and inline comments | Review decisions, unresolved threads and corresponding changes |
| 1 | A03 | Branches, duplicates and dependencies | Canonical IDs, aliases, unmatched tips and successor chains |
| 2 | A04 | Backend API and database | Contract, migration and persistence results |
| 2 | A05 | Authentication, authorization and tenancy | Role and workspace isolation test matrix |
| 2 | A06 | PythonAnywhere, Vercel and deployment | Git setup, configuration and rollback rehearsal |
| 3 | A07 | Navigation and workflows | Guest, member and return-path results |
| 3 | A08 | UX and accessibility | Keyboard, focus, reflow and recovery evidence |
| 3 | A09 | Social features, dashboards and publishing | Visibility, entitlement and interaction results |
| 4 | A10 | Calculations, P&L and research | Reproducible fee, rounding and cutoff cases |
| 4 | A11 | OpenRouter, BFF and caching | Mocked request, reuse, failure and concurrent-generation results |
| 4 | A12 | Paper trading, approvals and market data | Approval gates, quote provenance and simulation boundaries |
| 5 | A13 | AAP and provenance | Missing fields, broken references and revision mismatches |
| 5 | A14 | Documentation and attribution | Source, credit and documentation discrepancies |
| 5 | A15 | Contributors and historical decisions | Original authors, reviewers, handoffs and superseded work |
| 6 | A16 | Independent regression testing | Reproduction steps, exact revision and observed result |
| 6 | A17 | Independent evidence review | Disposition for each checked claim and proposed amendment |
| 6 | A18 | Final coverage audit | Unmapped sources, missing owners, dangling links and totals |

## How to disposition each task

| Finding | Action before changing the original checkbox |
|---|---|
| Verified complete | Link the passing criterion, revision, result and independent verifier. Recommend checking. |
| Partially implemented | Identify satisfied and remaining criteria separately. |
| Missing implementation | Propose a scoped fix with acceptance tests. |
| Duplicate | Link the canonical ID and retain the original occurrence. |
| Superseded | Record the successor, reason and effective date. |
| Blocked | Name the dependency, responsible owner and next review date. |
| Deferred | Record the decision maker, justification and revisit condition. |
| Obsolete | Obtain a documented retirement decision and preserve the historical record. |
| Unverified | Keep the claim pending and specify the missing evidence. |

These are working dispositions. Keep AAP lifecycle, claim status and verification outcomes separate. Do not automatically check, uncheck, close, merge or delete anything.

## Evidence and progress

Follow [AAP v1.2.2](../AAP_V1.2.2.md). Use the [task register](aap-2026-12-26/tasks.csv) and [source register](aap-2026-12-26/sources.csv) as starting references.

- **L1 identification.** Assign a permanent task ID, owning issue, original source and line, contributor, owner, backup, dependencies and acceptance criterion. Preserve each occurrence ID as an alias.
- **L2 traceability.** Link branch, PR, full commit, environment, test method, expected and observed results, evidence reference, persistence class, applicable revision, actor, timestamp and verification status. Follow the complete evidence requirements in sections 5 and 7 of the specification.
- **L3 governance.** For critical changes record independent reviewer, accountable decision owner, validation references, formal assessment and applicable human authorization. A passing build alone cannot confer approval.

For every batch report the baseline, refreshed scope, reviewed sources, distinct tasks, unresolved exceptions, evidence links, changed revisions and next owner. Count each canonical task once. Report verified delivery separately from checklist coverage.

## Exit criteria

Require a disposition for every source and checklist occurrence, including newly discovered work. Every active task needs an accountable owner and issue. Every PR and branch needs a verified purpose or documented exception. Every duplicate and superseded item needs a valid successor. No unsupported claim may count as complete. Classify every review finding and obtain independent verification for every critical change. Explicitly list pending work and unresolved risks at handoff.

## AAP record

Prepared by OpenAI Codex, GPT-6. Human review pending.

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "QA-TRACE-SWARM-20261226",
  "title": "Six-batch repository audit",
  "description": "Plan 18 assignments to reconcile checklist occurrences and independently verify evidence.",
  "type": "plan",
  "lifecycle_status": "DRAFT",
  "claim_status": "PLANNED",
  "source": {
    "reference": "https://github.com/vitrixLab/trade/issues/135",
    "authority": "ORIGINATING",
    "persistence_class": "P3",
    "revision": "805e0e9148de38801735f1e7f198baf0243a97b4"
  },
  "revision": "805e0e9148de38801735f1e7f198baf0243a97b4",
  "relationships": [
    {"type": "derives_from", "target_id": "QA-TRACE-20261226"},
    {"type": "references", "target_id": "QA-V2-CONSOLIDATION-20261225"}
  ],
  "conformance_level": "L1",
  "updated_at": "2026-12-26T04:20:15Z"
}
```
