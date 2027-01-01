# Batch 1 | Repository audit and decision queue

26 December 2026 · [#51](https://github.com/vitrixLab/trade/issues/51) → [#135](https://github.com/vitrixLab/trade/issues/135) → [#132](https://github.com/vitrixLab/trade/issues/132)

**Inventory reconciled. Verification of delivery remains open.** The next read-only batch can use these registers. Keep checklist edits, reassignment, closure and implementation separate until the relevant decisions are reviewed.

**Publication update.** The findings below describe the incoming revision. The [checker](../../aap-2026-12-26/check_snapshot.py) now rejects all ten cases, two missing associations and a fork masquerading as a local head. Reviewer confirmation is outstanding. The original capture and the audit results remain separate.

## Actions in priority order

1. **Fix and retest the [#136 P2](https://github.com/vitrixLab/trade/pull/136#discussion_r5057157068) before relying on the checker for branch integrity.** All 92 original references passed a separate comparison. The pinned checker rejected changed bytes with the original digest, then accepted ten invalid cases with matching digests. Validate syntax, uniqueness, existence, artifact type and matching branch name for each reference. Account for fork ownership and historical tips. See [case results](a03/negative-cases.csv) and [regression tests](../../aap-2026-12-26/test_check_snapshot.py).
2. **Preserve recovery scope.** The [#133 review](https://github.com/vitrixLab/trade/pull/133#discussion_r5056964906) flags premature closure wording. Recommend replacing the closing directive with a reference to #132. Keep the nine shared checklist items mapped to one proposed ID each. Reconcile #134's paid generation and history risks in the later AI batch.
3. **Retest the [#35 P1](https://github.com/vitrixLab/trade/pull/35#discussion_r4882278146).** The discussion is outdated. Test the current fixture loader with a schema lacking an ID before deciding whether the issue persists. Route the other [review threads](a02/threads.csv) by current revision. Separate the failing hosting checks on #65, #109 and #118 from product test results.
4. **Recover historical decisions.** The [#42](https://github.com/vitrixLab/trade/issues/42#issuecomment-7646701472) and [#43](https://github.com/vitrixLab/trade/issues/43#issuecomment-7646702004) handoffs transfer 78 unchecked occurrences to #51. Preserve closure and reconcile against #2 acceptance. The remaining 29 historical occurrences are on PRs. Confirm the [#83 to #88 supersession](https://github.com/vitrixLab/trade/issues/51#issuecomment-7841215537) and retain pending #79 work.
5. **Settle ownership and missing links.** All 74 open records have an assignee. Confirm accountable owners, backups and independent reviewer eligibility. Review 16 open issues and 25 open PRs lacking native relationships and six unmatched branches. Document legitimate exceptions. Avoid inferring ownership from bare references.

## Reconciliation

| Source | Records | Source entries | Checked | Unchecked |
|---|---:|---:|---:|---:|
| Issues | 39 | 309 | 218 | 505 |
| Pull requests | 89 | 753 | 160 | 162 |
| Total | 128 | 1,062 | 378 | 667 |

All 1,038 historical occurrence IDs survived. Seven additional entries belong to #135, with only TR-01 checked. The 667 unchecked entries comprise 560 on open records and 107 on closed or merged records. Preserve all 378 checked claims for evidence review. The counts include historical and mirrored work.

- [Occurrence register](occurrences.csv) · 1,045 rows. Proposed task IDs for #132 and #133, plus the seven existing TR identifiers. Empty decisions remain pending.
- [Duplicate candidates](duplicate-groups.csv) · 57 repeated text groups covering 183 occurrences. Nine are mirrors, 47 require context comparison and one has conflicting states. Compare the scope of #64, #77, #78 and #85 for group `ed2de2264d7a28c9`. The 919 normalized texts do not establish a canonical task count.
- [Sources](source-index.csv) · 128 bodies, 690 discussion comments, 111 reviews and 133 inline comments. All 1,053 prior source URLs remain present. Source identity does not prove unchanged text.
- [A01 issues](a01/report.md) · [Prose gates](a01/prose-gates.csv) include #129, which has no parsed checkbox. The prose queue is selective.
- [A02 reviews](a02/README.md) · 10 unresolved threads across eight PRs, including two added after the snapshot.
- [A03 report](a03/README.md) · [Branches](a03/branches.csv), [historical tips](a03/historical-heads.csv), [issue links](a03/issue-dependencies.csv), [PR dependencies](a03/pr-dependencies.csv) and [overlaps](a03/overlap.csv). Nine historical heads are ancestors of newer tips. Check stacked PRs before extracting changes.

## Handoff

For A04–A06, start with the database and contract tests, identity and workspace isolation, then Git deployment and rollback in disposable environments. Use mocked services. Record evidence at exact revisions. Escalate missing owner decisions and stale evidence. No Batch 2 execution or GitHub edits occurred in this pass.

Baseline [6308ab2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285) · [Handoff adfe5c0](https://github.com/vitrixLab/trade/blob/adfe5c0af0ff5db3b47fc423949fabd29d197f8b/docs/handoff-pr136.md) · [Audit plan](https://github.com/vitrixLab/trade/blob/adfe5c0af0ff5db3b47fc423949fabd29d197f8b/docs/audit/swarm-audit-plan.md)

OpenAI Codex, GPT-6 · A01–A03 and coordinator · AAP 1.2.2 L1 working report. Findings include static comparisons and proposed routing. Independent acceptance is pending. No deployment, live order or paid generation was tested.
