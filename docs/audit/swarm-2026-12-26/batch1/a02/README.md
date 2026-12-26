# A02 | PR audit and review handoff

26 December 2026 · AAP 1.2.2 L1 · QA-TRACE-20261226 / A02 · Read-only working report for [#135](https://github.com/vitrixLab/trade/issues/135). QA baseline [6308ab2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285).

## Coverage

| [PR state](prs.csv) | PRs | Checked | Unchecked |
|---|---:|---:|---:|
| Open | 37 | 97 | 133 |
| Merged | 47 | 46 | 21 |
| Closed without merge | 5 | 17 | 8 |
| Total | 89 | 160 | 162 |

All 322 [checkbox occurrences](tasks.csv) retain their dated occurrence IDs. There are 269 normalized texts and no occurrence changes since the original PR capture. This includes nine entries on #133 shared with #132. Count those once after matching criteria. Keep both source links. Revalidate the 160 checked claims separately.

The [source register](sources.csv) includes 89 bodies, 420 conversation comments, 133 inline comments and 111 reviews. Checked pagination totals for reviews and threads. Of 753 distinct source URLs, 61 contain parsed checkboxes and 47 have empty bodies. Review remaining prose, including open #66, #67, #70, #109, #118 and #136 with no parsed boxes. Only Markdown list checkboxes outside fences were counted. Source texts use the original sanitized excerpts. No automated disposition of prose or duplicate text is implied.

## Decision queue

Of 90 review threads, [ten remain unresolved](threads.csv). The eight captured threads persist, including two marked outdated. The new ones are both P2. Source labels total one P1, eight P2 and one unrated. The register links each to a revision, observation and requested retest. Findings other than the #136 probe are static comparisons, pending independent verification.

1. [#136 P2](https://github.com/vitrixLab/trade/pull/136#discussion_r5057157068) reproduced at adfe5c0. The checker verifies the QA tip and manifest but accepts three invalid branch links with matching digests. The local reproduction used disposable copies of pinned Git files. See the [published regression tests](../../../aap-2026-12-26/test_check_snapshot.py). Original passed and a stale digest failed. Replacing issue #77 with a missing ID, substituting issue #77 for PR #85 or using unrelated PR #88 each returned zero after recalculating the test fixture digest. Expect rejection in all three cases. Validate reciprocal branch names while preserving historical PR tips.
2. [#133 P2](https://github.com/vitrixLab/trade/pull/133#discussion_r5056964906) remains open. Its body contains `Closes #132` while GitHub returned no active closing references. Do not assume automatic closure. Recommend `Refs #132` until implementation and QA evidence are accepted.
3. Verify the outdated P1 on #35 against the current schema registry. Preserve the current 401/503 handling when considering #59. Test hydration on #88 against QA with saved bookmarks. Distinguish the existing QA scallop fix from #88 source behavior.
4. Review the 29 unchecked entries on historical work. #91 and #103 account for 14 frontend checks. #113, #115 and #116 account for six deployment checks. #119 needs one CI reconciliation. Closed #78, #81, #82 and #83 have two each. Check successor #85 for the #78 findings.
5. Open #65 and #118 report failed Vercel checks. #109 reports four failed Netlify contexts. Inspect the pinned runs before attributing causes. GitHub assignment alone establishes neither a backup nor an independent verifier.

No GitHub writes, deployments, paid requests or branch changes. Prepared by OpenAI Codex, GPT-6, A02. TR-04 to TR-07 remain pending.
