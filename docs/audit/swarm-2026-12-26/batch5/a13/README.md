# A13 · AAP evidence and revision audit

**Draft · 27 December 2026 UTC · Independent review pending.** OpenAI Codex, GPT-6 prepared this read-only comparison for [#135](https://github.com/vitrixLab/trade/issues/135) under [#51](https://github.com/vitrixLab/trade/issues/51). No approval, closure, checkbox amendment or release credit is proposed.

## Decisions needed

1. **Identify the governing AAP edition.** [QA v2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285) and [the #136 audit revision](https://github.com/vitrixLab/trade/commit/a0b0e0d3e04f76ac087cd5fd41772d8051531de0) both carry the [original proposal](https://github.com/vitrixLab/trade/blob/98c687bfb2ff2200516fe62b32e0bbb0663ab19d/docs/AAP_V1.2.2.md?plain=1#L1-L11). Its [L1 rule](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/AAP_V1.2.2.md?plain=1#L145) names six evidence fields. Its [reference table](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/AAP_V1.2.2.md?plain=1#L236-L247) names ten without that qualification. [#86](https://github.com/vitrixLab/trade/issues/86) cites [draft 4](https://github.com/vitrixLab/trade/blob/e93fa8f9b457705dfdfe498a6989c44f8214fe63/docs/AAP_V1.2.2.md?plain=1#L147). [Draft 10 on #87](https://github.com/vitrixLab/trade/blob/8bc560acf07b0ac91001c1123a5e84d6ffadec45/docs/AAP_V1.2.2.md?plain=1#L248) limits the four additions to L2/L3. The designated authority still needs to record an edition, scope and effective date. Keep this conflict unresolved.
2. **Reconcile the outstanding #87 review.** Draft 10 specifies [two negative cases](https://github.com/vitrixLab/trade/blob/8bc560acf07b0ac91001c1123a5e84d6ffadec45/docs/AAP_V1.2.2.md?plain=1#L456-L459). The [draft 9 thread](https://github.com/vitrixLab/trade/pull/87#discussion_r4956521075) remains open and outdated in the refresh. An independent reviewer should check both cases. All four prior editions match their Git publications in drafts 4 and 10, as detailed in [archive.csv](archive.csv). [Four original reviews](https://github.com/vitrixLab/trade/blob/8bc560acf07b0ac91001c1123a5e84d6ffadec45/docs/AAP_V1.2.2.md?plain=1#L610-L619) still lack attribution and artifacts.
3. **Correct one evidence range through a successor.** The [#54 correction](https://github.com/vitrixLab/trade/issues/54#issuecomment-7795728804) explicitly supersedes the [earlier comment](https://github.com/vitrixLab/trade/issues/54#issuecomment-7795534303). Both use the same namespace, ID and revision. The correction fixes the original nesting but its fourth evidence item ends at line 166 of a [165-line file](https://github.com/vitrixLab/trade/blob/be841ece0920bf5ddd0bffa58aeab0e9cfc1c766/backend/app/db/plans.py?plain=1#L67-L165). Preserve both comments, issue a distinct revision and confirm [the separate timeline event](https://github.com/vitrixLab/trade/issues/54#event-39671265109), which is outside the capture.
4. **Refresh claims at the intended release.** [#63](https://github.com/vitrixLab/trade/issues/63) indexes a [historical handoff](https://github.com/vitrixLab/trade/blob/051b53035357b53ad6b0f859ea1f8567af470b17/docs/chatgpt/reports/v3.3-consolidated-audit-record-pr-59-62.md?plain=1#L41-L89). The captured heads of [#59 and #62](https://github.com/vitrixLab/trade/compare/a570ff0a5aa5062d9fb2345234e91c83ae7ce5f5...e5510e9a342ace942cd488664d3a65d40cefa931) have four and nine unique commits respectively. Review #59 first and re-evaluate #62 after integration. Separately, two [#89](https://github.com/vitrixLab/trade/issues/89) source observations have changed at QA. [The form starts empty](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/workspaces/%5Bworkspace_id%5D/reviews/decision-form.tsx?plain=1#L72) and [the queue uses cursors](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/workspaces/%5Bworkspace_id%5D/reviews/page.tsx?plain=1#L58-L97). Reproduce both in independent sessions before changing acceptance status.

## Coverage and limits

| Register | What the counts mean |
|---|---|
| [Source coverage](source-coverage.csv) | All 1,062 refreshed URLs matched Batch 1, including 47 blank bodies. Of 89 PRs, only #136 changed head since [the Batch 1 comparison](https://github.com/vitrixLab/trade/commit/adfe5c0af0ff5db3b47fc423949fabd29d197f8b). URL identity cannot establish an unchanged body. |
| [Occurrence mapping](occurrences.csv) | The dated baseline had 1,038 occurrences. Batch 1 retained these and added seven. A13 selected 99 unique occurrences, 38 checked and 61 unchecked. This includes all 45 across #63, #86 and #87, with 25 checked. The 100 links include a second routing use of TR-06 for #109. Three mirrored #132/#133 pairs share task IDs. The 96 resulting keys include provisional OBS IDs wherever Batch 1 supplied no canonical ID. |
| [Annotation inventory](records.csv) | Screened 108 tracked Markdown and JSON documents under docs at #136 plus two #133 cross-branch targets. Found 12 repository annotations, two cross-branch records and nine GitHub occurrences. Of the 23, 15 declare L1 and eight L2. Ten report VERIFIED. These labels belong to their authors. The #54 pair is one correction chain. |
| [Reference inventory](references.csv) | 23 source, 34 evidence and 62 relationship entries. Local resolution found 46 Git targets within bounds, 60 tracker records and 11 ID targets. The remaining two entries are the #54 range and uncaptured event. The two QA-V2 records absent from #136 resolve at the [#133 plan](https://github.com/vitrixLab/trade/blob/6cb42096b0ea8e4a667f7dc553d4d40ec09bd36a/docs/audit/qa-v2-consolidation-plan.md?plain=1#L67-L89) and [inventory](https://github.com/vitrixLab/trade/blob/6cb42096b0ea8e4a667f7dc553d4d40ec09bd36a/docs/audit/qa-v2-adoption-2026-12-25.md?plain=1#L68-L89). |
| [Body pin checks](pin-checks.csv) | Across #63, #86, #87, #135 and #136, all 236 distinct source and full-pin URL pairs resolved to local Git objects. All 179 numeric line ranges were within bounds. This separate count excludes comment links. |
| [Findings and follow-ups](findings.csv) | Join on finding_id. Sixteen review topics include expected and observed results, revision-specific evidence and proposed routes. The #135 coordinator should confirm accountable people, backups and independent reviewers before the proposed 29 December check. Tracker assignments alone do not establish authority. |

The scan parsed standalone and fenced JSON objects or arrays carrying the AAP 1.2.2 markers. It excluded the illustrative REQ-001 record and code examples. For L1, it checked the six common evidence fields and recorded disputed extras separately. It checked the ten fields for L2. Five annotations lack source.revision. One embeds a full commit and four refer to issues, so the owner should document which issue revisions affect the claim. Six L2 records omit the recommended owner. Neither observation establishes a failed conformance decision.

To reproduce, read the specified Git trees using git ls-tree and git cat-file, URL-decode each pinned path and count lines in the original blob. Compare commit pairs using git rev-list --left-right --count with the two full SHAs separated by three dots. Join metadata by source URL and source line to the Batch 1 register. Git pins are P2. GitHub issue, comment and review identities are P3. Numeric range checks cannot establish target meaning. This offline review excludes live link rendering, timeline history, test execution, authority decisions and formal validation. A16–A18 should recheck evidence and ownership independently. Verified delivery credited here is zero.

## AAP record

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "QA-TRACE-B5-A13-20261227",
  "title": "AAP provenance and revision audit",
  "description": "Compare captured GitHub references and AAP records against the pinned QA and audit revisions for independent review.",
  "type": "audit",
  "lifecycle_status": "DRAFT",
  "claim_status": "UNVERIFIED",
  "revision": "a0b0e0d3e04f76ac087cd5fd41772d8051531de0",
  "source": {
    "reference": "https://github.com/vitrixLab/trade/blob/a0b0e0d3e04f76ac087cd5fd41772d8051531de0/docs/audit/swarm-audit-plan.md",
    "authority": "ORIGINATING",
    "persistence_class": "P2",
    "revision": "a0b0e0d3e04f76ac087cd5fd41772d8051531de0"
  },
  "relationships": [
    {"type": "derives_from", "target_id": "QA-TRACE-SWARM-20261226"},
    {"type": "references", "target_id": "QA-TRACE-B1-20261226"}
  ],
  "conformance_level": "L1",
  "updated_at": "2026-12-27T16:42:03Z"
}
```
