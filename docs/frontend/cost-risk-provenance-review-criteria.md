# Agent 3 cost, risk, provenance and tier review criteria

**Status:** Agent 3 review criteria and dependency record for authorized UI surfaces; analysis/review input only, not a pricing/offer/limit decision or readiness claim.<br>
**Date:** 16 December 2026<br>
**Role:** Agent 3 ([#61](https://github.com/vitrixLab/trade/issues/61))<br>
**Parent / sub-issue:** [#53](https://github.com/vitrixLab/trade/issues/53) · [#74](https://github.com/vitrixLab/trade/issues/74)<br>
**Plan source:** [#53 FE/UI plan and adoption synthesis comment](https://github.com/vitrixLab/trade/issues/53#issuecomment-7755604683)<br>
**Research synthesis:** [`stabilisation-demo-fe-ui-ux-adoption.md`](https://github.com/vitrixLab/trade/blob/1d46307d5aab8335e2bf7d8fdd94c08f012c2d03/docs/frontend/research/stabilisation-demo-fe-ui-ux-adoption.md) on PR [#73](https://github.com/vitrixLab/trade/pull/73) at `1d46307d5aab8335e2bf7d8fdd94c08f012c2d03` (open, unmerged)<br>
**Execution register:** [`fe-ui-plan-execution.md`](./fe-ui-plan-execution.md)

> **Boundary.** This document records review criteria and dependencies only. It does not publish or approve pricing, offers, tiers, limits, entitlements, pilot terms or risk thresholds; does not authorize runtime UI implementation; does not grant customer-validation, G7/deployed-identity, #53 gate or M4 readiness claims; and does not replace Product/billing decisions, Agent 2 independent persistence/record verification or formal #53 disposition. No BookFlow commerce/checkout/pricing flows, SLA formulas or valuation classes are adopted.

## 1. Applicable surfaces and current scope status

| Surface / inventory IDs | Owner path | Review criteria applicability | Current status at 16 December 2026 |
| --- | --- | --- | --- |
| #44 cost breakdown display; R8 finance consumers/export; estimated-vs-actual and unknown-legacy presentation | Agent 1 UI implementation; Agent 2 persistence/record verification; Agent 3 cost/risk review; Product/billing/#44 contract owner | **Applicable when a pinned authorized surface exists** | Criteria recorded below; no authorized #44 UI surface/pinned integration revision supplied; review blocked pending contract/implementation pin |
| #33 / #54 · W5/W7 tier, offer, rights, limits and trust clarity | Design/frontend + Agent 1 UI; Agent 2 verification; Agent 3 offer/tier/economics review; Product/billing own offer/pricing/publication decisions | **Applicable when a pinned authorized surface exists** | Criteria recorded below; M7 payer/seat/grant scope and Product/billing offer decisions open; human usage/metered costs not supplied; review blocked |
| R3 / R7 / R8 risk stops, warnings, vetoes, provenance and tier-neutral outcomes | Agent 1 UI implementation; Agent 2 verification; Agent 3 cost/risk review; human limits/runtime risk producer pending | **Applicable when a pinned authorized surface exists** | Criteria recorded below; human limits, exposures, runtime cases and risk-report producer pending; review blocked |
| `/dashboard` sample-only increment on PR #76 (`9a0f4b3` + `83bea9b`, evidence `70fa4ee`) | Agent 1 implementation; Agent 2 verification (#60) | **Not applicable to Agent 3 cost/risk/tier/offer review** | Static illustrative snapshot with no live valuation, price, fee, tier, offer, risk-control execution or financial arithmetic; labels `Illustrative sample`, `User-reported` and `Market value unknown`; Agent 3 review not claimed |

## 2. Common provenance and truthfulness criteria (all applicable surfaces)

| ID | Criterion | Required evidence | Disposition rule |
| --- | --- | --- | --- |
| A3-P1 | Currency amounts show explicit currency codes and units/bases (per share, per troy ounce, per contract, points, percent) and distinguish quote currency from display/account currency | Pinned screen/test or fixture showing labels and units | Fail if unit/currency/base is missing or ambiguous; blocked if fixture not supplied |
| A3-P2 | Rates and conversions identify source, rate type (scheduled vs effective, fixed vs floating, spot vs close vs reference), observation/effective date-time/timezone and rate value | Fixture/source citation plus displayed metadata | Fail if rates are presented without provenance/date; blocked if source contract missing |
| A3-P3 | Models, formulas, fee basis and assumptions are distinguishable from measured/actual facts; formulas are traceable to the displayed numbers (for example fee basis price × quantity, not a single-share price for a multi-share order) | Formula/calculation fixture and screenshot/text assertions | Fail if assumption is labeled as measured fact or arithmetic basis is omitted/misleading |
| A3-P4 | Estimated vs actual status is explicit per component and total, including reconciliation or variance where both exist; partial/unavailable/fallback states are first-class | State fixtures/screenshots for estimated, actual, partial, fallback | Fail if estimated and actual are conflated or unavailable becomes zero/success |
| A3-P5 | Unknown/legacy/missing values are not coerced to zero or silent defaults and are visibly distinguishable from zero; no false precision beyond source precision | Fixture with unknown/zero/legacy values | Fail on false precision or silent default; blocked if legacy fixture absent |
| A3-P6 | Saved components, totals and exports/consumers agree with displayed values/provenance; rounding/minimum/maximum/cap/waiver rules and rounding tolerances are stated where they affect totals | Reconciliation fixture, export sample/consumer pin | Fail if total/export mismatch is unexplained; blocked if consumer/export pin missing |
| A3-P7 | Consequential actions remain human-controlled (`Generate → Review → Modify → Accept → Commit` where AI-assisted); a recorded approval never places an order; a non-AI/manual path remains practical where applicable | Pinned flow/test demonstrating review before commit and no order placement | Fail if UI implies automatic execution/order placement or removes human confirmation |
| A3-P8 | Evidence remains sanitized and traceable: no secrets/tokens/private reflections/customer data/prompts/identities; source/time/status recorded without inventing provenance | Sanitized evidence record and provenance links | Fail on unsanitized evidence or missing provenance; skipped checks never pass |

## 3. #44 cost breakdown and finance consumer criteria

| ID | Criterion | Required evidence |
| --- | --- | --- |
| A3-C1 | Each cost component (commission, exchange/regulatory fee, tax, spread/slippage where displayed, minimum/cap or waiver) has a clear label, amount, currency and source/effective time; components reconcile to total | Pinned UI fixture/assertions and arithmetic reconciliation |
| A3-C2 | Costs calculated on the correct quantity/order basis (for example 100-share order uses price × 100 shares where the fee basis requires notional, not the price of one share); buy/sell and order-type basis is explicit | Pinned calculation fixture/test and formula reference |
| A3-C3 | FX conversion shows rate, source/date/time, direction and any fee/spread; converted and original currency values are distinguishable; total uses consistent rounding | Currency/FX fixture and reconciliation |
| A3-C4 | Estimated-vs-actual presentation shows captured assumptions and later actual/reconciliation without rewriting history silently; unknown legacy values remain labeled unknown | State fixtures for estimated, actual, legacy unknown |
| A3-C5 | Export/consumer outputs preserve the same components, totals, currency, status and provenance as the UI; legacy-read behavior and invalid/partial writes are covered with Agent 2 | Export sample, consumer integration pin, persistence/record result reference |
| A3-C6 | Accessibility/state presentation: status/provenance not communicated by color alone; numbers/units readable under wrapping/zoom; errors/unavailable states identified and recoverable; no hidden or de-emphasized cost disclosure | Pinned UI evidence + Agent 2 accessibility checks |

## 4. #33 / #54 · W5/W7 tier, offer and trust clarity criteria

| ID | Criterion | Required evidence |
| --- | --- | --- |
| A3-T1 | Tier/offer presentation compares same rights, limits, prices and veto/eligibility rules across profiles/tiers without cherry-picking or hidden conditions; differences are explained in plain language | Pinned comparison surface/fixture covering profile/tier matrix |
| A3-T2 | Trial/pilot/proposed terms, quote period, seat/payer/workspace scope (M7) and renewal/cancellation conditions are explicitly marked proposed/provisional or approved by Product/billing; no launch/publication claim without decision | Source decision record + pinned surface copy/test |
| A3-T3 | Conversion/upgrade prompts are transparent and non-manipulative: no fake urgency/scarcity, confirmshaming, prechecked paid add-ons, hidden fees or obstruction of decline; free/decline path is clear | Pinned interaction evidence and review notes |
| A3-T4 | Human usage, metered costs, same-team overlap and incremental economics are labeled synthetic where synthetic and not claimed as human/realized economics; economics recorded anonymously in #54 with no identities or private data | Sanitized data/fixture and #54 ratio/overlap notes where authorized |
| A3-T5 | Nav/entry/reviewer inclusion for public sample vs invite/handoff does not blur sample/private/team history; offer/tier language does not imply paid access or portfolio decisions that Product/billing have not approved | Pinned copy/route/role evidence |
| A3-T6 | Any generated offer/plan explanation remains human-controlled and provenance-labeled; same numbers and vetoes apply across profiles/tiers; no favorable-output bypass | Human-control flow fixture and parity test reference |

## 5. R3 / R7 / R8 risk stop, warning and veto criteria

| ID | Criterion | Required evidence |
| --- | --- | --- |
| A3-R1 | Risk stops, warnings and vetoes are explicit, attributable to rule/limit/scope and time, and presented with a non-color cue; unknown/unavailable risk status is not shown as clear/pass | Pinned state fixture for clear/warning/stop/veto/unknown plus screen-reader/text assertions |
| A3-R2 | A veto or stop cannot be bypassed by a more favorable output, profile or tier; read-only/ineligible roles cannot be shown actionable confirmation controls that imply authority they do not have; recorded approvals never place orders | Role/permission matrix evidence, negative tests, pinned UI |
| A3-R3 | Risk output provenance includes inputs/assumptions/limits and estimated-vs-actual status where applicable; synthetic tails or synthetic risk views are labeled synthetic; human limits/exposures are not invented | Source/rule pin + sanitized fixture |
| A3-R4 | Tier-neutral outcome semantics: same risk condition produces consistent warning/stop/veto meaning across profiles/tiers; paid tier does not silently relax risk controls without an explicit approved policy decision | Parity fixture/matrix and policy decision reference |
| A3-R5 | Agent 3 review is coordinated with Agent 2 verification of persistence/records/access states without duplicating QA; exceptions/findings recorded in #61 and blockers in #53/#51 | Cross-links to #60 evidence and #61 findings |

## 6. Dependencies and blocked inputs

| Dependency | Owner | Needed for | Current state |
| --- | --- | --- | --- |
| M1 numeric invite/decision limits, windows, scope/retries | Engineering + Ops + Agent 1 | G6/security rate-limit UI and limit disclosure tests; no invented limits in UI copy | Open/unanswered per #58/#51 |
| M2/M3 distinct eligible builder/tester mapping | Agent 1 + Agent 2/QA | Independent verification and separation of authoring/review evidence | Pending per #51/#60 |
| M6 shared workspace home/route migration | Product | Route/IA/shell/dashboard and offer-surface placement | Proposed only; pending |
| M7 payer, seat, grant and entitlement scope | Product + billing | Tier/offer/entitlement rights and limits presentation | Open; clarify per #51 |
| G8 optional attribution field | Decision owner | Decision-form label/wording/schema; Agent 3 does not decide schema | Unanswered; neutral label retained |
| #44 cost contract and pinned integration revision | Product/billing + Agent 1 with Agent 2 | Cost breakdown criteria A3-C1–A3-C6; consumer/export checks | No authorized implementation/consumer pin supplied; blocked |
| #33/#54 meters, rights quotes, human usage and anonymized economics | Product/billing/Ops + Agent 2 | W5/W7 tier/offer and economics checks | Human usage/metered costs not supplied; blocked |
| R3/R7/R8 human risk limits, exposures, runtime cases and risk-report producer | Risk/Engineering owners | Risk stop/warning/veto review | Pending; blocked |
| L1 design-system approval and bounded L2 authorization | Design/frontend owner + #53 owner | Any runtime UI changes to these surfaces | Not granted; no runtime work authorized here |
| Deployed identity / G7 | Ops + auth owner under #25 | Deployed-identity verification | Outside Agents 1–3; blocked/no deployed revision |

## 7. Review method and evidence protocol

1. **Preconditions before a formal review:** pinned revision/base SHA, environment, route/surface, authorized scope, synthetic/sanitized fixtures, formulas/rate sources, role/tier matrix and Agent 2 persistence/record references where applicable. Missing inputs stay `blocked`.
2. **Disposition vocabulary:** `pass`, `fail`, `blocked`, `unknown` per criterion with expected vs actual, reproduction/evidence, severity, owner and acceptance test. Skipped checks never pass.
3. **Segregation:** Agent 1 authors/implements; Agent 2 independently verifies UI/runtime/persistence; Agent 3 independently reviews cost/risk/provenance/tier/offer semantics. Because this record was authored in the same chat session as the other agent handoffs, it is criteria authoring only and does not claim eligible independent review or acceptance.
4. **Outputs:** findings/exceptions recorded in [#61](https://github.com/vitrixLab/trade/issues/61); anonymized economics only in [#54](https://github.com/vitrixLab/trade/issues/54); dated evidence summaries in [#53](https://github.com/vitrixLab/trade/issues/53); workload/ownership updates in [#51](https://github.com/vitrixLab/trade/issues/51). No pricing/offer/launch/limit/readiness decision is recorded in criteria or review notes.

## 8. Related records

- [Parent #53](https://github.com/vitrixLab/trade/issues/53) · [FE/UI plan comment](https://github.com/vitrixLab/trade/issues/53#issuecomment-7755604683)
- [Execution sub-issue #74](https://github.com/vitrixLab/trade/issues/74) · [Execution register](./fe-ui-plan-execution.md) · [Architecture inventory](./architecture-inventory.md) · [Q7 verification](./architecture-inventory-verification.md)
- [Agent 1 #58](https://github.com/vitrixLab/trade/issues/58) · [Agent 2 #60](https://github.com/vitrixLab/trade/issues/60) · [Agent 3 #61](https://github.com/vitrixLab/trade/issues/61)
- [PR #73 research synthesis](https://github.com/vitrixLab/trade/pull/73) at `1d46307` · [PR #76](https://github.com/vitrixLab/trade/pull/76) `/dashboard` increment and L0 records
