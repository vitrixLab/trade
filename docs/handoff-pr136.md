# PR #136 handoff | Repository traceability

**27 December 2026 UTC · Audit completed · Decisions pending**

Start with the [six-batch results](audit/swarm-2026-12-26/README.md). All 18 assignments reported. The [checked-claim register](audit/swarm-2026-12-26/batch6/a17/checked.csv) covers 378 entries. Review the [regressions](audit/swarm-2026-12-26/batch6/a16/README.md) and [scope exceptions](audit/swarm-2026-12-26/scope-exceptions.csv) before changing any status. The original handoff below records the 26 December starting point.

[Issue #135](https://github.com/vitrixLab/trade/issues/135) owns the reconciliation checklist. [PR #136](https://github.com/vitrixLab/trade/pull/136) publishes the baseline, offline checker and audit plan. Only TR-01 is checked. Keep #135 open through TR-07.

## Scope and routing

| Record | Responsibility |
|---|---|
| [#51](https://github.com/vitrixLab/trade/issues/51) → [#135](https://github.com/vitrixLab/trade/issues/135) | Coordinate contributors, scope, evidence and independent verification. |
| [#135](https://github.com/vitrixLab/trade/issues/135) → [#132](https://github.com/vitrixLab/trade/issues/132) → [PR #133](https://github.com/vitrixLab/trade/pull/133) | Route confirmed legacy recovery gaps here. Count the mirrored issue and PR checklists once. Preserve both source URLs. |
| [#63](https://github.com/vitrixLab/trade/issues/63) and [#86](https://github.com/vitrixLab/trade/issues/86) | Consult the audit index and [AAP 1.2.2 specification](AAP_V1.2.2.md). |

The development branch is `docs/135-aap-repository-traceability`. Its target is `qa/fe-localhost-eye-test-v2`. The original QA comparison used [6308ab2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285). Record the actual head and base for each new run.

## Start here

Use a clean checkout of the PR and run these commands from the repository root. They read GitHub metadata and local files.

```sh
gh pr view 136 --repo vitrixLab/trade --json state,isDraft,headRefName,headRefOid,baseRefName,baseRefOid
git status --short
git rev-parse HEAD
python -I -B docs/audit/aap-2026-12-26/check_snapshot.py
```

1. Compare HEAD with `headRefOid`. If they differ or the checkout has local edits, use a separate clean checkout of the reported revision. Preserve existing work.
2. Require exit code zero and the message `TR-01 verified locally: seven digests and six related registers agree.` On failure, record the revision, failing check and affected file. Compare with the [published manifest](audit/aap-2026-12-26/SHA256SUMS) before continuing. Never regenerate hashes to hide a mismatch.
3. Compare [live #135](https://github.com/vitrixLab/trade/issues/135) with this handoff. Record new decisions and changed heads in a separate working register. Leave the dated [snapshot](audit/aap-2026-12-26/README.md) unchanged.

### Evidence already available

- [805e0e9](https://github.com/vitrixLab/trade/commit/805e0e9148de38801735f1e7f198baf0243a97b4) published six registers and the [checker](audit/aap-2026-12-26/check_snapshot.py). [Branch CI](https://github.com/vitrixLab/trade/actions/runs/51843987667) and [PR CI](https://github.com/vitrixLab/trade/actions/runs/51844056385) passed for that revision. Check [current CI](https://github.com/vitrixLab/trade/pull/136/checks) separately.
- [06ed3a2](https://github.com/vitrixLab/trade/commit/06ed3a286c8dfc4c7512904b759ec27df3aaf67a) added the [swarm plan](audit/swarm-audit-plan.md). The offline check passed locally against the register set at [c68ad65](https://github.com/vitrixLab/trade/commit/c68ad6543093880f75d8c45d9645b657fdf2f844), the incoming handoff revision.
- The capture predates #135 and #136. It covers 38 issues, 88 PRs, 86 branches and 1,053 sources. The 377 checked and 661 unchecked occurrences include repeated text. The checker validates internal consistency only. Live coverage and independent acceptance remain pending.

## Reconciliation queue

Use the stable TR identifiers on #135. Record any blocked item with a dependency, responsible person or explicit ownership gap, and next review date.

| Open task | First action | Required output |
|---|---|---|
| TR-02 · Ownership | Filter [records](audit/aap-2026-12-26/records.csv) for `assign owner`. Refresh the 13 issues and nine PRs flagged at capture. | Coordinator, backup and current owner per active task. Mark missing assignments explicitly. |
| TR-03 · Scope | Compare [relationships](audit/aap-2026-12-26/relations.csv) and [branch tips](audit/aap-2026-12-26/branches.csv) with #135’s branch evidence. | Confirmed purpose or justified exception for each PR and branch. Distinguish mentions from native links. |
| TR-04 · Decisions | Recheck the [eight captured threads](audit/aap-2026-12-26/threads.csv), three failing check summaries and [#134](https://github.com/vitrixLab/trade/pull/134) findings. | Current evidence for each decision. Mock delayed pair switching, paid request counts, saved history and provider failures. |
| TR-05 · Coverage | Start with 107 unchecked occurrences on closed or merged records. Compare group `ed2de2264d7a28c9` and review [prose sources](audit/aap-2026-12-26/sources.csv). | Map every [occurrence](audit/aap-2026-12-26/tasks.csv) to a canonical task. Give every source a mapping or a reason for no action. |
| TR-06 · Evidence | Recheck all completion claims against the applicable revision. | Acceptance criterion, test, expected and observed result, evidence URL, reviewer and disposition. Flag unverified claims. |
| TR-07 · Recheck | Pilot on #132, #133 and #134, then compare a second capture with the original. | Report new or missing links, changed heads, reopened findings, outstanding risks and follow-up dates. |

## Agent execution boundaries

The [18 assignments](audit/swarm-audit-plan.md#batch-assignments) describe roles. The later authorized run followed the six batches in order with up to three assignments at a time. See the [independent checks](audit/swarm-2026-12-26/batch6/README.md) for the resulting evidence and open decisions.

| Batch | Roles | Handoff to coordinator |
|---|---|---|
| 1 | A01–A03 | Source coverage, canonical IDs, aliases and orphan candidates |
| 2 | A04–A06 | Backend, access and deployment evidence |
| 3 | A07–A09 | Frontend, accessibility and publishing evidence |
| 4 | A10–A12 | Financial calculations, AI and paper trading evidence |
| 5 | A13–A15 | AAP gaps, documentation and contributor attribution |
| 6 | A16–A18 | Independent reproduction, evidence review and residual gaps |

After each batch, reconcile overlaps and preserve disagreements before routing work onward. Keep GitHub read-only during the audit. Use disposable fixtures and mocked services. No live orders, paid generation, deployment, branch deletion, reassignment or automatic checklist updates. Authors cannot independently approve their own work.

**Return format.** For each task report its stable ID, source and line, owner and backup, applicable SHA, acceptance criterion, evidence, result, reviewer, disposition and next action. Separate captured facts, inferred relationships and proposed changes. Keep unsupported claims pending. Hand off unresolved conflicts to the coordinator. Follow the [exit criteria](audit/swarm-audit-plan.md#exit-criteria) before proposing closure.

## AAP provenance

The original marker identified an OpenCode session. Its model and harness version were unrecorded. OpenAI Codex, GPT-6, Codex CLI 0.176.0 revised this handoff and ran local checks. Independent review and L2/L3 assessment remain pending.

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "QA-TRACE-HANDOFF-136-20261226",
  "title": "PR 136 audit execution handoff",
  "description": "Resume repository reconciliation from the verified local capture and report outstanding evidence gaps.",
  "type": "handoff",
  "lifecycle_status": "DRAFT",
  "claim_status": "PLANNED",
  "revision": "c68ad6543093880f75d8c45d9645b657fdf2f844",
  "source": {
    "reference": "https://github.com/vitrixLab/trade/issues/135",
    "authority": "ORIGINATING",
    "persistence_class": "P3",
    "revision": "c68ad6543093880f75d8c45d9645b657fdf2f844"
  },
  "relationships": [
    {"type": "derives_from", "target_id": "QA-TRACE-20261226"},
    {"type": "references", "target_id": "QA-TRACE-SWARM-20261226"}
  ],
  "conformance_level": "L1",
  "updated_at": "2026-12-26T05:06:48Z"
}
```
