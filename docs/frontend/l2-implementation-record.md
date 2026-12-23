# L2 implementation record for the sample portfolio dashboard

[Implementation #79](https://github.com/vitrixLab/trade/issues/79) · [Parent #74](https://github.com/vitrixLab/trade/issues/74) · [Independent verification #80](https://github.com/vitrixLab/trade/issues/80)

On 16 December 2026, the dashboard was in review on [PR #76](https://github.com/vitrixLab/trade/pull/76). The implementation lives on that branch. This record identifies what to verify and what remains outside the approved sample.

| Revision | Commit |
| --- | --- |
| Base on main | [`38e327789fd2428c9e2a5eb686c8dac6b6af011c`](https://github.com/vitrixLab/trade/commit/38e327789fd2428c9e2a5eb686c8dac6b6af011c) |
| Candidate on docs/frontend-UI-flow | [`553b5af83c8e61c103f80132fc51bb4e71f284f1`](https://github.com/vitrixLab/trade/commit/553b5af83c8e61c103f80132fc51bb4e71f284f1) |
| Original audit target | [`8ee88cf`](https://github.com/vitrixLab/trade/commit/8ee88cf047c269d3a73f73e51622669c85da0f5c) |

## What changed

The guarded [dashboard](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/frontend/app/dashboard/page.tsx) displays an illustrative portfolio. It identifies user-reported values, explains why market value is unknown and links to the source. The review marker belongs to a dated sample in one browser. It grants no team approval and cannot place an order.

The [audit](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/audit/pr-76.md) describes the earlier revision. Use the following table to trace each reported behavior to the fixes and the remaining checks.

| Finding | Expected behavior at the candidate | Change and regression coverage |
| --- | --- | --- |
| A76-01 | When storage is denied or full, the overview and dashboard agree within the tab. Reloading can discard temporary markers. | [Shared marker store](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/frontend/lib/review-markers.ts) and [overview](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/frontend/app/review-workspace.tsx), `cfdabd6` |
| A76-02 | With working storage, clearing a review in a second tab updates the first tab's status. Marking again announces the new change. | [Dashboard interaction tests](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/frontend/e2e/dashboard.spec.ts), `cfdabd6` |
| A76-03 | Before the browser reads storage, the control is disabled and reports a pending check. | [Dashboard view](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/frontend/app/dashboard/dashboard-view.tsx) and delayed-script test, `cfdabd6` |
| A76-04 | The enabled control keeps the name “Mark as reviewed”. Its pressed state, clear hint and keyboard focus reflect the interaction. | [Keyboard and focus checks](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/frontend/e2e/dashboard.spec.ts), `553b5af` |
| A76-05 | Signed-out requests preserve the exact HTTP 307 destinations below. Session outages and recovery need separate evidence. | [Route contract](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/frontend/route-state-error-contract.md) and [account tests](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/frontend/e2e/account.spec.ts), `553b5af` |
| A76-06 | At 390 px the heading stays on two lines before and after the web font loads. | [Title fallback](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/frontend/app/dashboard/dashboard.module.css) and delayed-font test, `553b5af` |

| Signed-out request | Expected Location |
| --- | --- |
| `/account` | `/login` |
| `/dashboard` | `/login?next=%2Fdashboard` |
| `/approvals` | `/login?next=%2Fapprovals` |

## Builder evidence

On Windows 10 with Node 22.23.4, Python 3.12.5 and Playwright 1.65.2, the candidate passed lint, TypeScript, the production build and 15 Chromium integration tests. The dashboard suite passed eight tests each in Firefox and WebKit. These are 31 browser executions with overlapping scenarios.

To reproduce the Chromium run, check out the candidate in a disposable checkout, activate a clean Python environment and run the following from its root in PowerShell. Use the local test fixtures and keep ports 13000 and 18000 free.

```powershell
python -m pip install -r backend/requirements-pythonanywhere.txt
Set-Location frontend
npm ci
npx --no-install playwright install chromium
$env:BACKEND_ORIGIN = 'http://127.0.0.1:18000'
npm run lint
npx tsc --noEmit
npm run build
npm run test:integration -- --reporter=list
```

[Run 49719275401](https://github.com/vitrixLab/trade/actions/runs/49719275401) passed. [Run 49719279419](https://github.com/vitrixLab/trade/actions/runs/49719279419) passed after retrying browser setup following a package feed HTTP 403. Both Vercel checks passed. All six review threads were resolved. The [automated review](https://github.com/vitrixLab/trade/pull/76#issuecomment-7759537996) reported no major issues. Independent verification remains open.

## Remaining work by package

The [execution register](https://github.com/vitrixLab/trade/blob/553b5af83c8e61c103f80132fc51bb4e71f284f1/docs/frontend/fe-ui-plan-execution.md) defines the original scope. For each additional increment, record the owner decision, authorized files, branch and base, test results, failures and rollback in #79. Send the exact candidate to #80.

| Package | Evidence from the sample | Remaining decision or work |
| --- | --- | --- |
| WP-4 · U1/U3/U4/U6 | Sample attribution and browser-only marker | Product owns M6 migration and legacy links. Verify freshness, fallback and separation of private history. |
| WP-5 · U2/G5 | Signed-out redirects | Coordinate session recovery with API and Ops. Deployed identity stays with [#25](https://github.com/vitrixLab/trade/issues/25). |
| WP-6 · G1–G4/G6/G8 | No queue or decision changes | Keep [#59](https://github.com/vitrixLab/trade/pull/59) and [#62](https://github.com/vitrixLab/trade/pull/62) on their existing path. Preserve read-only roles. Record M1, M2/M3 and G8 decisions. |
| WP-7 · W1/W2/W5/W7 | Sample provenance only | Product and billing own M7, invitations and offer scope under #33 and #54. |
| WP-8 · R1/R3/R6/R7/R8 | No live valuation or worker outputs | Supply #44 inputs and authorized worker, localization, risk and finance views to #61. |
| WP-9 · Q1–Q6/Q9/Q10 | Selected keyboard, reflow and font checks | Complete the independent matrix and route findings to the design, QA and performance owners. |

**Rollback** — While #76 is open, withhold the affected change on its branch if a regression appears. If integrated, the implementation owner can revert the affected fix with its dependent tests and rerun the dashboard and account suites. Reverting this record alone has no runtime effect.

Prepared by OpenAI Codex (GPT-6) for #79. The builder evidence does not grant L1 approval, independent QA or #53 acceptance.
