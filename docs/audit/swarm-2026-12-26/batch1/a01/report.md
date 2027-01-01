# A01 · Issue checklists and decision handoff

26 December 2026 UTC · [#135](https://github.com/vitrixLab/trade/issues/135) · TR-02 through TR-05 · Read-only triage

## Findings requiring coordinator action

1. **Administrative closures account for 78 unchecked entries.** [#42 transfer](https://github.com/vitrixLab/trade/issues/42#issuecomment-7646701472) and [#43 transfer](https://github.com/vitrixLab/trade/issues/43#issuecomment-7646702004) explicitly preserve pending work under [#51](https://github.com/vitrixLab/trade/issues/51). Its body line 34 confirms the handoff. [#2](https://github.com/vitrixLab/trade/issues/2) retains sprint acceptance. Keep both historical issues closed and trace each occurrence to the current acceptance record before deciding its status.
   - #42 has 23, 25 and 24 unchecked entries respectively in [the first](https://github.com/vitrixLab/trade/issues/42#issuecomment-7609100363), [second](https://github.com/vitrixLab/trade/issues/42#issuecomment-7609100953) and [third](https://github.com/vitrixLab/trade/issues/42#issuecomment-7609101618) lists. Preserve overlapping statements as separate sources during mapping.
   - #43 has six unchecked entries on the [replay directive](https://github.com/vitrixLab/trade/issues/43#issuecomment-7624616791). The [current register](https://github.com/vitrixLab/trade/issues/51#quote-replay-qualification) records a 100 ns integrity gap, failed dispersion thresholds on 10 of 20 timing metrics, and no commissioned performance candidate. Request independent same-revision integrity and stable timing evidence before qualifying a comparison. These are reported historical results, not new test executions.
2. **[#129](https://github.com/vitrixLab/trade/issues/129) is the only issue with no body or discussion checkbox.** It explicitly links [#130](https://github.com/vitrixLab/trade/pull/130). Audit the paper-only restrictions, then separately request beta results, deployment evidence and independent human review. A merged PR by itself cannot establish those outcomes.
3. **[The #51 supersession decision](https://github.com/vitrixLab/trade/issues/51#issuecomment-7841215537) redirects #83 to #88.** Preserve #79 for remaining implementation scope and check the current revision before reusing any historical verification.
4. **Review 16 baseline scope gaps.** Filter [issues.csv](issues.csv) by `confirm scope`. Each row has a next action. Separate index-only work such as [#63](https://github.com/vitrixLab/trade/issues/63) from product issues. A product PR mentioned in text is a lead, not proof of a native closing link. The flags come from the dated register. Use the coordinator's refreshed relationship scan to settle them.
5. **Ownership still needs a handoff.** All 37 open issues carry an assignee in the refresh. The last [agent register status](https://github.com/vitrixLab/trade/issues/51#issuecomment-7841116505) identifies unresolved limits, reviewer attribution and independent tester eligibility. The body-only checkmarks on #58, #60 and #61 reproduce 16 of 34, and #2 reproduces 4 of 49. Comments are counted separately. Confirm who can make decisions and provide independent backup.

## Coverage and limits

| Scope | Checked | Unchecked | Total |
|---|---:|---:|---:|
| Open issue records | 164 | 427 | 591 |
| Closed issue records | 54 | 78 | 132 |
| Total | 218 | 505 | 723 |

- [Issue criteria](issue-criteria.csv) contains 483 body entries and 240 discussion entries across 687 normalized groups. All 716 previously captured occurrence IDs, text groups and states matched. The seven additions belong to #135. Every criterion retains its URL and source line. Evidence status remains pending independent review.
- [Source review](source-review.csv) includes 39 issue bodies and 270 issue comments. Of 309 sources, 244 lack checkbox entries. The candidate lines flag language about pending actions, prerequisites or follow-up only. These hits can include historical and quoted material. Empty candidate fields do not establish absence of work.
- [Prose gates](prose-gates.csv) lists 14 selected decision points requiring further evidence. They can overlap other criteria and must not be added to checkbox totals. The scan is not an exhaustive human disposition of every prose source.
- The coordinator provided issue and comment snapshots. Checklist extraction matched list-style Markdown outside fenced code and omitted quoted lists. IDs follow the [dated inventory](https://github.com/vitrixLab/trade/blob/805e0e9148de38801735f1e7f198baf0243a97b4/docs/audit/aap-2026-12-26/tasks.csv). Full URLs and human-approved wording should be checked at each source before making changes.

OpenAI Codex, GPT-6 · A01 issue audit · QA-TRACE-20261226 · AAP 1.2.2 L1 working handoff · No GitHub writes, approvals, independent product tests or checklist changes.
