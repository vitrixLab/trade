# A03 | Scope, branch history and reference validation

26 December 2026 · [Issue #135](https://github.com/vitrixLab/trade/issues/135) · TR-03 and TR-04 · [PR #136](https://github.com/vitrixLab/trade/pull/136) head `adfe5c0af0ff5db3b47fc423949fabd29d197f8b` · QA v2 `6308ab21a3982bd859aa91b75ea820c349a5f285`

**Proposed disposition: keep TR-03 and TR-04 open.** GitHub issue dependencies show no blocking edges. Human confirmation of purpose, overlap and historical evidence is pending.

## P2 reproduced

[Review thread](https://github.com/vitrixLab/trade/pull/136#discussion_r5057157068) · [checker lines 52–53](https://github.com/vitrixLab/trade/blob/adfe5c0af0ff5db3b47fc423949fabd29d197f8b/docs/audit/aap-2026-12-26/check_snapshot.py#L52-L53)

The captured 92 branch references pass independent checks of syntax, record existence, kind and branch name. The original checker passes the clean capture and rejects a stale digest. It nevertheless accepts all ten cases below after the disposable copy's manifest is refreshed. This isolates a semantic validation gap from normal digest failure. No corruption of the published originals was observed.

- For both linked_issues and pr_heads reject nonexistent numbers, wrong record types, wrong branch names, duplicate IDs, and malformed tags. Keep empty fields legal for documented exceptions.
- Require each listed issue to contain the branch in development_branches, and each listed PR to name the branch in head. Keep the issue target branch distinct from PR source. A changed tip alone cannot invalidate a historical PR. Reverse checks require repository ownership data because forks reuse names.
- The [published regression tests](../../../aap-2026-12-26/test_check_snapshot.py) repeat the malformed inputs in disposable copies. [Twelve isolated cases](negative-cases.csv) include the positive and stale-digest controls. No edits to the GitHub checker or dated registers.

## Scope findings

- [Branch register](branches.csv) · 87 remote branch names. QA history reaches 46 tips. The remaining 41 need scope-specific interpretation. Since the capture all 86 existing names retained their tips, plus one branch for #135. Twelve issue links and 82 same-repository PR associations yield 94 current references. Seven fork PRs were excluded from name matching.
- [Historical names](historical-heads.csv) · Nine mismatches across seven branch names are merged PR ancestors. The #6 branch tip is tree-identical to #7's original head. Review the three later commits after #7 and one after #8 independently.
- [Unmatched and historical evidence](branch-evidence.csv) · Six unmatched names have context. Alinea is reachable via #18. The gold directive has a QA patch equivalent. Reconcile the legacy PythonAnywhere package with #111. Verify #43 archive provenance. Compare #52 candidate and verification branches against #52 before counting inherited commits. Across these six names plus the #6–8 follow-ups, nine commits lack a QA patch match. A missing match does not establish missing functionality. Archives were neither opened nor executed.
- [Issue dependencies](issue-dependencies.csv) · 39 issues, 20 parent links, 19 roots, no parent cycles. Sixteen open issues lack both a development branch and a closing PR. Ask each owner for the deliverable or a documented planning exception.
- [PR dependencies](pr-dependencies.csv) · 25 open PRs lack a closing reference or matched issue branch. Ten open PRs target another open PR's source branch. Review #62 → #59 → #50 and #31 → #24 → #88 as branch chains. #56 targets the #108 branch. These relationships do not authorize merge order.
- [Overlap](overlap.csv) · Five open PR heads outside QA also occur in other open heads. Avoid duplicate ports of #24, #28, #37, #47 and #65. Recheck the actual diff after each adoption. The coordinator owns refreshed task-text grouping.

## Provenance and limits

Read-only GitHub CLI exports, branch names and Git objects from the coordinator's Batch 1 capture. Fork identity comes from the 26 December preflight headRepositoryOwner export for existing PRs, whose heads remained unchanged. PR #136 matches the newly linked repository branch. Used Git rev-list ancestry, tree equality and git cherry patch comparison. Reviewed metadata and static references only. No deployment, live paid request, product sign-off, branch deletion or GitHub mutation.

OpenAI Codex, GPT-6 · A03 · AAP 1.2.2 working evidence for QA-TRACE-20261226. Independent reviewer and disposition authority pending.