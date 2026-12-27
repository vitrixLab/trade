# Batch 6 · Independent checks

**27 December 2026 UTC · [QA v2 6308ab2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285) · Acceptance pending**

The agents used separate contexts. They read the earlier evidence and tested it against the pinned sources. They are AI contributors. Human reviewer eligibility, decision authority and sign-off remain open.

| Assignment | Result | Evidence |
|---|---|---|
| [A16 · Regression](a16/README.md) | 13 local reproductions and one replay of A11’s malformed-response probe. All 14 cases remain pending review. | [Cases, steps and expected results](a16/evidence.csv) |
| [A17 · Checked claims](a17/README.md) | 378 checked lines at 103 source URLs across 69 records, including one mirrored pair. Each line has a proposed amendment or retention reason. | [Checked claims](a17/checked.csv) |
| [A18 · Coverage](a18/README.md) | Independently rebuilt the inventory and verified branch-reference tests. Corrected routing for all 311 sources on the 21 legacy PRs, including 20 on three PRs with no checkboxes. | [Independent controls](a18/evidence.csv) and [proposed review routes](../pr-routes.csv) |

## Proposed review sequence

1. **Protect existing records.** Review A16-01 through A16-05 with [#102](https://github.com/vitrixLab/trade/issues/102), [#132](https://github.com/vitrixLab/trade/issues/132) and [#55](https://github.com/vitrixLab/trade/issues/55). Confirm UTC on every retry and read, validate the research fixture, preserve uniqueness and handle conflicting records without silent loss. Rehearse a second update after rollback before using a deployment procedure.
2. **Prevent repeat AI requests and lost results.** Review A16-08 through A16-10 with [#112](https://github.com/vitrixLab/trade/issues/112) and the [#134 comparison](threads.md#governance-and-ci). Test concurrent cold reuse, remounting, both completion orders, explicit refresh and incomplete upstream responses. A11’s contact-retention finding needs a separate retention decision.
3. **Preserve calculation and paper boundaries.** Review A16-06, A16-07, A16-11 and A16-12 against [#44](https://github.com/vitrixLab/trade/issues/44) and [#129](https://github.com/vitrixLab/trade/issues/129). Decide how to handle sub-microsecond inputs and invalid costs. Distinguish paper tickets from unrelated plans and keep retrieval provenance consistent.
4. **Reconcile what reviewers and readers see.** Verify A16-13, A16-14 and the [chart, bookmark and publishing evidence](../batch3/README.md). Restore or retire the missing specialist tests through a recorded decision. Reconcile media use and source credit with [#94](https://github.com/vitrixLab/trade/issues/94).

The [thread report](threads.md) records all ten open review discussions, the three open PRs with preview failures and the historical check contexts. No reviewer action is implied.

## Coordinator follow-up to A18

A further read of GitHub timelines confirmed the seven links that were pending in A18. The [relationship register](../relations.csv) records the result. Both the issue and PR views were queried. All filtered connections reported no next page. The PR connection totals differed from their filtered node counts, so the coordinator also fetched unfiltered PR events, including the final pages for #24 and #88. All 89 PRs returned the same cross-references by both methods.

The original 487 issue–PR pairs retained their recorded strongest signal. Twelve more came from the body, title and branch scan and 71 more from inspecting timelines in both directions. Of the resulting 570 pairs, 31 have a closing reference, six more match a development branch, 455 more are mentions and 78 rely on timelines alone. The 722 cross-reference events between same-repository issues and PRs are counted separately. A newly observed relationship may predate the audit.

## Pin exceptions

The [file reference register](../pins.csv) retains each distinct source line and normalized pinned GitHub blob URL. Among 1,486 rows, all file targets resolved locally. 488 URLs had no line anchor and 994 ranges were within bounds. Four citations overshot their final line. Verify meaning before publishing a successor to any comment.

| Source and source lines | Cited range | Available range at the original commit |
|---|---|---|
| [#54 correction](https://github.com/vitrixLab/trade/issues/54#issuecomment-7795728804) · 27 and 107 | 67–166 | [plans.py 67–165](https://github.com/vitrixLab/trade/blob/be841ece0920bf5ddd0bffa58aeab0e9cfc1c766/backend/app/db/plans.py#L67-L165) |
| [#61 comment](https://github.com/vitrixLab/trade/issues/61#issuecomment-7764873541) · 12 | 96–155 | [cost_model.py 96–150](https://github.com/vitrixLab/trade/blob/aab525b1e1d8f1bf150bc52a9572d48d5c4d5b23/backend/app/strategies/cost_model.py#L96-L150) |
| [#106 comment](https://github.com/vitrixLab/trade/pull/106#issuecomment-7812102858) · 9 | 30–39 | [server-access.ts 30–38](https://github.com/vitrixLab/trade/blob/0eb0e2115dd7c361efe3b1e73ee6fdff7f7c3030/frontend/lib/server-access.ts#L30-L38) |

Only literal same-repository blob links using a 7–40 hexadecimal revision were scanned. Line numbers were counted in the object bytes. Display query strings were removed. File existence and line bounds provide no assurance that the citation supports a claim.
