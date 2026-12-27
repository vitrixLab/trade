# A15 | Contributors and historical decisions

**Keep TR-02, TR-04, TR-05 and TR-06 open.** All 74 open records have a GitHub assignee. The capture supplies no formal approval event for any of the 89 PRs. Ask the [#51](https://github.com/vitrixLab/trade/issues/51) coordinator to confirm accountable owners, backups and eligible reviewers before accepting work on [#135](https://github.com/vitrixLab/trade/issues/135).

Captured 26 December 2026 UTC · Prepared 2026-12-27T16:42:39Z · AAP 1.2.2 L1 draft · OpenAI Codex, GPT-6 · Independent review pending

## Evidence and limits

| Register | Rows | Key and use |
|---|---:|---|
| [Records](records.csv) | 128 | One per issue or PR. Compare the dated assignment with the capture, review accounts and Git ancestry. |
| [Sources](sources.csv) | 1,062 | One per public URL. Includes 128 bodies, 690 discussion comments, 111 reviews and 133 inline comments. |
| [Occurrences](occurrences.csv) | 1,045 | One per OBS ID. Filter historical_unchecked for the 107 priority rows. Source URL and one-based line identify the exact criterion. |
| [Decision history](decisions.csv) | 21 | Selected decision and context sources. Link by decision_ids. Each event retains its own author, URL, lines and timestamp. |
| [Recovery links](recovery.csv) | 21 | One per cited legacy PR. The mirrored OBS pair points to one proposed recovery ID. |

The dated inventory contained 126 records, 1,053 sources and 1,038 occurrences. The refresh retains 377 checked and 661 unchecked original rows. Seven rows on [#135](https://github.com/vitrixLab/trade/issues/135) bring the totals to 378 checked and 667 unchecked. There are 919 normalized texts. These counts establish attribution coverage only. Each original occurrence remains available. Only the seven TR identifiers and nine mirrored recovery IDs carry forward from Batch 1. Permanent IDs for other work need adjudication.

The 39 issue bodies and 89 PR bodies expose the opener's account. The source account identifies the public post, which may include edits or quoted and agent-assisted work. These fields cannot identify every editor, commit author or human behind an account. The review source uses the GraphQL connector handle while comment sources use its REST bot spelling. Account names and approval status stay separate.

## Assignment and review

- The 13 issues and nine PRs flagged for assignment in the dated register now show vitrixLab. All 37 open issues and 36 open PRs show vitrixLab. Only [#118](https://github.com/vitrixLab/trade/pull/118) shows lexusvp among open records. Each open record is assigned to its opener. The [eligibility discussion](https://github.com/vitrixLab/trade/issues/51#issuecomment-7841116505) leaves independent roles to confirm. No backup or decision authority is inferred from assignment.
- vitrixLab opened 126 records. lexusvp opened [#118](https://github.com/vitrixLab/trade/pull/118) and [#119](https://github.com/vitrixLab/trade/pull/119). Every checkbox source is attributed to vitrixLab. Six entries on [#119](https://github.com/vitrixLab/trade/pull/119) come from [a separate comment](https://github.com/vitrixLab/trade/pull/119#issuecomment-7885855742) at lines 9–14. The first five are checked. Preserve lexusvp's PR credit and vitrixLab's checklist credit separately.
- 25 PRs have 111 formal review events. All are COMMENTED. The 67 comments from the opener, 42 from the connector and two from other accounts confer no formal approval. The two other-account reviews came from [lexusvp on #88](https://github.com/vitrixLab/trade/pull/88#pullrequestreview-6428986020) and [vitrixLab on #119](https://github.com/vitrixLab/trade/pull/119#pullrequestreview-6429217923). Separate accounts alone cannot establish eligibility. The other 64 PRs have no captured formal review events.
- Of 90 threads, ten remain unresolved, including two outdated. Only thread roots carry resolution fields. No decision is inferred from a blank field. Recheck the [#133 closure wording](https://github.com/vitrixLab/trade/pull/133#discussion_r5056964906) and [#136 reference checks](https://github.com/vitrixLab/trade/pull/136#discussion_r5057157068) independently.

## Historical handoffs

| Original scope | Unchecked | Evidence and recommendation |
|---|---:|---|
| [#42](https://github.com/vitrixLab/trade/issues/42) | 72 | [12 December transfer](https://github.com/vitrixLab/trade/issues/42#issuecomment-7646701472) to #51. The three lists contribute 23, 25 and 24 rows. Reconcile each with #2 acceptance. |
| [#43](https://github.com/vitrixLab/trade/issues/43) | 6 | [12 December transfer](https://github.com/vitrixLab/trade/issues/43#issuecomment-7646702004) to #51. Its receiving register at lines 34, 411 and 423 reports a 100 ns integrity gap and 10 of 20 timing dispersion failures. Require independent same-revision replay evidence. |
| [#78](https://github.com/vitrixLab/trade/pull/78) | 2 | Body lines 3–4 redirect to [#85](https://github.com/vitrixLab/trade/pull/85). Its head contains the old head plus two commits. Compare lines 49–50 against 53–54 on #85. |
| [#81](https://github.com/vitrixLab/trade/pull/81) and [#83](https://github.com/vitrixLab/trade/pull/83) | 4 | Both share [a1759601](https://github.com/vitrixLab/trade/commit/a175960155c535b5c306fdf7842e5df4d430f074). #81 redirects to #83. The [18 December decision](https://github.com/vitrixLab/trade/pull/83#issuecomment-7840960053) redirects #83 to [#88](https://github.com/vitrixLab/trade/pull/88). Preserve [remaining #79 scope](https://github.com/vitrixLab/trade/issues/79#issuecomment-7841213849) and [the #51 confirmation](https://github.com/vitrixLab/trade/issues/51#issuecomment-7841215537). |
| [#82](https://github.com/vitrixLab/trade/pull/82) | 2 | Lines 3–4 redirect to [#84](https://github.com/vitrixLab/trade/pull/84), one commit ahead. Compare #80 lines 47–48 for tester independence and evidence reconciliation. |
| [#91](https://github.com/vitrixLab/trade/pull/91) and [#103](https://github.com/vitrixLab/trade/pull/103) | 14 | Seven each. Recheck navigation, preview and image behavior using the original review and inline URLs. Confirm scope against #89 and #101. |
| [#113](https://github.com/vitrixLab/trade/pull/113), [#115](https://github.com/vitrixLab/trade/pull/115) and [#116](https://github.com/vitrixLab/trade/pull/116) | 6 | One, one and four respectively. Check #112 authorization, CI and rollback records with isolated mocks. Only #113's merge commit is in QA for that PR. |
| [#119](https://github.com/vitrixLab/trade/pull/119) | 1 | Reconcile line 14 of the CI comment with the captured integration result. [#131](https://github.com/vitrixLab/trade/pull/131) cites both #115 and #119. Verify applicability before adopting its evidence. |

The 78 administrative transfers, eight superseded PR rows and 21 merged PR rows remain pending. The #83 head is an ancestor of #88, and #88 contains the [#107](https://github.com/vitrixLab/trade/pull/107) merge. Keep the eight unchecked #79 lines and seven unchecked #80 lines separate. [#16](https://github.com/vitrixLab/trade/pull/16) has no unchecked row. Its closure mentions #17, but neither #17 nor QA contains its head. Preserve this distinction.

## Mixed group ed2de2264d7a28c9

| Origin | OBS ID | State | Scope |
|---|---|---|---|
| [#64](https://github.com/vitrixLab/trade/issues/64) line 107 | OBS-9f9d87026f87f8b1 | Unchecked | Layered research architecture |
| [#77](https://github.com/vitrixLab/trade/issues/77) line 153 | OBS-657f137fe96f7e1e | Unchecked | Portfolio research integration |
| [#78](https://github.com/vitrixLab/trade/pull/78) line 49 | OBS-33e0cc27bd911e4e | Unchecked | Retired simulation PR |
| [#85](https://github.com/vitrixLab/trade/pull/85) line 53 | OBS-6e50bffa733cbc19 | Checked | Replacement simulation PR |

Preserve all four states. Compare [the research scope](https://github.com/vitrixLab/trade/issues/51#issuecomment-7758916311) with [the #85 checklist](https://github.com/vitrixLab/trade/pull/85#issuecomment-7762217007) and [the #51 handoff](https://github.com/vitrixLab/trade/issues/51#issuecomment-7763188591). Only #78 has the recorded PR replacement here. #85 line 54 and the separate testing and review gates remain open. Require a pinned implementation scope and eligible independent evidence for each decision.

## Recovery and method

The captured parent chain is [#51](https://github.com/vitrixLab/trade/issues/51) → [#135](https://github.com/vitrixLab/trade/issues/135) → [#132](https://github.com/vitrixLab/trade/issues/132). Branch names and tips match #135 with [#136](https://github.com/vitrixLab/trade/pull/136) and #132 with [#133](https://github.com/vitrixLab/trade/pull/133). Both PRs lack native closing references in this capture. Keep #132 open. Lines 11–19 on #132 and #133 provide nine mirrored IDs. Seven lines reference 21 open legacy PRs. None of those heads is an ancestor of QA or #133 at [6cb42096](https://github.com/vitrixLab/trade/commit/6cb42096b0ea8e4a667f7dc553d4d40ec09bd36a). Individual patches could have been ported separately. Compare diffs and tests before drawing conclusions.

Offline checks joined public URL, artifact number and OBS ID to all source lines and confirmed each checkbox marker, timestamp and state. For Git ancestry, compare each PR head and merge SHA with the commits reachable from QA [6308ab21](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285). QA contains 52 heads, three further merge commits without their heads, and neither object for 34 PRs. Between Batch 1 and Batch 5, only #136 advanced from [adfe5c0a](https://github.com/vitrixLab/trade/commit/adfe5c0af0ff5db3b47fc423949fabd29d197f8b) to [a0b0e0d3](https://github.com/vitrixLab/trade/commit/a0b0e0d3e04f76ac087cd5fd41772d8051531de0). No files outside docs changed relative to QA. All 1,062 source URLs remained present. The #136 body timestamp advanced with identical text and [one hosting comment](https://github.com/vitrixLab/trade/pull/136#issuecomment-8075794076) changed. No OBS source timestamp changed.

The route_issue field proposes where to reconcile a line. It does not assign a canonical owner. A decision reference can provide record context without resolving every individual row. Use source_updated for the capture's last update, and comment_created_at for a posted handoff. Body update times do not establish effective closure dates. Recheck mutable sources and decisions before adoption. This report uses local exports and Git objects only. No product test, live refresh, reassignment, checklist edit, approval or closure occurred.

## AAP provenance

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "QA-TRACE-B5-A15-20261226",
  "title": "Contributor attribution and historical decisions",
  "description": "Captured GitHub account attribution, documented handoffs and proposed routing for independent review.",
  "type": "audit",
  "lifecycle_status": "DRAFT",
  "claim_status": "INFERRED",
  "source": {
    "reference": "https://github.com/vitrixLab/trade/issues/135",
    "authority": "ORIGINATING",
    "persistence_class": "P3",
    "revision": "a0b0e0d3e04f76ac087cd5fd41772d8051531de0"
  },
  "revision": "a0b0e0d3e04f76ac087cd5fd41772d8051531de0",
  "relationships": [
    {
      "type": "derives_from",
      "target_id": "QA-TRACE-SWARM-20261226"
    },
    {
      "type": "references",
      "target_id": "QA-TRACE-20261226"
    },
    {
      "type": "references",
      "target_id": "QA-V2-CONSOLIDATION-20261225"
    }
  ],
  "conformance_level": "L1",
  "updated_at": "2026-12-27T16:42:39Z"
}
```
