# Trade progress and traceability | 26 December 2026

[Six-batch agent audit plan](../swarm-audit-plan.md) · Proposed assignments, evidence requirements and handoff criteria for #135.

[Batch 1 reconciliation](../swarm-2026-12-26/batch1/README.md) records the refreshed scope and the branch validation findings separately from this snapshot.

**Track progress in [#135](https://github.com/vitrixLab/trade/issues/135), under [#51](https://github.com/vitrixLab/trade/issues/51).** Start with [records.csv](records.csv), filter by `triage` and follow the source URL. Keep QA recovery in [#132](https://github.com/vitrixLab/trade/issues/132) and [#133](https://github.com/vitrixLab/trade/pull/133). Keep product decisions with their original issues.

The six registers capture the repository before #135 and its development branch and PR existed. Include these new records in the next pass. The AAP record identifies the rollout plan at L1. The earlier records [QA-V2-CONSOLIDATION-20261225](https://github.com/vitrixLab/trade/blob/13f0770f914a0db1a6db69b64926c94216518a1e/docs/audit/qa-v2-consolidation-plan.md) and [QA-V2-PR-INVENTORY-20261225](https://github.com/vitrixLab/trade/blob/13f0770f914a0db1a6db69b64926c94216518a1e/docs/audit/qa-v2-adoption-2026-12-25.md) cover the previous QA snapshot.

## What the snapshot establishes

| GitHub state | Records | Checked occurrences | Unchecked occurrences |
|---|---:|---:|---:|
| Open, 36 issues and 36 PRs | 72 | 260 | 554 |
| Merged PRs | 47 | 46 | 21 |
| Closed, 2 issues and 5 unmerged PRs | 7 | 71 | 86 |
| Total | 126 | 377 | 661 |

The 1,038 checkbox occurrences contain 912 distinct normalized texts. A repeated sentence can apply to different releases. A checkmark records a claim. Verified completion still requires evidence for the applicable revision. Do not publish a completion percentage from these counts.

| File | How to use it |
|---|---|
| [Tasks](tasks.csv) | Trace each checkbox to its source, line and update time. Compare text groups before assigning a permanent task ID. |
| [Sources](sources.csv) | Review 126 bodies, 687 discussion comments, 109 reviews and 131 inline comments for decisions and actions expressed in prose. 47 source entries contain no text. |
| [Relations](relations.csv) | 487 issue/PR pairs. The strongest observed signal is a closing link for 31, a shared development branch for 5, a textual mention for 444 and a timeline cross-reference for 7. Parent links are in records. |
| [Review threads](threads.csv) | Eight unresolved conversations with direct links. Two are marked outdated. |
| [Branches](branches.csv) | Match 86 remote heads to PRs or linked issue branches and check ancestry against QA v2. |
| [AAP plan](plan.json) and [checksums](SHA256SUMS) | Identify the plan and verify the six CSVs and JSON before reconciliation. |

## Verify the capture (TR-01)

From the repository root, run `python docs/audit/aap-2026-12-26/check_snapshot.py` with Python 3.10 or newer. The offline check compares the six registers and the plan with their SHA-256 manifest, then checks for missing links between registers and reconciles the published totals. A successful check covers internal consistency only. It cannot establish live GitHub state, human sign-off or the correctness of a feature.

Run `python -I -B docs/audit/aap-2026-12-26/test_check_snapshot.py -v` for the branch regression tests. The checker compares 11 issue links and 81 PR links with their recorded branch names, including branches with multiple historical heads. It excludes seven fork PRs (#5, #16, #26, #27, #65, #118 and #119) using the GitHub `isCrossRepository` field verified on 26 December. The recorded branch names alone cannot identify the originating repository. Refresh fork metadata for each future capture.

## First review pass

Proposed responsibilities below are unassigned roles. No changes have been made to GitHub.

1. **Maintainer** — Filter for `assign owner`. Confirm an accountable person and backup for 13 issues and nine PRs. Ask each contributor to reconcile their own delivery, review and verification work. Preserve original authorship and individual credit on superseded work. A PR assignee is only a routing hint for individual checklist items.
2. **QA reviewer** — Inspect the eight conversations on PRs #28, #35, #59, #78, #87 and #88. Prioritize #88 because its head is in QA. Check both closed #78 threads against successor #85. Check failing head statuses on #65, #109 and #118 against their actual targets. Never auto-resolve an outdated thread.
3. **Release owner** — Reconcile [merged #134](https://github.com/vitrixLab/trade/pull/134) at [6308ab2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285). Carry forward the two local review findings as proposed tasks. Test switching away and back during paid generation with a delayed mock and verify both request count and retained history. Exercise authenticated success, provider errors and malformed responses in BFF CI. Confirm an owning issue before counting either as delivered.
4. **Issue owners** — Confirm scope for 16 open issues and 25 open PRs without native links. Planning issues may need a documented exemption. Check #102's development branch and #118's QA ancestry. Review six unmatched branch names in the branch register. Historical names or evidence branches may be intentional. Preserve them until confirmed.
5. **Original contributors and reviewers** — Reconcile the 107 unchecked occurrences on #42, #43, #78, #81, #82, #83, #91, #103, #113, #115, #116 and #119. Start with #42's 72. Check group `ed2de2264d7a28c9` across #64, #77, #78 and #85. Record whether the checked item covers the same scope. Keep #132 and #133's mirrored checklists under one set of canonical IDs.
6. **Triage coordinator** — Read #66, #67, #70, #109, #118 and #129 first because their open records contain no parsed checkboxes. Then disposition every remaining nonempty source, including prose alongside checklists. Record the reviewer and either mapped task IDs or a reason no action remains.

## AAP rollout and exit criteria

Follow the [repository specification](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/AAP_V1.2.2.md). The rollout is proposed. This snapshot has no independent verification or release approval.

1. **L1 inventory.** Keep this snapshot immutable. Copy the registers into a working directory for reconciliation. Assign stable IDs such as `TRADE-132-T001` under namespace `vitrixLab/trade`. Keep each source occurrence as an alias. Its hash changes when text or line position changes. Never mint a new canonical task solely because a line moved. For prose tasks add the exact source URL and acceptance criterion. Record an owner, backup, next review date, dependencies, affected target and next action. Give each task one owning issue and allow multiple contributing PRs.
2. **L2 verification.** For each independently testable criterion record the expected and observed outcome, PR, full revision, environment and limitations. Attach evidence with evidence_id, reference, persistence_class, artifact_ref, applicable_revision, origin, collected_at, method, actor and verification_status. Record reviewer, classification and integrity details. Use revision-pinned references for code and preserve the retrieval date for mutable discussions. Every checked occurrence needs a verified record, pending verification or a documented exception.
3. **L3 review.** For deployment, identity, billing, financial calculations and approval paths require explicit ownership and separate review against the applicable AAP criteria. Record reviewer identity, role, date, scope, revision, decision and remaining risks. Distinguish simulation, staging and live evidence. Return changed criteria to verification. Preserve both old and new IDs on supersession.
4. **Disposition.** Record verified, pending, blocked, deferred, duplicate, superseded or declined as local workflow outcomes. These are separate from AAP claim and lifecycle values. Require a successor for duplicate or superseded work, a named dependency and revisit date for blocked or deferred work, and a reason plus decision maker for declined work. Confirm that successor chains end at a maintained record. Keep the original discussion intact.
5. **Continuous checks.** Pilot on #132/#133 and #134. Then reconcile all open work and the historical exceptions above. On every PR update, compare acceptance criteria with the new head. Each week refresh all paginated sources and compare IDs, changed text, reopened threads, removed links and stale evidence. Run in reporting mode first. Require review before enabling any merge gate, posting comments or changing status.

Publish separate counts for unresolved ownership, unmapped sources, unmatched branches, missing evidence, overdue blockers and unresolved threads. Count each canonical task once. Report verified delivery by target and revision with deferred and excluded totals alongside it. Exit the initial audit only when every source has a disposition, every active task has an owner and issue, every PR and branch has a verified purpose or exception, and every completion claim has applicable evidence or is explicitly pending.

## Scope and provenance

OpenAI Codex, GPT-6, Codex CLI 0.176.0. GitHub CLI and GraphQL snapshot on 26 December 2026, Asia/Taipei. Baseline is the QA v2 commit above. Git ancestry describes inclusion in history. It cannot establish current behavior or deployment. Checks describe PR heads at capture time.

The parser counted Markdown list checkboxes outside fenced code, preserving repetitions and source lines. It omitted quoted lists, nonstandard markup and implied tasks. Some references were redacted in excerpts. Broad mentions, examples and tracker lists can produce unrelated pairs. The relation scan uses PR and issue titles and bodies, GitHub closing links, development branch names and issue timeline events. Separate conversation prose, deleted or inaccessible content, external trackers and private decisions require human reconciliation. No automated monitoring is active.
