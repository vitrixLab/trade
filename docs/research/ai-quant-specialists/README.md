# AI quant trader specialists and trading psychology

**Research proposal · 12 December 2026 · Week 2 of 4**

Can an optional specialist character help a researcher catch weak evidence, explain downside and decide when to abstain without encouraging extra risk? Test that question in synthetic reviews before considering paid rollout. The proposed characters teach research habits. An authorized human owns the decision. [Architecture scope #33](https://github.com/vitrixLab/trade/issues/33) · [Sprint status](https://github.com/vitrixLab/trade/issues/2#issuecomment-7638775354)

| Artifact | What to use it for |
| --- | --- |
| [Evidence register](evidence.md) | Check each behavioral claim against the original study, its population, limitations and proposed response. |
| [Architecture and data ownership](architecture.md) | Trace the current replay and proposed private worker through authorization, evidence, risk checks and review. |
| [Pilot protocol](pilot.md) | Reproduce the controls, compare presentation modes, calculate costs and tail risk, and apply stop rules. |
| [Review cases](review-cases.csv) | Assign and record individual checks. Each row describes an expected result. Actual results belong in a dated run record. |
| [Agent 1 reproduction record](agent1-handoff.md) | Rerun the synthetic examples, verify the input hashes and inspect the workspace decision trace. |

## What the user controls

A researcher can name their specialist, choose a visual style or text-only mode, and set language, detail, coaching frequency and preferred explanation order. Show which preferences are in use and why. A user can inspect, change, pause or reset them. Keep the same evidence, uncertainty, warnings, veto reasons and review actions in plain mode.

| Specialist | Question the character asks | Evidence for progress |
| --- | --- | --- |
| Quant researcher | Which observations were visible when the decision was made? | Identify a late revision and reproduce the eligible pair alignment. |
| Risk reviewer | Which constraint stops this scenario? | Recompute a tail loss and explain the binding limit, including a boundary case. |
| Execution-cost analyst | Can you reconcile the order from quantity to net result? | Catch a one-unit estimate on a 100-unit proposal and verify both sides. |
| Trading psychology coach | What evidence would make you abandon this idea? | Apply one predeclared rule to a gain and a loss. A justified rejection or abstention earns equal credit. |

**Example progression.** A user chooses a quiet, concise researcher. In *Scout*, the character guides the user to the capture receipt. A verified exercise unlocks *Analyst*, where the user compares two interpretations of the same evidence. A reviewed counterexample unlocks a *Mentor* debrief and optional appearance changes. Show the completed exercise and rubric behind each change. Users can access the same exercises directly without progression. Levels describe practice history. They confer no credentials, model upgrades, decision rights or higher limits.

Progress is private and optional. Credit a verified milestone once per rubric version. Exclude rewards for trading, holding, profit, leverage, deposits, loss recovery or consecutive days. Avoid public rankings, countdowns and reminders that pressure a user to return. The coach may invite reflection. The user can skip it without losing progress. [Evidence on incentives and ranking](evidence.md#incentives-and-risk-taking)

## Paid preferences to evaluate

| Offer | Proposed choice | Test before rollout |
| --- | --- | --- |
| Go | One preferred specialist with personal settings and saved progress. | Switch to plain mode and inspect the same source, uncertainty and rejection reason. |
| Pro | Multiple saved profiles and paired, opposing explanations of one scenario. | Compare the same snapshot with two characters. The calculations and policy verdict must agree. |
| Ent (Enterprise) | Approved templates, roles, workspace policy, retention and audit exports. Members retain private coaching controls. | Two members use different styles. An administrator can inspect the policy version and review history while each member’s reflections stay private. |

These are packaging hypotheses. The existing proposal starts with a team pilot. Price, seat counts, compute allowances and provider rights require separate evidence. [SaaS plan](../../saas/plan.md) · [Rollout gates](../../database/multitenancy/integration-plan.md)

## Declared risk appetite

Ask separately about willingness to accept loss, capacity to absorb loss, horizon and constraints. A preference selects the explanation order. A confirmed numerical restriction can only narrow an exercise within the approved policy. Keep a voluntary preference distinct from a hard constraint. A user who declines profiling still has the plain review workflow.

For the same synthetic loss distribution, a cautious view opens with the worst losses, a balanced view compares the central and adverse scenarios, and an exploratory view shows sensitivity to assumptions. All three disclose the same costs, loss values, policy verdict and invalidation conditions. If willingness is high and capacity is low, explain the conflict and request clarification. Use neutral teaching while details are missing, conflicting or stale. Preserve any binding restrictions. Never infer appetite or mental state from tier, persona, clicks, P&L or recent losses. [Evidence on preferences and automation](evidence.md#preferences-and-automation)

## Review order

1. **Week 2.** Agent 1 reconciles the proposed flow with the local worker and documents gaps. Agent 2 independently checks replay and privacy boundaries. Agent 3 reproduces the refreshed cost comparison.
2. **Week 3.** Agent 1 prepares deterministic fixtures. Agent 2 checks equal access to evidence and failure behavior. Agent 3 independently checks loss arithmetic and incentive risks.
3. **Week 4.** Trace a volatility scenario to its immutable evidence and separate human decision. Record outstanding questions with their owners. Historical claims require admitted inputs and accepted costs.

Record reviews against exact revisions in [#42](https://github.com/vitrixLab/trade/issues/42#workstreams-and-ownership). The [central directive](https://github.com/vitrixLab/trade/issues/2#issuecomment-7638536465) owns priorities and [#43](https://github.com/vitrixLab/trade/issues/43) owns timing qualification.
