# A17 | Evidence review for 378 checked occurrences

**Draft | 27 December 2026 UTC | Prepared by OpenAI Codex, GPT-6 | Independent acceptance pending**

[Checked register](checked.csv) | [#135 reconciliation](https://github.com/vitrixLab/trade/issues/135) | [#51 coordination](https://github.com/vitrixLab/trade/issues/51) | [PR #136](https://github.com/vitrixLab/trade/pull/136)

**Keep every original state intact.** All 378 occurrences have an evidence disposition and a suggested amendment or retention condition. Zero are approved or credited as independently verified deliveries. An accountable owner, backup and eligible independent reviewer remain unconfirmed for each row. The [#51 coordinator](https://github.com/vitrixLab/trade/issues/51) should confirm these roles and review the 22 reconciliation cases first. Proposed recheck on 29 December 2026 or when a relevant head changes.

| Evidence disposition | Occurrences | Meaning |
|---|---:|---|
| CORROBORATED_SCOPE | 56 | The stated narrow fact can be corroborated. Preserve its date and limits. |
| PARTIAL | 199 | At least one component has support. The remaining criterion, original run or revision link needs evidence. |
| UNVERIFIED | 101 | The available source does not establish the required test, authorization, environment or decision. |
| RECONCILE | 22 | An observed conflict, later change or counterexample requires explicit treatment. Earlier reports can remain historically accurate. |

## Scope and identity

The [dated inventory](https://github.com/vitrixLab/trade/tree/a0b0e0d3e04f76ac087cd5fd41772d8051531de0/docs/audit/aap-2026-12-26) contained 377 checked of 1,038. [Batch 1](https://github.com/vitrixLab/trade/blob/a0b0e0d3e04f76ac087cd5fd41772d8051531de0/docs/audit/swarm-2026-12-26/batch1/occurrences.csv) added seven #135 occurrences, one checked. The refreshed 378 of 1,045 span 69 records and 103 source URLs. They include 242 body, 107 discussion, 20 review and nine inline occurrences. Open records account for 261, merged PRs for 46 and closed records for 71.

The 332 wording groups do not define task identity. There are **377 working keys**. Keep 375 OBS aliases separate, retain TR-01 and count the proposed TRADE-132-T001 once while preserving both [#132](https://github.com/vitrixLab/trade/issues/132) and [#133](https://github.com/vitrixLab/trade/pull/133) line 11. The [recovery index](https://github.com/vitrixLab/trade/blob/6cb42096b0ea8e4a667f7dc553d4d40ec09bd36a/docs/audit/qa-v2-issue-index.md), plan and inventory are published. Its 86 PR rows use [7c5dd98](https://github.com/vitrixLab/trade/commit/7c5dd98a6c881bf60aa897ec0a9f9af661ab8fb0). Recompare them with QA before recovery. TR-01 on #135 line 26 covers the separate historical capture. Running the [offline checker](https://github.com/vitrixLab/trade/blob/a0b0e0d3e04f76ac087cd5fd41772d8051531de0/docs/audit/aap-2026-12-26/check_snapshot.py) returned zero with seven digests and six related registers in agreement.

## Method and limits

1. Used local Git objects from [QA v2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285) and [audit head](https://github.com/vitrixLab/trade/commit/a0b0e0d3e04f76ac087cd5fd41772d8051531de0) and the supplied Batch 6 GitHub exports. No new network calls, deployments, paid requests or live orders. The coordinator's working registers are separate from the pinned tree.
2. Recounted the checked markers across 1,062 exported sources. All URLs, one-based lines and source update timestamps matched. Removing checkbox syntax and replacing URLs reproduced 377 stored texts. [#74](https://github.com/vitrixLab/trade/issues/74) line 54 additionally masks part of the [cost review filename](https://github.com/vitrixLab/trade/blob/a65b888ab3ebc3d98f1d1658689b694b67e50716/docs/frontend/cost-risk-provenance-review-criteria.md). Retain the original OBS alias. The live source may later change.
3. Resolved 72 distinct commit pins on 157 source lines against local Git history. All 92 direct full-SHA file references across 48 lines resolved to 52 revision/path combinations, including 56 valid line anchors or ranges. Used Git object inspection, diff statistics, tree IDs and exported check and thread metadata. File presence cannot establish execution. No run was inferred from a PR state.
4. Join by occurrence ID to the coordinator's coverage register and A15 history. Keep proposed routing, identity and transfer decisions separate from these evidence dispositions. Earlier specialist cases apply to 147 occurrences. In 27 rows the browser line field references related passing declarations in Batch 3 browser.csv, counted with the header as line 1. These are QA observations only. The earlier suites and hosted previews require their own receipts. Where the evidence URL repeats the source, it identifies the report being evaluated.
5. The CSV distinguishes pins within the checked line from the exported PR tip, which may have changed. The observation and amendment state the applicable scope. Review the original criterion at its URL and line. No raw source bodies or private operational data are included.

## Decisions to carry forward

- **Revision drift.** Five of 30 PR inventory and check summaries cite an older tip. Recheck [#24](https://github.com/vitrixLab/trade/pull/24), [#31](https://github.com/vitrixLab/trade/pull/31), [#56](https://github.com/vitrixLab/trade/pull/56), [#59](https://github.com/vitrixLab/trade/pull/59) and [#85](https://github.com/vitrixLab/trade/pull/85). The #85 target is now dev. The earlier [#51](https://github.com/vitrixLab/trade/issues/51) hierarchy receipts predate the fourth open child, #135.
- **Scope conflicts.** Reconcile [#112](https://github.com/vitrixLab/trade/issues/112) chat retention, [#94](https://github.com/vitrixLab/trade/issues/94) cross-tab loss, the [#86](https://github.com/vitrixLab/trade/issues/86) and [#87](https://github.com/vitrixLab/trade/pull/87) L1 edition conflict, the historical timing checks against the later QA 100 ns counterexample, the inconsistent pilot call count on [#28](https://github.com/vitrixLab/trade/pull/28) and the failed [#119 Vercel status](https://github.com/vitrixLab/trade/pull/119/checks). The last item needs the deployment and SHA relationship before a decision.
- **Historical comparisons.** The [#116 reconciliation](https://github.com/vitrixLab/trade/commit/f23e50d18cfa0f6a981b06b21bfce72b4f9f7b0b) matched #113's result tree before seven subsequent files changed. The #115 runbook diff was +14/-1 at [288df07](https://github.com/vitrixLab/trade/commit/288df07070f5e2ce219853745ed9aca17272685f) and +21/-4 at [3cddfa9](https://github.com/vitrixLab/trade/commit/3cddfa94b82ea46b8605363a80a0e561cd8faff1). Both counts have dated support.
- **Portable evidence.** Read the [#43 bundle](https://github.com/vitrixLab/trade/blob/de5ae72a5ed1b4fcb07bf62d62471d201bb54d9c/evidence/issue-43/issue-43-agent1-evidence.zip) in memory. Its SHA-256 was `db0963338e3b970ee606b741258f6bb4676977961550439f346aaa06e5a62f4f`. All eleven manifest hashes matched. Recomputed capture and replay medians and p95 values for five groups of 20 raw samples matched the recorded summaries. No benchmark was executed. Obtain the later requalification files and resolve the recorded stability misses separately.

## AAP identification

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "QA-TRACE-A17-20261227",
  "title": "Checked occurrence evidence review",
  "description": "Identify the supporting scope and remaining evidence for every checked occurrence in the refreshed register.",
  "type": "report",
  "lifecycle_status": "DRAFT",
  "claim_status": "PLANNED",
  "source": {
    "reference": "https://github.com/vitrixLab/trade/issues/135",
    "authority": "ORIGINATING",
    "persistence_class": "P3",
    "revision": "a0b0e0d3e04f76ac087cd5fd41772d8051531de0"
  },
  "revision": "a0b0e0d3e04f76ac087cd5fd41772d8051531de0",
  "relationships": [{"type": "derives_from", "target_id": "QA-TRACE-SWARM-20261226"}],
  "conformance_level": "L1",
  "updated_at": "2026-12-27T16:55:47Z"
}
```
