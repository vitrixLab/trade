# PR #87 follow-up audit

This report records the findings as of the reviewed commit. See the [draft 3 changes](README.md#draft-3-review-changes) for subsequent dispositions.

**Recommendation — keep the PR in draft and V1.2.2 proposed.** These six findings apply to the [14-file change at 62e0999](https://github.com/vitrixLab/trade/compare/38e327789fd2428c9e2a5eb686c8dac6b6af011c...62e099980990aaaaba7e81febc49884232ff845d). The first three reproduce earlier GitHub review findings. The remaining three come from this audit. All are open.

## P2 · Specification and governance

1. **Make the freeze recommendation conditional.** [Gates 10 and 11](https://github.com/vitrixLab/trade/blob/62e099980990aaaaba7e81febc49884232ff845d/docs/AAP_V1.2.2.md?plain=1#L577-L583) remain open, yet the text recommends freezing the baseline and describes the next deliverable as working against a frozen revision. The four historical editions are now in Git. Link and verify each edition, address the outstanding provenance requirements, and record the designated authority’s decision in [Issue #86](https://github.com/vitrixLab/trade/issues/86) before describing the baseline as frozen. [Review thread](https://github.com/vitrixLab/trade/pull/87#discussion_r4954813764)

2. **Match the assessment to the declared level.** An L3 record can supply a structurally valid [assessment reference](https://github.com/vitrixLab/trade/blob/62e099980990aaaaba7e81febc49884232ff845d/docs/AAP_V1.2.2.md?plain=1#L245) with `assessed_level: L2`. [VAL-16](https://github.com/vitrixLab/trade/blob/62e099980990aaaaba7e81febc49884232ff845d/docs/AAP_V1.2.2.md?plain=1#L391) does not explicitly reject this mismatch. Require equality with `conformance_level` and test a valid L3 assessment alongside an otherwise identical L2 substitution. [Review thread](https://github.com/vitrixLab/trade/pull/87#discussion_r4954813772)

3. **Define the overall result for mixed checks.** With one mandatory failure and one blocked check, [§9.1](https://github.com/vitrixLab/trade/blob/62e099980990aaaaba7e81febc49884232ff845d/docs/AAP_V1.2.2.md?plain=1#L359-L366) supports both FAIL and BLOCKED. Specify precedence and preserve individual results. Test both input orders and require the same overall result. [Review thread](https://github.com/vitrixLab/trade/pull/87#discussion_r4954813781)

4. **Reconcile DEFERRED requirements.** [§6.3](https://github.com/vitrixLab/trade/blob/62e099980990aaaaba7e81febc49884232ff845d/docs/AAP_V1.2.2.md?plain=1#L197) permits a target date in place of a review condition where practical. [§9.2](https://github.com/vitrixLab/trade/blob/62e099980990aaaaba7e81febc49884232ff845d/docs/AAP_V1.2.2.md?plain=1#L370) always requires a review condition. Decide whether an owner and target date alone suffice, then use that example to check both sections against the same rule.

5. **Align source authority requirements.** When an organization records its authority rules separately, [§5.3.3](https://github.com/vitrixLab/trade/blob/62e099980990aaaaba7e81febc49884232ff845d/docs/AAP_V1.2.2.md?plain=1#L114) requires `authority_declaration_ref`. The [source row](https://github.com/vitrixLab/trade/blob/62e099980990aaaaba7e81febc49884232ff845d/docs/AAP_V1.2.2.md?plain=1#L242) limits the explicit condition to AUTHORITATIVE sources, and [VAL-03](https://github.com/vitrixLab/trade/blob/62e099980990aaaaba7e81febc49884232ff845d/docs/AAP_V1.2.2.md?plain=1#L378) leaves the other designations unchecked for that reference. Test a SECONDARY source under separately recorded rules with and without the reference. State the same requirement in all three places.

## P3 · Offline report search

6. **Index the collapsed checker source.** The [search index](https://github.com/vitrixLab/trade/blob/62e099980990aaaaba7e81febc49884232ff845d/docs/audit/pr-87-aap/review.html?plain=1#L673-L686) caches rendered `innerText` at startup. Load the report with the checker collapsed, expand it, and search for `unique_keys`. Chromium displayed “No matches” at both 1366 and 390 pixels wide despite the visible function. Include the code in the index regardless of initial disclosure state and reveal matching code. Verify that clearing the filter restores all 12 sections.

## Verification scope

The [snapshot checker](https://github.com/vitrixLab/trade/blob/62e099980990aaaaba7e81febc49884232ff845d/docs/audit/pr-87-aap/check_snapshot.py) reproduced the stored JSON for publication `98c687b`. A separate comparison against `62e0999` confirmed unchanged mappings for 17 rules, 17 positive IDs and 38 negative IDs. All seven checksums inside the original ZIP matched its contents. These checks do not establish that the proposed AAP tests have run or that the archived editions match independently held originals.

OpenAI Codex · GPT-6 · 16 December 2026 UTC · Technical audit for [PR #87](https://github.com/vitrixLab/trade/pull/87). No independent sign-off or specification approval is implied.
