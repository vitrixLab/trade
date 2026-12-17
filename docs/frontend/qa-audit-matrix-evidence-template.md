# Agent 2 QA audit matrix and evidence template (L1 draft)

**Status:** **L1 draft verification checklist and evidence template for Agent 2 review — not executed runtime verification, not an approval, not a pass record.** No runtime/UI/AT/performance check has been run under this artifact; no #53 gate/M4 acceptance is claimed.<br>
**Date:** 16 December 2026<br>
**Role:** Agent 2 ([#60](https://github.com/vitrixLab/trade/issues/60))<br>
**Parent / sub-issue:** [#53](https://github.com/vitrixLab/trade/issues/53) · [#74](https://github.com/vitrixLab/trade/issues/74)<br>
**Plan source:** [#53 FE/UI plan and adoption synthesis comment](https://github.com/vitrixLab/trade/issues/53#issuecomment-7755604683) · Phase 1 L1 design-system documentation row<br>
**Companion L1 drafts (Agent 1, `ef2b7561151dfe7ac0326db2ce959b471ad8dcb1`):** [`design-system-foundation.md`](./design-system-foundation.md) · [`route-state-error-contract.md`](./route-state-error-contract.md)<br>
**Source inventory:** [`architecture-inventory.md`](./architecture-inventory.md) at `b9373d8d3159a09b816e7b79f4ec00ab70a5ccde`; role-separated check [`architecture-inventory-verification.md`](./architecture-inventory-verification.md) at `01e72a9ecfef925ad598a5b351660df786286259`<br>
**Execution register:** [`fe-ui-plan-execution.md`](./fe-ui-plan-execution.md)<br>
**Source pin:** `origin/main` at `38e327789fd2428c9e2a5eb686c8dac6b6af011c` plus `/dashboard` sample increment on branch `docs/frontend-UI-flow` (`9a0f4b3`, `83bea9b`, evidence `70fa4ee`; PR [#76](https://github.com/vitrixLab/trade/pull/76))

> **Decision boundary and independence note.** This is L1 documentation for Agent 2's verification method and evidence template only. It does not authorize runtime changes or tests, does not mark any audit check passed, and does not satisfy the eligible independent tester requirement in M2/M3 (same-chat role-separated work does not qualify). It does not replace Agent 2's formal L3 verification queue, does not verify G7 deployed identity (Ops + auth owner under #25), and grants no design-system approval, pricing/offer decision or #53 gate/acceptance. All runtime checks remain pending authorization and pinned revisions; skipped checks never pass.

## 1. Purpose and use

Use this matrix for Agent 2 independent verification of authorized FE/UI increments at a pinned revision/base. Each execution records:

1. the authorized scope and exact revision/base SHA;
2. environment, route/component, viewport/device class and category;
3. expected vs actual behavior, reproduction commands/links and sanitized evidence;
4. outcome (`pass`, `fail`, `blocked`, `unknown`), severity, owner and acceptance test for unresolved items;
5. separate authoring evidence from independent verification; skips are never passes.

Before execution, confirm: L1 approval scope, M6 route decision where routes are affected, M2/M3 eligible builder/tester identities, explicit L2 authorization for the increment, and the pinned revision/base. Missing prerequisites remain `blocked`.

## 2. Audit categories and lenses

| Category | What Agent 2 checks | Supporting lens |
| --- | --- | --- |
| **UI** | Hierarchy, layout, typography, spacing, component states, consistent labels, no clipped/overlapping/stale content, sample/private/team provenance labels | Design-system foundation draft; #53 plan |
| **UX** | Task suitability, visible system status, error prevention/recovery, controllability, destructive/confirm actions, human-control path, no dark patterns | ISO 9241-210/110, Nielsen heuristics, Norman affordances as review lenses only |
| **A11y** | Semantics/landmarks, names/roles/values, label-in-name, keyboard operation, focus visibility/order/restoration, contrast, non-color cues, touch target, reflow/zoom, reduced motion, forms/tables/dialogs/navigation/status messages | WCAG 2.2 AA baseline; no conformance/certification claim |
| **CX** | Copy clarity, sample vs saved vs team-history distinction, error/retry guidance, provenance/freshness labels, trust/consent clarity (read-only lens; Agent 3 owns cost/risk/offer semantics) | #53 requirements and Agent 3 criteria cross-links |
| **Responsive** | Reflow/no horizontal scroll, stack/columns, fixed/sticky overlap, touch vs pointer vs keyboard, orientation, zoom, dense-data strategy | Viewport classes in section 4 |
| **Performance (visible)** | Layout stability during loading/fonts/data, pending-state behavior, perceived responsiveness, reduced-motion behavior; lab vs field separated | #53 field targets; no field claim without telemetry/field evidence |

## 3. Screen/route inventory (current baseline pin; re-verify at execution pin)

Open-PR routes (for example workspace overview/worker-runs/private worker surfaces on #50/#52/#59/#62) and future routes pending Product M6 are excluded from this baseline scan and must be added only when authorized and pinned.

| Surface | Route / entry | Key state/risk areas to verify | Current status in this template |
| --- | --- | --- | --- |
| Research home | `/` | Role filtering, reviewed marker browser-local, market loading/unavailable/partial, review complete/empty, header/nav, focus/skip link | Pending execution |
| Research detail | `/research` | Public access, collection loading/empty/storage unavailable, evidence links and new-tab cues | Pending execution |
| Transaction plans (illustrative) | `/approvals` | User redirect/setup guard, static illustrative label, browser-local review marker, cost/risk provenance (Agent 3 cross-review) | Pending execution |
| Portfolio sample dashboard | `/dashboard` (PR #76 increment) | Sample/user-reported/unknown badges, personal marker, 320/390 reflow, 44px action, keyboard focus/activation, new-tab cue, `307` redirect contract | Pending execution (authoring evidence exists in #74/execution register; not independent QA) |
| Public team demo | `/workspace` | Filter/selection URL state, sessionStorage/fallback, empty/reset, status announcements, demo boundary, keyboard/320/390 | Pending execution |
| Team review queue | `/workspaces/[workspace_id]/reviews` | Auth redirects, pending/decided/empty states, structured 401/403/404/409/422/503, read-only/ineligible roles, decision form/error/focus/status | Pending execution; open #59/#62 pins remain separate |
| Login | `/login` | Checking/busy/guest/error/unavailable/retry, same-site `next`, member redirect; G7 deployed identity excluded | Pending execution (local only) |
| Account | `/account` | Setup form, no-membership empty state, busy/error/retry, logout, `SessionRefresh` reload | Pending execution |
| Market APIs/surfaces | `/api/market/prices`, `/api/market/collection` | Partial/fallback/unavailable/empty/stale labels, loading/offline, ticker reduced-motion and pause | Pending execution |
| Global shell/errors | `layout.tsx`, `error.tsx`, `site-header.tsx` | Skip link, landmarks, role-filtered nav/`aria-current`, global error retry boundary contract, 320px wrapping | Pending execution |

## 4. Viewport, input and state coverage matrix

**Viewport/device classes:**

- **Mobile:** 320, 360, 375, 390, 414, 430 px widths; portrait/landscape; safe areas; virtual keyboards; touch and soft-keyboard interaction.
- **Tablet:** 768, 820, 1024 px widths; touch/pointer/keyboard.
- **Laptop:** 1280, 1366, 1440 px widths.
- **Desktop:** 1536, 1920 px widths.
- **Large display:** 2560 px width where practical.
- **Adaptation checks:** 200% and 400% reflow/zoom, text resizing, reduced-motion preference, no-hover keyboard-only path, localization/long-text wrap where applicable.

**State coverage per route/surface** (mark `N/A` explicitly when not applicable to a static/local route; do not treat missing state as pass):

| State group | States to verify |
| --- | --- |
| Core interaction | `default → hover → focus-visible → active/pressed → disabled → loading → success → error → empty` (alternatives/concurrent) |
| Data/access per route | `loading`, `empty`, `error`, `denied`, `offline`, `expired`, `revoked` |
| AI surfaces (where applicable) | `idle → ready → generating → streaming → review → accepted → edited → regenerated → failed → unavailable`; human-control path; no automatic order placement |
| Session/auth | Unauthenticated redirect/`next`, setup-pending `/account` restriction, member destination resume, expired/revoked refresh, sign-out cross-tab behavior |
| Decision/confirmation | Explicit outcome required, busy/disabled, validation/server error, recorded state, read-only/ineligible role, conflict/canonical reload, lost-response/idempotent retry (per #59/#62 pins; not duplicated here) |

**Keyboard/manual assistive-technology checklist (execute only when authorized):**

- [ ] Tab/Shift+Tab reaches all controls in logical order; no keyboard trap; skip link moves focus to `#main`.
- [ ] Visible focus outline is present, unobscured, and has adequate contrast on light and dark surfaces.
- [ ] Enter/Space activate buttons/links; radio groups and form fields operate by keyboard; dialog/drawer focus enters, stays and restores (when such surfaces exist and are authorized).
- [ ] Accessible names/roles/values match visible labels; icon-only controls have names; state changes use `aria-pressed`/`aria-current`/`aria-expanded` correctly.
- [ ] Status announcements are polite for non-urgent updates and assertive for urgent errors without focus stealing or duplicate announcements.
- [ ] Heading hierarchy and landmarks are meaningful; one `h1` per route; lists/tables/nav have accessible structure.
- [ ] Non-color cues accompany status/badges/errors; contrast checks pass for text (4.5:1 normal / 3:1 large) and required non-text indicators (3:1).
- [ ] Touch targets meet 24px minimum with documented exceptions; primary actions remain practical on mobile.
- [ ] Reduced-motion preference suppresses/halts non-essential animation; ticker pause/controls operate.
- [ ] Manual screen-reader spot check (narrator/screen-reader of record recorded in environment) covers primary workflow and error/empty state; record tool/version.

**Pixel/UX inspection checklist (execute only when authorized):**

- [ ] No unintended horizontal scroll at each tested viewport; no clipped, overlapping, truncated or inaccessible content.
- [ ] Layout is stable for late fonts/data/loading; skeletons approximate final geometry; no indefinite spinner.
- [ ] Spacing/alignment/typography follow approved design-system contracts; state visuals are complete (`hover`/`focus`/`active`/`disabled`/`loading`/`error`).
- [ ] Sticky/fixed UI does not obscure content; dialogs/drawers usable on small viewports when applicable.
- [ ] Dense data/tables have deliberate responsive strategy; numbers/units readable under wrapping/zoom.
- [ ] Copy clearly separates sample/demo, personal-browser state and saved team history; error/retry guidance is actionable; provenance/freshness labels present where required.
- [ ] No dark-pattern coercion or hidden cost/risk disclosure; consequential actions are explicit human choices (cross-link Agent 3 checklist; Agent 3 owns findings in #61).

## 5. Performance-visible verification boundary

- **#53 field targets** at the 75th percentile, separately mobile/desktop: **LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1**. Field evidence requires telemetry/field measurement; lab checks do not substitute.
- **Lab evidence** may record synthetic run conditions, commands/tools/versions and metrics, clearly labelled lab-only.
- **Telemetry exclusion:** no identities, tokens, private reflections, prompts, customer data or secret values in telemetry or evidence.
- Design/QA review is not a replacement for a dedicated performance audit; Q4 has a separate performance owner. No performance pass claim is made by this template.

## 6. Finding record fields and severity

Every finding/observation uses these fields (from the #53 plan validation gates):

| Field | Content |
| --- | --- |
| ID | Stable finding/evidence ID (for example `A2-L3-<date>-NN`) |
| Revision / base SHA | Exact commit SHA under test and base/target comparison |
| Environment | OS/browser versions, viewport/device class, input method, tool/AT version, server/API fixture or stub details |
| Route / component | Exact route and component/state under test |
| Category | UI / UX / A11y / CX / Responsive / Performance (lab vs field) |
| Severity | Critical / High / Medium / Low (define impact clearly; no silent downgrade) |
| Expected vs actual | Requirement/rule and observed behavior with reproduction steps |
| Evidence | Sanitized screenshot/log/command output link or attachment reference (no secrets/tokens/private data/identities) |
| Recommended remediation | Bounded suggestion or owner handoff; do not modify code unless separately authorized |
| Acceptance test | Concrete retest that would verify the fix |
| Supporting rule | Design-system contract/#53/WCAG/Agent 3 criterion reference |
| Status | `pass` / `fail` / `blocked` / `unknown` / not run (skips never pass) |
| Owner | Owner for unresolved item/next action |
| Cross-links | Related #53/#58/#59/#60/#61/#51 rows; Agent 3 finding if cost/risk/provenance |

## 7. Evidence record template (sanitized)

```yaml
evidence_id: A2-L3-YYYYMMDD-01
author_role: Agent-2
builder_role: Agent-1
builder_identity: "<named synthetic operator id>"
tester_identity: "<eligible distinct tester id or BLOCKED (M2/M3)>"
authorization: "<bounded L2 issue/comment/PR reference>"
revision: "<full 40-char SHA>"
base: "<full 40-char SHA>"
branch_pr: "<branch / PR number>"
date_utc: "YYYY-MM-DDTHH:MM:SSZ"
environment: "OS | browser/version | viewport/device class | input | AT/tool version | API fixture/stub"
route_or_surface: "/route or component"
category: "UI | UX | A11y | CX | Responsive | Performance (lab|field)"
severity: "Critical | High | Medium | Low | none"
expected: "<rule and expected behavior>"
actual: "<observed behavior and reproduction steps>"
commands_or_steps:
  - "<command or step>"
result: "pass | fail | blocked | unknown"
skips: 0
evidence_links:
  - "<sanitized screenshot/log path or URL>"
supporting_rule: "<design-system/route/error/#53/WCAG/A3 criterion>"
remediation_owner: "<owner or n/a>"
acceptance_test: "<retest criteria>"
sanitization_check: "No secrets/tokens/private reflections/customer data/prompts/identities"
independence_note: "Formal L3 requires eligible tester distinct from builder; same-chat role-separated work does not satisfy M2/M3."
```

## 8. Agent 2 L1 draft preparation checklist (documentation scope)

Status at 16 December 2026: this draft is authored for Agent 2 review; runtime execution items stay pending/blocked. None of the runtime items below are passed.

- [ ] L1 approval scope and M6 route decision recorded before using this template as approved acceptance criteria. — Status: blocked (Design/frontend + Product decisions pending).
- [x] Verify Agent 1 L1 drafts are docs-only at a pinned revision and check links/contrast/source consistency (role-separated check). — Evidence: [`l1-design-system-draft-verification.md`](./l1-design-system-draft-verification.md) pinned to `ef2b7561151dfe7ac0326db2ce959b471ad8dcb1`; docs checks only, not independent QA/approval.
- [ ] Confirm eligible builder/tester identities and distinct separation (M2/M3) before any formal L3 verification. — Status: blocked (pending #51/#60 mapping).
- [ ] Execute the audit matrix for each authorized increment at pinned revision/base, covering viewport classes, states, keyboard/manual AT and evidence template. — Status: pending L2 authorization/pins; `/dashboard` increment verification queued.
- [ ] Record findings/dispositions with owner, severity, acceptance test and cross-links; no closure without evidence; skips never pass. — Status: pending execution.
- [ ] Separate lab and field performance evidence; make no field claim without telemetry/field evidence. — Status: pending performance owner/Q4 evidence.

## 9. Related records

- [Parent #53](https://github.com/vitrixLab/trade/issues/53) · [FE/UI plan comment](https://github.com/vitrixLab/trade/issues/53#issuecomment-7755604683) · [Execution sub-issue #74](https://github.com/vitrixLab/trade/issues/74) · [Execution register](./fe-ui-plan-execution.md)
- [Agent 1 design-system foundation draft](./design-system-foundation.md) · [Agent 1 route/state/error contract draft](./route-state-error-contract.md)
- [Agent 2 L1 draft verification](./l1-design-system-draft-verification.md) · [Agent 2 Q7 publication/pin verification](./architecture-inventory-verification.md)
- [Agent 3 review criteria](./cost-risk-provenance-review-criteria.md) · Agent 3 cost/risk/provenance UI checklist follows separately in `docs/frontend/cost-risk-provenance-ui-checklist.md`
- Agent 1 [#58](https://github.com/vitrixLab/trade/issues/58) · Agent 2 [#60](https://github.com/vitrixLab/trade/issues/60) · Agent 3 [#61](https://github.com/vitrixLab/trade/issues/61) · [PR #76](https://github.com/vitrixLab/trade/pull/76)
