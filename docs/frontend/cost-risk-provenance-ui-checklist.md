# Agent 3 cost, risk, provenance and tier UI checklist (L1 draft)

**Status:** **L1 review checklist and coverage observations — not a surface review, not an approval, not a pricing/offer/tier decision.** All surface reviews remain `blocked` pending pinned authorized surfaces/inputs; no readiness, limit, entitlement or acceptance claim is made.<br>
**Date:** 16 December 2026<br>
**Role:** Agent 3 ([#61](https://github.com/vitrixLab/trade/issues/61))<br>
**Parent / sub-issue:** [#53](https://github.com/vitrixLab/trade/issues/53) · [#74](https://github.com/vitrixLab/trade/issues/74)<br>
**Plan source:** [#53 FE/UI plan and adoption synthesis comment](https://github.com/vitrixLab/trade/issues/53#issuecomment-7755604683) · Phase 1 L1 design-system documentation row<br>
**Criteria source:** [`cost-risk-provenance-review-criteria.md`](./cost-risk-provenance-review-criteria.md) at `a65b888ab3ebc3d98f1d1658689b694b67e50716` (A3-P1–P8, A3-C1–C6, A3-T1–T6, A3-R1–R5)<br>
**L1 drafts reviewed for coverage:** Agent 1 [`design-system-foundation.md`](./design-system-foundation.md) and [`route-state-error-contract.md`](./route-state-error-contract.md) at `ef2b7561151dfe7ac0326db2ce959b471ad8dcb1`; Agent 2 [`qa-audit-matrix-evidence-template.md`](./qa-audit-matrix-evidence-template.md) and [`l1-design-system-draft-verification.md`](./l1-design-system-draft-verification.md) at `7d686aeed2d2c14a62d667805621637755d0a9fc`<br>
**Execution register:** [`fe-ui-plan-execution.md`](./fe-ui-plan-execution.md)<br>
**Source pin:** `origin/main` at `38e327789fd2428c9e2a5eb686c8dac6b6af011c` plus `/dashboard` sample increment (`9a0f4b3`, `83bea9b`, evidence `70fa4ee`; PR [#76](https://github.com/vitrixLab/trade/pull/76))

> **Decision boundary and independence note.** This document converts existing Agent 3 review criteria into a UI review checklist and records L1 documentation coverage only. It does not publish/approve pricing, offers, tiers, limits, entitlements, pilot terms or risk thresholds; does not authorize runtime UI work; does not decide #44/#33/#54 acceptance criteria; does not verify G7 deployed identity; and does not replace Agent 2 independent persistence/access verification or formal #53 disposition. This was authored in the same chat session as the Agent 1/Agent 2 passes, so it is **not** an eligible independent review and does not satisfy M2/M3. No BookFlow commerce/checkout/pricing flows, SLA formulas or valuation classes are adopted.

## 1. Applicable UI surfaces and current readiness

| Surface / inventory IDs | UI elements in scope | Review criteria | Readiness at 16 December 2026 |
| --- | --- | --- | --- |
| #44 cost breakdown display; R8 finance consumers/export; estimated-vs-actual/unknown-legacy presentation | Cost rows, labels, currency/units, totals, estimated/actual badges, export/consumer status, unknown values | A3-P1–P8, A3-C1–C6 | **Blocked** — no authorized #44 UI surface, contract or pinned integration revision; `/approvals` is a static illustrative record, not a live cost breakdown |
| #33 / #54 · W5/W7 tier, offer, rights, limits and trust clarity | Tier/rights comparison, limits/price/quote labels, trial/provisional copy, upgrade/decline prompts, seat/payer scope | A3-P1–P8, A3-T1–T6 | **Blocked** — M7 payer/seat/grant scope and Product/billing offer decisions open; no authorized tier/offer UI surface or human usage/metered cost inputs |
| R3 / R7 / R8 risk stops, warnings, vetoes, provenance, tier-neutral outcomes | Risk state badge/panel, rule/limit/scope/time attribution, veto/stop/read-only presentation, estimated/synthetic labels | A3-P1–P8, A3-R1–R5 | **Blocked** — human limits, exposures, runtime cases and risk-report producer pending; no authorized risk-control UI surface |
| `/dashboard` sample-only increment (PR #76) | Sample/user-reported/unknown badges, provenance facts, personal review marker, boundary note | A3-P1–P8 (provenance/truthfulness lens only) | **Not applicable to cost/risk/tier/offer arithmetic** — static illustrative snapshot with no live valuation, price, fee, tier, offer or risk execution; Agent 3 review not claimed |
| Agent 1/Agent 2 L1 drafts | Token roles, status/evidence/decision contracts, error/status states, QA evidence template | A3-P1–P8, A3-R5 coordination | **Documentation coverage observed** — no runtime review; see section 3 |

## 2. UI review checklist

Mark each item `pass`, `fail`, `blocked` or `unknown` only when a pinned authorized surface and required fixtures exist. No item below is passed at this L1 stage; all remain `blocked`/`pending` for surface execution.

### 2.1 Common provenance and truthfulness (all applicable surfaces)

- [ ] **A3-P1 · Units/currency/base.** Amounts show explicit currency codes and units/bases (per share, per troy ounce, per contract, points, percent); quote currency is distinguishable from display/account currency. — Status: blocked (no authorized cost/offer/risk fixture).
- [ ] **A3-P2 · Rate provenance.** Rates/conversions show source, rate type (scheduled vs effective, fixed vs floating, spot vs close vs reference), observation/effective date-time/timezone and value. — Status: blocked (no rate fixture/source contract).
- [ ] **A3-P3 · Model vs measured fact.** Models/formulas/fee basis/assumptions are distinguishable from measured facts; arithmetic basis is traceable to displayed numbers (for example fee basis price × quantity, not single-share price for a multi-share order). — Status: blocked (no formula/calculation fixture).
- [ ] **A3-P4 · Estimated vs actual.** Estimated/actual status is explicit per component and total, with reconciliation/variance where both exist; partial/unavailable/fallback states are first-class. — Status: blocked (no state fixture).
- [ ] **A3-P5 · Unknown/legacy values.** Unknown/legacy/missing values are not coerced to zero or silent defaults; visible distinction from zero; no false precision beyond source precision. — Status: blocked (no legacy fixture); L1 drafts require explicit unknown/partial labeling in `EvidencePanel`/`StatePanel`.
- [ ] **A3-P6 · Saved/export agreement.** Saved components, totals and exports/consumers agree with displayed values/provenance; rounding/min/max/cap/waiver rules and tolerances are stated where they affect totals. — Status: blocked (no export/consumer pin; Agent 2 persistence verification needed).
- [ ] **A3-P7 · Human control.** Consequential actions remain human-controlled (`Generate → Review → Modify → Accept → Commit` where AI-assisted); a recorded approval never places an order; a practical non-AI/manual path remains where applicable. — Status: blocked for live surfaces; L1 `ConfirmDecision` contract records explicit choice, reason, recorded state and no order placement.
- [ ] **A3-P8 · Sanitized provenance.** Evidence remains sanitized and traceable: no secrets/tokens/private reflections/customer data/prompts/identities; source/time/status recorded without inventing provenance. — Status: pending review of authorized evidence; L1 drafts and QA template require sanitized evidence.

### 2.2 #44 cost breakdown and finance consumers

- [ ] **A3-C1 · Cost components.** Each cost component (commission, exchange/regulatory fee, tax, spread/slippage where displayed, minimum/cap/waiver) has a clear label, amount, currency and source/effective time; components reconcile to total. — Status: blocked (#44 contract/surface absent).
- [ ] **A3-C2 · Quantity/order basis.** Costs use the correct quantity/order basis (for example 100-share notional where fee basis requires it, not one-share price); buy/sell and order-type basis explicit. — Status: blocked.
- [ ] **A3-C3 · FX conversion.** FX shows rate, source/date/time, direction and any fee/spread; converted and original currency values are distinguishable; consistent rounding. — Status: blocked.
- [ ] **A3-C4 · Estimated/actual history.** Estimated-vs-actual presentation shows captured assumptions and later actual/reconciliation without silently rewriting history; unknown legacy values stay labeled unknown. — Status: blocked.
- [ ] **A3-C5 · Export/consumer parity.** Export/consumer outputs preserve components, totals, currency, status and provenance; legacy reads and invalid/partial writes covered with Agent 2. — Status: blocked (no consumer pin).
- [ ] **A3-C6 · Accessible cost presentation.** Status/provenance is not color-only; numbers/units readable under wrapping/zoom; errors/unavailable states identifiable and recoverable; no hidden/de-emphasized cost disclosure. — Status: blocked; L1 token/state contracts provide the review basis.

### 2.3 #33 / #54 · W5/W7 tier, offer and trust clarity

- [ ] **A3-T1 · Same-rights comparison.** Tier/offer presentation compares same rights, limits, prices and veto/eligibility rules across profiles/tiers without cherry-picking or hidden conditions; differences explained plainly. — Status: blocked (M7/Product/billing decisions and surface absent).
- [ ] **A3-T2 · Proposed/provisional terms.** Trial/pilot/proposed terms, quote period, seat/payer/workspace scope and renewal/cancellation conditions are explicitly marked proposed/provisional or approved; no launch/publication claim without decision. — Status: blocked (no approved terms; no launch claim).
- [ ] **A3-T3 · Non-manipulative conversion.** Upgrade/conversion prompts avoid fake urgency/scarcity, confirmshaming, prechecked paid add-ons, hidden fees or obstruction of decline; free/decline path clear. — Status: blocked (no offer surface).
- [ ] **A3-T4 · Synthetic economics labeling.** Human usage, metered costs, same-team overlap and incremental economics are labeled synthetic where synthetic and not claimed as human/realized; anonymized economics only in #54. — Status: blocked (human usage/metered costs not supplied).
- [ ] **A3-T5 · Sample/private/team and paid-access clarity.** Nav/entry/reviewer inclusion does not blur sample/private/team history; offer/tier language does not imply paid access or portfolio decisions not approved by Product/billing. — Status: blocked for offer language; L1 route contract keeps sample/private/team labels distinct.
- [ ] **A3-T6 · Human-controlled offer explanation.** Generated offer/plan explanation remains human-controlled and provenance-labeled; same numbers/vetoes apply across profiles/tiers; no favorable-output bypass. — Status: blocked (no generated offer/parity surface).

### 2.4 R3 / R7 / R8 risk stops, warnings and vetoes

- [ ] **A3-R1 · Explicit attributable risk state.** Risk stops/warnings/vetoes are explicit, attributable to rule/limit/scope and time, and presented with a non-color cue; unknown/unavailable risk status is not shown as clear/pass. — Status: blocked (no risk surface/limits).
- [ ] **A3-R2 · Non-bypass and role authority.** A veto/stop cannot be bypassed by a more favorable output/profile/tier; read-only/ineligible roles cannot see actionable confirmation controls implying authority; recorded approvals never place orders. — Status: blocked; L1 `ConfirmDecision`/role-state contracts record the required UI semantics.
- [ ] **A3-R3 · Risk provenance.** Risk output includes inputs/assumptions/limits and estimated-vs-actual status; synthetic tails/views labeled synthetic; human limits/exposures not invented. — Status: blocked.
- [ ] **A3-R4 · Tier-neutral outcomes.** Same risk condition produces consistent warning/stop/veto meaning across profiles/tiers; paid tier does not silently relax controls without explicit approved policy decision. — Status: blocked.
- [ ] **A3-R5 · Coordination without duplicate QA.** Agent 3 review is coordinated with Agent 2 persistence/records/access verification; exceptions/findings in #61 and blockers in #53/#51. — Status: pending; L1 drafts/QA template provide cross-links, but no surface review is executed.

## 3. L1 coverage observations (documentation only)

| L1 area | Observation | Residual gap/decision |
| --- | --- | --- |
| Semantic token roles | Agent 1 draft maps existing `--paper/--ink/--muted/--line/--green/--display` and dashboard local tokens into semantic roles without renaming; computed text/badge contrast passes 4.5:1 on documented pairs. | Border pairs 1.37–1.90 are below 3:1; Design/frontend must decide whether decorative vs required component boundaries need change; no color change approved. |
| Status/provenance semantics | `StatusBadge` contract requires text + icon/non-color cue; `EvidencePanel` requires source/time/units/unknown/partial and sample vs saved vs team distinction; `ConfirmDecision` requires explicit outcome, reason, recorded state and no order placement. | Live cost/risk/offer surfaces do not exist at pin; contracts must be applied only after #44/#33/#54/R3/R7/R8 inputs and L2 authorization. |
| State/error contract | `StatePanel` covers loading/empty/error/denied/offline/expired/revoked; route/error draft maps 401/403/404/409/422/503 and unknown/partial to distinct UI behavior; server-read boundaries remain authoritative. | Current team queue collapses non-OK to not-found; 422 field mapping, 409 canonical reload and 503 retry are candidate L2 work, not verified. |
| QA/evidence | Agent 2 template records category, severity, expected/actual, commands, sanitized evidence, acceptance test, owner and status; skips never pass; independence/M2/M3 explicit. | No runtime execution; eligible independent tester mapping remains blocked; Agent 3 findings still need pinned authorized surfaces. |
| Dashboard sample increment | Sample/user-reported/unknown labels, provenance facts, personal marker and boundary note are consistent with A3-P1/P4/P5/P7/P8 documentation lens. | Static illustrative sample has no cost/risk/tier/offer arithmetic; Agent 3 review is **not applicable/claimed**. |
| Tier/offer and risk surfaces | No authorized UI surface or approved pricing/offer/risk limits at pin; L1 contracts can host the states once inputs exist. | M1/M6/M7/G8 and Product/billing decisions remain open; no pricing/offer/limit/readiness claim. |

## 4. Review method and finding template

**Preconditions before a formal Agent 3 review:** pinned revision/base SHA, environment, route/surface, authorized scope, synthetic/sanitized fixtures, formulas/rate sources, role/tier matrix and Agent 2 persistence/record references where applicable. Missing inputs stay `blocked`.

**Disposition vocabulary:** `pass`, `fail`, `blocked`, `unknown` per criterion with expected vs actual, reproduction/evidence, severity, owner and acceptance test. Skipped checks never pass.

**Finding record fields:** finding ID; revision/base SHA and environment; route/component/state; criterion ID (A3-P/C/T/R); severity; expected vs actual; sanitized evidence/reproduction; recommended remediation; acceptance test; owner; status; cross-links to Agent 2 evidence (#60), Agent 3 record (#61), blockers (#53/#51) and anonymized economics (#54 where authorized). Do not record pricing/offer/launch/limit/readiness decisions in findings.

## 5. Agent 3 L1 readiness checklist (documentation scope)

- [x] Convert A3 criteria into a UI review checklist and map applicable surfaces/blockers. — Evidence: this document at its commit; derived from `cost-risk-provenance-review-criteria.md` `a65b888`; docs-only.
- [x] Record L1 coverage observations for Agent 1/Agent 2 drafts without claiming runtime review or approval. — Evidence: section 3 pinned to `ef2b756` / `7d686ae`; no surface review executed.
- [ ] Obtain pinned authorized cost/risk/tier/offer surfaces and sanitized inputs (#44, #33/#54, R3/R7/R8). — Status: blocked.
- [ ] Confirm M1/M6/M7/G8 and Product/billing decisions affecting UI copy/limits/entitlements. — Status: blocked/pending owner decisions.
- [ ] Confirm eligible independent reviewer/tester separation and coordinate with Agent 2 persistence/access evidence. — Status: blocked (M2/M3 pending).
- [ ] Execute surface reviews and record findings/exceptions in #61; record anonymized economics only in #54 where authorized. — Status: pending/blocked.

## 6. Related records

- [Parent #53](https://github.com/vitrixLab/trade/issues/53) · [FE/UI plan comment](https://github.com/vitrixLab/trade/issues/53#issuecomment-7755604683) · [Execution sub-issue #74](https://github.com/vitrixLab/trade/issues/74) · [Execution register](./fe-ui-plan-execution.md)
- [Agent 3 cost/risk/provenance/tier review criteria](./cost-risk-provenance-review-criteria.md) · [Agent 1 design-system foundation](./design-system-foundation.md) · [Agent 1 route/state/error contract](./route-state-error-contract.md)
- [Agent 2 QA audit matrix/evidence template](./qa-audit-matrix-evidence-template.md) · [Agent 2 L1 draft check](./l1-design-system-draft-verification.md) · [Q7 publication/pin verification](./architecture-inventory-verification.md)
- Agent 1 [#58](https://github.com/vitrixLab/trade/issues/58) · Agent 2 [#60](https://github.com/vitrixLab/trade/issues/60) · Agent 3 [#61](https://github.com/vitrixLab/trade/issues/61) · [PR #76](https://github.com/vitrixLab/trade/pull/76)
