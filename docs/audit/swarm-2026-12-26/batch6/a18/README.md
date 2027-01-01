# A18 | Independent coverage and routing review

**Inventory reconciled. Keep TR-02 through TR-07 open.** The 27 December 2026 exports support all 128 records, 1,062 source URLs, 1,045 occurrence aliases and 87 branch tips. The corrected working routes agree across all three registers. Delivery, prose decisions, purpose exceptions and human accountability remain pending.

OpenAI Codex, GPT-6, A18 · Independent inventory verifier · [#51](https://github.com/vitrixLab/trade/issues/51) → [#135 lines 26–32](https://github.com/vitrixLab/trade/issues/135) · [PR #136](https://github.com/vitrixLab/trade/pull/136) · [QA v2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285) · [Published audit head](https://github.com/vitrixLab/trade/commit/a0b0e0d3e04f76ac087cd5fd41772d8051531de0) · [Local retest and file digests](evidence.csv).

## TR-05 and TR-06 | Missing sources and aliases

I independently read the seven saved UTF-8 exports captured 16:36:03–16:36:27 UTC. I matched repository URLs, source kind, author, timestamp and raw Markdown line to the [Batch 1 registers](https://github.com/vitrixLab/trade/tree/a0b0e0d3e04f76ac087cd5fd41772d8051531de0/docs/audit/swarm-2026-12-26/batch1), A15 and the working registers. I parsed list checkboxes outside fences, excluding quotes, then compared each casefolded text's first 16 SHA-256 hex digits to its text group. I matched OBS identities by exact URL and line against the recorded aliases. All 1,062 SRC identifiers also matched the URL digests.

| Expected record set | Records | Sources | Checked | Unchecked | Missing or extra OBS |
|---|---:|---:|---:|---:|---:|
| Issues | 39 | 309 | 218 | 505 | 0 |
| PRs | 89 | 753 | 160 | 162 | 0 |
| Total | 128 | 1,062 | 378 | 667 | 0 |

I also tested the working coverage comparison in memory. It accepted the untouched register and detected all seven changes tested individually. These removed an OBS, replaced a row with a duplicate, substituted an unknown OBS, changed a line or source ID, switched a TR alias, or redirected an occurrence to another open issue. Each A15 occurrence evidence URL exists in the captured source set.

- All [1,038 dated aliases](https://github.com/vitrixLab/trade/blob/a0b0e0d3e04f76ac087cd5fd41772d8051531de0/docs/audit/aap-2026-12-26/tasks.csv) and 1,053 original URLs survive. The additions are #135 and #136, nine source entries and seven TR aliases. Relative to the dated capture, 23 body timestamps and one discussion timestamp changed. Relative to Batch 1, only the #136 body and [hosting notice](https://github.com/vitrixLab/trade/pull/136#issuecomment-8075794076) changed timestamps. Timestamp comparison alone cannot establish text identity.
- All 128 bodies, 690 discussion comments, 111 reviews and 133 inline comments have a route and next action. The 126 sources with checkboxes include nine inline entries carrying 15 OBS under reply or resolved-thread labels. Use the occurrence count when filtering. Of 936 sources without boxes, 624 are prose candidates, 44 unclassified prose, 97 hosting notices, 77 resolved roots, 37 replies, 10 open roots and 47 empty. The 6,527 flagged lines on 789 sources are in range. Candidate detection leaves implicit criteria open. Read #129 and PRs #66, #67, #70, #109, #118 and #136 even though none have boxes.
- All 1,045 OBS remain pending. There are 1,036 working keys, comprising 1,020 individual OBS, seven TR identifiers and nine shared [#132](https://github.com/vitrixLab/trade/issues/132) / [#133](https://github.com/vitrixLab/trade/pull/133) pairs. Each pair retains two URLs, matching lines 11–19, states and text groups. Of 919 text groups, 57 repeat across 183 OBS. Nine are mirrors, 47 need scope review and `ed2de2264d7a28c9` retains three unchecked occurrences (#64, #77, #78) and one checked (#85). No final canonical count is established.
- Open records carry 261 checked and 560 unchecked OBS across 812 working keys. Historical records carry 117 checked and 107 unchecked. Preserve the [#42](https://github.com/vitrixLab/trade/issues/42#issuecomment-7646701472) and [#43](https://github.com/vitrixLab/trade/issues/43#issuecomment-7646702004) transfers of 72 and six unchecked items to #51 with #2 acceptance. Other unchecked items comprise #78, #81, #82 and #83 with two each, #91 and #103 with seven each, #113, #115 and #119 with one each, and #116 with four. Retain successor chains #78 → #85, #81 → #83 → #88 with [#79 remaining scope](https://github.com/vitrixLab/trade/issues/51#issuecomment-7841215537), and #82 → #84. All 21 A15 decision references and line ranges resolve in the exports. A17 owns claim review.

## TR-02 and TR-07 | Routing retest

The initial working register routed all 20 prose-only sources for #66, #67 and #70 to #135. The corrected register sends their 6, 9 and 5 entries to #132, consistent with mirrored lines 14, 16 and 18. All 21 recovery PR references now lead to #132 across **311 sources and 98 OBS**. None of their exact heads occurs in QA v2 or #133 history. Assess implementation separately.

The corrected register also routes #50 → #53, #76 → #74, #91 → #92 and #103 → #101, preserving #105's links on #91 and #103. See A18-34 through A18-40 in [the retest](evidence.csv). All 89 PR route rows match their recorded source URL, head, base, state, assignees, ancestry and native links. The working proposal differs from A15 for 98 OBS across 12 PRs. Both sets remain traceable. Forty PRs have topic-based proposals only and #5, #107 and #131 require coordinator review.

All 74 open records have assignees, including the 22 original assignment gaps. There are 73 assigned to vitrixLab and #118 to lexusvp. The 37 unassigned historical records account for 146 sources and 146 OBS. Every proposed target is an open assigned issue. Accountable owner, backup and eligible independent verifier remain unconfirmed on all 128 records and 1,045 OBS. The #135 coordinator should confirm these roles, route prose and preserve dissent before accepting work. Proposed follow-up on 28 December 2026 UTC or on a changed head, whichever comes first.

## TR-03 and TR-04 | Relationships and exceptions

- Both ends agree on 20 parent links, 19 roots and no cycles or blocking edges. There are 31 reciprocal closing pairs and eight issue/PR branch matches, two overlapping. A title/body scan for local links and standalone issue or PR numbers reproduced all 444 dated mention pairs and added 11. This yields 492 currently supported pairs. The exports omit timelines, so carry forward seven [historical timeline pairs](https://github.com/vitrixLab/trade/blob/a0b0e0d3e04f76ac087cd5fd41772d8051531de0/docs/audit/aap-2026-12-26/relations.csv) separately (#44/#40, #53/#67, #53/#85, #60/#67, #64/#49, #94/#106, #104/#106). Slash-separated references in #42 and #73 illustrate why mention detection can omit context.
- Open issues with neither a linked branch nor a closing PR are #1, #25, #33, #44, #51, #57, #58, #60, #61, #63, #64, #94, #104, #121, #124 and #129. Open PRs lacking a native closing or matching issue branch are #28, #30, #35–41, #45–49, #52, #59, #62, #65–67, #70, #72, #73, #75 and #118. Of these 25, 17 are recovery references and eight have topic proposals.
- All 86 original tips persist. The added #135 branch alone advanced since Batch 1, from [adfe5c0](https://github.com/vitrixLab/trade/commit/adfe5c0af0ff5db3b47fc423949fabd29d197f8b) to the published head. Local Git parent traversal reached 46 tips from QA and left 41 outside. Twelve issue and 82 local PR references reconcile, including 73 exact heads and nine ancestors. Fork exclusions #5, #16, #26, #27, #65, #118 and #119 rely on prior repository-owner metadata. The fresh exports omit fork ownership. Ten open PRs target another open source branch. Five outside-QA heads (#24, #28, #37, #47, #65) have eight containment links.
- [Six unmatched branches](https://github.com/vitrixLab/trade/blob/a0b0e0d3e04f76ac087cd5fd41772d8051531de0/docs/audit/swarm-2026-12-26/batch1/a03/branch-evidence.csv) need purpose or retention decisions for Alinea, paper gold, PythonAnywhere, #43 evidence and the two #52 review branches. Four issue-only branches link #2, #86, #102 and #108. Keep all pending review.
- Five review pages cover 89 PRs. All 43 replies resolve to roots. Of 90 roots, 80 are resolved and [ten remain open](https://github.com/vitrixLab/trade/blob/a0b0e0d3e04f76ac087cd5fd41772d8051531de0/docs/audit/swarm-2026-12-26/batch1/a02/threads.csv) on #28, #35, #59, #78 twice, #87, #88 twice, #133 and #136. #35 and #87 are outdated. All ten cited evidence targets resolve in the export or pinned Git files. Preserve the [#133 closure warning](https://github.com/vitrixLab/trade/pull/133#discussion_r5056964906). Open failing contexts remain on #65 and #118 (Vercel) and #109 (four Netlify contexts).

## TR-01 | Checker controls

On Windows and Python 3.12.5, the dated seven and Batch 1's 23 manifest entries all matched. Running `python -I -B` on `docs/audit/aap-2026-12-26/check_snapshot.py` and `test_check_snapshot.py -v` passed four published test methods and five after the local change. I independently ran the original, [published](https://github.com/vitrixLab/trade/blob/a0b0e0d3e04f76ac087cd5fd41772d8051531de0/docs/audit/aap-2026-12-26/check_snapshot.py) and working checkers against in-memory CSV copies, updating only fixture manifests except for the stale control.

All three accepted the original and rejected stale bytes and a dropped OBS. The original accepted ten A03 invalid branch cases and nine additional cases. Both corrected versions rejected all 19 and every single omission among 92 dated links. Only the working change also rejected four record-side failures, including a second reciprocated PR head and removing the head from both tables. Two distinct issue branches remained legal. See [A18-01 through A18-33](evidence.csv) and the [review](https://github.com/vitrixLab/trade/pull/136#discussion_r5057157068).

With replacement manifests, all three accept a substituted alias, impossible line, altered non-QA tip, invented relationship strength or bilateral removal of an optional issue link. The external comparisons above cover these limits on the actual data. No live network verification, product acceptance, human approval, status change or GitHub write occurred.

## AAP L1 draft

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "QA-TRACE-B6-A18-20261227",
  "title": "Independent final coverage and routing audit",
  "description": "Reconcile source aliases, relationships, working routes and checker results for TR-01 through TR-07.",
  "type": "audit",
  "lifecycle_status": "DRAFT",
  "claim_status": "INFERRED",
  "revision": "a0b0e0d3e04f76ac087cd5fd41772d8051531de0",
  "source": {
    "reference": "https://github.com/vitrixLab/trade/issues/135",
    "authority": "ORIGINATING",
    "persistence_class": "P3",
    "revision": "a0b0e0d3e04f76ac087cd5fd41772d8051531de0"
  },
  "relationships": [
    {"type": "derives_from", "target_id": "QA-TRACE-SWARM-20261226"},
    {"type": "references", "target_id": "QA-TRACE-20261226"},
    {"type": "references", "target_id": "QA-TRACE-B1-20261226"},
    {"type": "references", "target_id": "QA-TRACE-B5-A15-20261226"}
  ],
  "conformance_level": "L1",
  "updated_at": "2026-12-27T16:55:40Z"
}
```
