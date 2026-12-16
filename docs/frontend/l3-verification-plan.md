# [L3](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/frontend/fe-ui-plan-execution.md?plain=1#L45) independent verification plan for the sample portfolio dashboard

[Verification plan · PR #84](https://github.com/vitrixLab/trade/pull/84) · [Verification #80](https://github.com/vitrixLab/trade/issues/80) · [Parent #74](https://github.com/vitrixLab/trade/issues/74) · [Implementation #79](https://github.com/vitrixLab/trade/issues/79)

**Status on 16 December 2026 — awaiting [M2 · Tester eligibility](https://github.com/vitrixLab/trade/issues/51#issuecomment-7761060304:~:text=M2%20%C2%B7%20Record%20synthetic%20roles%20and%20independent%20testers) and [M3 · Six separate results](https://github.com/vitrixLab/trade/issues/51#issuecomment-7761060304:~:text=M3%20%C2%B7%20Return%20six%20separate%20P0%20results).** No independent result is recorded here. The [builder evidence](https://github.com/vitrixLab/trade/issues/74), [earlier audit](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/audit/pr-76.md) and [automated review](https://github.com/vitrixLab/trade/pull/76#issuecomment-7759537996) identify what to reproduce.

## Establish the revision and reviewer

1. Record the builder and eligible independent tester in [#51](https://github.com/vitrixLab/trade/issues/51). Confirm the authorized scope and the tester's independence. Keep blocked cases visible.
2. Use the [PR #76](https://github.com/vitrixLab/trade/pull/76) candidate [`553b5af83c8e61c103f80132fc51bb4e71f284f1`](https://github.com/vitrixLab/trade/commit/553b5af83c8e61c103f80132fc51bb4e71f284f1) and base [`38e327789fd2428c9e2a5eb686c8dac6b6af011c`](https://github.com/vitrixLab/trade/commit/38e327789fd2428c9e2a5eb686c8dac6b6af011c). The documentation PR does not contain the dashboard code.
3. Verify the checkout with `git rev-parse HEAD` and `git status --short`. Compare with the authorized revision before starting. If the candidate changes, record the new pair and repeat affected cases. Preserve earlier failures.
4. Use disposable local data and the [fixture configuration](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/frontend/playwright.config.ts). Record browser and OS versions, device, viewport, input, assistive technology, test service behavior and commands. Keep private accounts, session values, request headers and identifying screenshots out of published evidence.

## Agent 2 · [WP-9 · Accessibility and performance](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/frontend/fe-ui-plan-execution.md?plain=1#L62) and [WP-10 · Independent tests](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/frontend/fe-ui-plan-execution.md?plain=1#L63)

Record each applicable case in [#60](https://github.com/vitrixLab/trade/issues/60) using the [QA matrix](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/frontend/qa-audit-matrix-evidence-template.md). Start with the [dashboard](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/frontend/e2e/dashboard.spec.ts) and [account](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/frontend/e2e/account.spec.ts) suites. Distinguish browser assertions from manual observations.

| Case | Procedure | Expected result |
| --- | --- | --- |
| [A76-01 · Storage fallback](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/audit/pr-76.md?plain=1#L35) | Repeat with storage denied and quota exhausted. Mark the sample, visit the overview, return, clear it and reload. | Both views agree within the tab. The temporary marker explains its lifetime. Reload does not imply persistence. |
| [A76-02 · Cross-tab announcements](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/audit/pr-76.md?plain=1#L65) | Enable storage. Open two tabs, mark in the first, clear in the second and mark again in the first. Repeat with a screen reader. | State and live announcements follow each change. Record the actual spoken text and any repeated or omitted announcement. |
| [A76-03 · Initial state](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/audit/pr-76.md?plain=1#L75) | Save a marker, delay client scripts on reload, inspect the initial control and resume scripts. | The pending control is disabled. It does not assert an unreviewed result before reading storage. |
| [A76-04 · Keyboard toggle](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/audit/pr-76.md?plain=1#L85) | Tab to the control, activate with Enter and clear with Space. Inspect the accessible name, description, focus and status. | The name stays stable, pressed state changes, the clear hint is available and focus stays on the control. |
| [A76-05 · Session redirects](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/audit/pr-76.md?plain=1#L93) | Disable redirect following. Request the three private routes signed out. Test setup pending, expired, revoked, offline and unavailable sessions separately with local fixtures. | HTTP 307 targets are listed below. Verify private content stays isolated. On recovery, retry reads the session again. Record gaps against the route contract. |
| [A76-06 · Font loading](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/audit/pr-76.md?plain=1#L109) | At 320, 390 and 1280 px, delay the title font, release it, then repeat with the font unavailable. Measure the title and the following badges before and after. | At 390 px the title stays on two lines during the swap. Report any movement, clipping or horizontal overflow at each width. |

| Path | Exact signed-out Location |
| --- | --- |
| `/account` | `/login` |
| `/dashboard` | `/login?next=%2Fdashboard` |
| `/approvals` | `/login?next=%2Fapprovals` |

### Additional coverage

- Use the mobile, tablet, laptop, desktop and large-display widths in section 4 of the QA matrix. Record each tested combination. Include orientation, touch, keyboard-only navigation, visible focus, 200% and 400% zoom, reduced motion, rendered contrast and the source link's new-tab cue.
- Check public, setup-pending and eligible signed-in views against the [route contract](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/frontend/route-state-error-contract.md). Static sample data does not eliminate session failures. Distinguish a personal marker from shared review history.
- For [Q7 · Architecture verification](https://github.com/vitrixLab/trade/issues/51#issuecomment-7761060304:~:text=Q7%20%C2%B7%20Verify%20published%20architecture), compare the [inventory](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/frontend/architecture-inventory.md) with the actual candidate and report the [M8 · Architecture publication](https://github.com/vitrixLab/trade/issues/51#issuecomment-7761060304:~:text=M8%20%C2%B7%20Publish%20architecture%20through%20ARCHITECTURE.md) decision separately. For [Q4 · Responsiveness](https://github.com/vitrixLab/trade/issues/51#issuecomment-7761060304:~:text=Q4%20%C2%B7%20Measure%20responsiveness%20privately), supply lab conditions and measured samples to the performance owner. Field percentiles require field evidence.
- Record the browser and screen reader pairing for manual checks. If unavailable, mark that case blocked. Do not infer spoken output from a DOM assertion.

## Agent 3 · [WP-11 · Cost and risk review](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/frontend/fe-ui-plan-execution.md?plain=1#L64)

Use the [cost and risk checklist](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/frontend/cost-risk-provenance-ui-checklist.md). Verify that the sample identifies its source, unknown values and personal scope. Explain why any offer, pricing or fee calculation is inapplicable to this sample. Leave separate surfaces blocked until the owners provide authorized revisions and [finance](https://github.com/vitrixLab/trade/issues/44), [risk](https://github.com/vitrixLab/trade/issues/33) or [pilot](https://github.com/vitrixLab/trade/issues/54) inputs. Route exceptions to [#61](https://github.com/vitrixLab/trade/issues/61) and anonymized economics to [#54](https://github.com/vitrixLab/trade/issues/54).

## Evidence and reconciliation · [WP-12 · Owner decisions](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/frontend/fe-ui-plan-execution.md?plain=1#L65)

Copy one record per case and environment. A skipped check stays unverified. Use a reason for inapplicable cases and name the missing prerequisite for blocked ones.

```yaml
case:
revision:
base:
date_utc:
builder:
independent_tester:
environment:
fixture_and_role:
steps_or_command:
expected:
observed:
result: unknown
reason_or_blocker:
sanitized_artifact:
defect_owner_and_link:
retest_revision_and_result:
```

Return dated results, failures, outstanding risks and the rollback owner to [#53](https://github.com/vitrixLab/trade/issues/53). Reconcile the existing [assignment rows](https://github.com/vitrixLab/trade/issues/51) and link the evidence from [verification issue #80](https://github.com/vitrixLab/trade/issues/80). Owners decide disposition. Keep deployed identity with [#25](https://github.com/vitrixLab/trade/issues/25).

[Canonical documentation linking rule](https://github.com/vitrixLab/trade/issues/29#issuecomment-7771058121) · [Work directory and owners](https://github.com/vitrixLab/trade/issues/51#issuecomment-7761060304)

Prepared by OpenAI Codex (GPT-6) as a verification plan. An eligible reviewer must supply the independent results.

_AI-Tool: OpenAI Codex · AI-Model: GPT-6 · Role: documentation indexing · Generated: 2026-12-16 · Scope: navigation and references only._ No runtime tests or owner decisions were made in this edit.
