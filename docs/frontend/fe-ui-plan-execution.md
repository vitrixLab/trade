# FE/UI plan execution register

**Status:** L0 execution tracking and coordination (planning only)<br>
**Date:** 16 December 2026<br>
**Sub-issue:** [#74](https://github.com/vitrixLab/trade/issues/74) under parent [#53](https://github.com/vitrixLab/trade/issues/53)<br>
**Trade baseline:** `origin/main` at `38e327789fd2428c9e2a5eb686c8dac6b6af011c`<br>
**Plan source:** [#53 FE/UI plan and adoption synthesis comment](https://github.com/vitrixLab/trade/issues/53#issuecomment-7755604683)<br>
**Research synthesis:** [`docs/frontend/research/stabilisation-demo-fe-ui-ux-adoption.md`](https://github.com/vitrixLab/trade/blob/1d46307d5aab8335e2bf7d8fdd94c08f012c2d03/docs/frontend/research/stabilisation-demo-fe-ui-ux-adoption.md) (PR [#73](https://github.com/vitrixLab/trade/pull/73), head `1d46307d5aab8335e2bf7d8fdd94c08f012c2d03`, open/unmerged)<br>
**Agent alignment:** [#51 agent alignment comment](https://github.com/vitrixLab/trade/issues/51#issuecomment-7755529259)

> **Decision boundary.** This register is L0 planning and execution-coordination documentation only. It does not authorize runtime implementation, design-system approval, pricing/offer decisions, customer validation, a deployed-identity claim, or any #53 gate disposition/M4 readiness. L0 documents do not open L1 or L2 gates. Formal requirements and dated results remain in #53; ownership and workload remain in #51; authoring, verification and cost/risk records remain in #58, #60 and #61.

## 1. Purpose

This register turns the plan in [#53](https://github.com/vitrixLab/trade/issues/53#issuecomment-7755604683) into a tracked, bounded execution backlog. It provides:

- a phase-gate model (L0–L3) with owners, prerequisites, deliverables and evidence rules;
- a work-package register mapped to existing #51/#53 inventory IDs and Agents 1–3;
- phase checklists with exit criteria;
- the open decision/dependency table; and
- an explicit status/update protocol so planning documents cannot silently become authorization or acceptance.

It does **not** replace #53 (formal decisions and dated acceptance), #51 (delegation/workload register), the research synthesis in PR #73, or the agent progress issues #58/#60/#61. It does not disturb existing open branches or PRs.

## 2. Status vocabulary and gate model

Use these status values in this register and linked issue updates:

| Status | Meaning |
| --- | --- |
| `planned` | Documented but not authorized or started. |
| `blocked` | A named prerequisite/decision is missing; no work may proceed. |
| `in review` | An authored artifact/PR exists and awaits review; not accepted. |
| `authorized` | Explicit bounded authorization is recorded for the specific phase/item. |
| `in progress` | Authorized work is underway at a named revision. |
| `evidence pending` | Implementation exists but independent verification/review is incomplete. |
| `verified` | Independent evidence passed at a pinned revision; formal disposition still recorded in #53. |
| `deferred` | Explicitly postponed (for example Antislop skills installation). |

| Layer | Allowed scope | Required gate/evidence | Owner |
| --- | --- | --- | --- |
| **L0 — Documentation / research** | Research synthesis, route/component inventory, architecture prose, issue/evidence records | Markdown/link integrity, provenance and decision-boundary statements; no runtime authorization; architecture publication independently checked where Q7/M8 requires it | Agent 1 authors; Design/frontend and #53 owner review; Agent 2 checks publication/pin |
| **L1 — Design-system docs** | Semantic token map, component contracts/state model, interaction/responsive/a11y rules, route→loading/skeleton map | Explicit design-system approval recorded; no React/CSS/runtime changes; docs a11y/responsive/state rules complete | Design/frontend + Agent 1; independent review by Agent 2 where assigned |
| **L2 — Runtime implementation** | Authorized Trade React/CSS/components/shell/state/error fixes in bounded issues/PRs | Explicit implementation authorization; lint, typecheck, production build, relevant unit/component tests, Playwright, applicable accessibility checks; no unrelated API/DB/auth/deployment scope without new authorization | Agent 1 implements; PR checks; Agent 2 independent verification |
| **L3 — Evidence / regression** | Audit matrix execution, viewport/keyboard/manual checks, visual regression, acceptance evidence | Pinned revision/base, environment, commands/results, screenshots, failures/skips, reviewer disposition; independent tester distinct from builder; skips never pass; no closure without evidence | Agent 2 independent QA; Agent 3 cost/risk review; #53/#51 record dispositions |

## 3. Work-package register

All statuses start as `planned` or `blocked`; opening this register does not authorize any L1/L2 item.

| WP | Phase | Inventory mapping | Owner / independent check | Prerequisites | Deliverables and evidence | Status |
| --- | --- | --- | --- | --- | --- | --- |
| **WP-0** | L0 | #74 execution tracking; #53/#51 coordination | Agent 1 authors; Design/frontend and #53 owner review | Plan comment and PR #73 provenance pinned | This execution register committed and linked from #74/#53/#51; docs link check; no runtime change | `in review` (PR #76; commit `b361c04`, updated through `be6e5bf`) |
| **WP-1** | L0 | M8 · Q7 · Q3 | Agent 1 authors; Design/frontend review; Agent 2 verifies publication/pin; #53 formal disposition | M8 publication shape decision; PR #73 research synthesis available | M8/Q7 architecture/inventory input: route→component inventory, shell/navigation composition, semantic token map, shared primitives/state contracts, App Router route→loading/skeleton map, access/error semantics, ownership and evidence links. Publication via root `ARCHITECTURE.md` section or linked `docs/frontend/` doc per M8 decision | `in review` (draft `docs/frontend/architecture-inventory.md` at `b9373d8`; role-separated Q7 check `01e72a9`; M8 publication shape blocked on owner decision; eligible independent tester pending) |
| **WP-2** | L0 | M1 · M2/M3 · M6 · M7 · G8 · L1 approval scope · #44/#33/#54 criteria | Decision owners (Engineering/Ops, Agent 1+QA, Product, Product+billing, Design/frontend, Product/billing+Agent 3) | Owner decisions; no silent defaults | Dated decision records in #53/#51 or named issues; unresolved items stay `blocked` | `blocked` (pending decisions) |
| **WP-3** | L1 | M8 · Q3 · Q7 and design-system documentation | Design/frontend + Agent 1; Agent 2 independent doc review; Agent 3 coverage checklist | L1 design-system approval scope recorded; M8 shape decision | Semantic token role map over existing CSS variables with rendered-surface contrast validation; component contracts/state matrix for bounded Trade primitives; declarative App Router route→loading/skeleton map; structured 401/403/404/409/422/503 error/status contract; responsive/a11y evidence template; cost/risk/provenance checklist | `in review` (drafts at `ef2b756`, `7d686ae`, `be6e5bf`; L1 approval, M8 shape and eligible independent tester remain blocked; no runtime authorization) |
| **WP-4** | L2 | U1 · U3 · U4 · U6 | Agent 1 implements; Agent 2 independent QA; Product owns route contract (M6) | M6 route decision; L1 docs as applicable; explicit L2 authorization and bounded issue | Freshness/fallback labels; sample/personal-browser vs team-history labels; demo/private/internal separation; approved route migration/legacy links; pinned screenshots/tests/evidence | `blocked` |
| **WP-5** | L2 | U2 · G5 | Agent 1 + API/ops; Agent 2 verification | L2 authorization; API/ops coordination; frontend only represents identity states supplied by G7 owner | Account/login state coverage, retry/session recovery, deep-link/auth isolation, accessibility/focus/status checks. **G7 deployed identity remains Ops + auth owner under #25 and is excluded from Agent 1–3 scope** | `blocked` |
| **WP-6** | L2 | G1–G4 · G6 · G8 | Agent 1 implements/fixes on existing #59/#62 pins (no duplication); Agent 2 independent retest; G8 decision owner | M1 limits; M2/M3 tester mapping; G8 decision; existing #59/#62 pins respected; #62 read-only | Authoring, queue completeness/cursor, decision integrity/read-only ineligible roles, deep links, CSRF/origin/limits/security evidence at pinned revisions | `blocked` |
| **WP-7** | L2 | W1 · W2 · W5 · W7 · #33 · #54 | Design/frontend + Agent 1 UI; Agent 2 verification; Agent 3 offer/tier/economics review; Product/billing decisions | M7 payer/seat/grant scope; L1 docs; L2 authorization; Product/billing scope | Traceable public sample, private invitation/handoff, navigation/reviewer inclusion, tier parity/same-team economics, transparent offer clarity without dark patterns; no published offer claim | `blocked` |
| **WP-8** | L2 | R1 · R3 · R6 · R7 · R8 · #44 | Agent 1 UI implementation; Agent 2 verification; Agent 3 cost/risk/provenance review | L1/L2 docs/authorization; #44 contract; Agent 3 criteria | Private worker UI/history, risk stops/warnings/vetoes, localization/RTL/fallback, tier-neutral outcomes, finance consumers/export, currency/rate/FX/model provenance, estimated-vs-actual and unknown-legacy presentation | `blocked` |
| **WP-9** | L2/L3 | Q1 · Q2 · Q3 · Q4 · Q5 · Q6 · Q9 · Q10 | Agent 2 independent QA + Agent 1 fixes; performance owner for Q4; #53 owner reconciles Q10/M4 | Authorized increments and pinned revisions; design/frontend acceptance for Q1/Q2; proper field/lab evidence boundaries for Q4 | Contrast/accessible names, reflow/keyboard/focus/touch at 320/390, shared UI/error handling, reproducible pinned evidence, audience×role coverage, research navigation, closure reconciliation | `blocked` |
| **WP-10** | L3 | All authorized L2 increments; Q5/Q6/Q7/Q10 evidence | Agent 2 independent QA; distinct builder/tester identities (M2/M3) | Authorized pinned revision/base; L0/L1 artifacts and L2 PR ready | Audit matrix execution, viewport classes, state/route/isolation/offline/expired/revoked checks, keyboard/manual AT review, sanitized evidence record with pass/fail/blocked/unknown per gate; skips never pass | `blocked` (dashboard verification queued; M2/M3 eligible independent tester pending) |
| **WP-11** | L3 | #44 · #33/#54 · R3/R7/R8 · W5/W7 | Agent 3 independent review; records exceptions in #61, anonymized economics in #54 | Authorized surfaces at supplied revisions; review criteria recorded | Cost/risk/provenance/tier review criteria and findings; actual M1/M6/M7/F-02 dependencies recorded; no pricing/offer/launch/limits/readiness claim | `in review` criteria (`docs/frontend/cost-risk-provenance-review-criteria.md` at `a65b888`) + UI checklist/coverage (`docs/frontend/cost-risk-provenance-ui-checklist.md` at `be6e5bf`); surface reviews blocked pending pinned authorized surfaces/inputs |
| **WP-12** | L0/L3 | #53 formal disposition and #51 rows | #53 owner + #51 maintainers; Agent 1/2/3 return evidence | Dated pinned evidence from WP-10/WP-11 | Dated results in #53; #51 rows updated in place; documented blockers, rollback and next action | `blocked` |

**Excluded from Agent work packages:** **G7 deployed identity** is owned by Ops + auth owner under [#25](https://github.com/vitrixLab/trade/issues/25) and #53 disposition; it is currently blocked with no deployed revision and is **not owned or verified by Agents 1–3**. Frontend work only represents the identity states that owner supplies.

## 4. Phase checklists and exit criteria

### Phase 0 — L0 research, inventory and decisions

- [x] Publish this execution register and link it from #74, #53, #51 and the execution PR. — Evidence: `docs/frontend/fe-ui-plan-execution.md` at `b361c04` (updated through `70fa4ee`) on PRs #75/#76; linked from #53 comment `7756953933`, #51 comment `7756954767`, #74 and PR #76. L0 docs only; merge/publication status separate.
- [ ] Agent 1 drafts M8/Q7 architecture/inventory input (route→component inventory, shell/navigation composition, semantic token map, shared primitives/state contracts, App Router loading/skeleton map, access/error semantics, ownership/evidence links) as L0; M8 publication shape decision recorded before publication. — Status: draft `docs/frontend/architecture-inventory.md` committed at `b9373d8` on `docs/frontend-UI-flow`; Design/frontend review and M8 shape decision pending; merge not claimed.
- [ ] Agent 2 schedules independent Q7 publication/pin verification. — Status: queued in #60 comment `7756956413`; role-separated publication/pin check recorded at `01e72a9` (pass on docs/source pin checks; M8 shape and eligible independent tester M2/M3 blocked; formal runtime L3 queue pending).
- [x] Agent 3 converts research principles into #61 review criteria for #44, #33/#54, R3/R7/R8 and records dependencies. — Evidence: `docs/frontend/cost-risk-provenance-review-criteria.md` committed at `a65b888` (criteria/dependencies only; linked from #61; no pricing/offer/limit/readiness decision); surface reviews remain blocked pending pinned authorized surfaces/inputs.
- [ ] Product/Engineering owners resolve or keep explicitly blocked: M1, M2/M3, M6, M7, G8, L1 design-system approval scope. — Status: all remain open/blocked as recorded in section 6; no silent defaults recorded.
- [ ] **Exit:** execution register merged; architecture input merged or linked per M8 decision; comments record owners, dependencies and next evidence; **no runtime change**. — Status: not yet met; register/input/criteria are on open PR #76 and M8/owner decisions remain open.

### Phase 1 — L1 design-system documentation (explicit approval required; no runtime)

- [ ] Semantic token roles mapped over existing Trade variables (`--paper`, `--ink`, `--muted`, `--line`, `--green`, `--display`) without big-bang rename/removal; contrast validated on actual rendered surfaces; token changes require visual-regression review. — Status: draft `docs/frontend/design-system-foundation.md` at `ef2b756` maps roles and records computed contrast/border gaps; **not approved/normative**; rendered-surface validation and visual-regression review remain pending L2/approval.
- [ ] Component contracts and state matrix for bounded Trade primitives (`PageHeader`, `StatePanel`, `StatusBadge`, `EvidencePanel`, `ConfirmDecision`, queue pagination/cursor, live-region/status announcer); include purpose, inputs/outputs, hierarchy, keyboard/focus, responsive, screen-reader and reduced-motion behavior. — Status: draft contracts/state matrix in `design-system-foundation.md` at `ef2b756`; Design/frontend approval and bounded adoption order pending.
- [ ] Declarative route→component→loading/skeleton map for current and approved future routes using Next.js App Router `loading.tsx`/Suspense/`useTransition`; do not copy Pages Router `router.events`; cover loading, empty, error, denied, offline, expired, revoked states. Skeletons approximate final geometry, avoid layout shift and respect reduced motion. — Status: draft map in `docs/frontend/route-state-error-contract.md` at `ef2b756`; future routes remain omitted pending M6 Product decision; `/dashboard` no-`loading.tsx`/`307` constraint recorded.
- [ ] Structured error/status contract aligned to 401 login resume, 403 denied explanation, 404 neutral, 409 reload canonical state, 422 field errors, 503 safe retry, and server-read boundaries. — Status: draft contract at `ef2b756`; current gaps recorded as candidate L2 work; no API/auth/DB change authorized or implemented.
- [ ] Responsive/a11y verification checklist and evidence template for Agent 2; cost/risk/provenance UI checklist for Agent 3. — Status: Agent 2 template/check at `7d686ae`; Agent 3 checklist/coverage at `be6e5bf`; runtime execution and surface reviews remain blocked/pending.
- [ ] Record explicit design-system approval and bounded review evidence. — Status: **not recorded**; L1 drafts are `in review` only. Design/frontend owner must approve/amend token roles, border-contrast handling, component contracts and L1 scope in #53/#51.
- [ ] **Exit:** approved L1 docs + bounded review evidence; still no claim of runtime acceptance. — Status: not met; drafts and role-separated docs checks exist, but approval/M8/M2-M3/runtime evidence remain open.

### Phase 2 — L2 runtime implementation (only after explicit authorization, bounded issues and prerequisite clearance)

- [ ] Keep existing P0 fixes in #59/#62 on their current ownership path; do not duplicate or destabilize them. Preserve #62 read-only; do not claim #59/#62 merged/accepted.
- [ ] Apply shared patterns incrementally on approved Trade routes rather than rewriting the app: route labels (sample/private/team), account/login states, `/workspace` and `/workspaces/[workspace_id]/reviews` loading/empty/error/denied/offline/expired/revoked treatment, queue cursor/pagination, role-appropriate read-only decision presentation, accessible names/contrast/reflow/mobile nav fixes, status announcements and focus management.
- [ ] Implement App Router route-level loading/skeletons for approved server routes; keep skeletons geometry-faithful and reduced-motion safe.
- [ ] Do not expand dashboard scope (for example `/dashboard` live portfolio) until M6/Product decisions and data/contract prerequisites exist.
- [ ] Apply only to authorized IDs from WP-4 through WP-9; keep G7 out of Agent scope.
- [ ] Required checks per increment: lint, typecheck, production build, relevant unit/component tests, Playwright (desktop/mobile), applicable accessibility checks; no unrelated API/DB/auth/deployment changes without separate authorization.
- [ ] **Exit:** authorized bounded increments merged with revision pins, changed paths, commands/results and unresolved prerequisites recorded; no acceptance claimed from authoring evidence.

### Phase 3 — L3 evidence, independent verification and review

- [ ] Agent 2 independently verifies each authorized increment at pinned revision/base using the audit matrix, viewport classes, keyboard/manual assistive-technology review, state/route/isolation checks and evidence record; builder and tester identities distinct (M2/M3); skips are not passes; failures/unknowns stay open.
- [ ] Agent 3 reviews authorized cost/risk/tier/offer surfaces for provenance, estimated-vs-actual clarity, currency/rate/risk-veto correctness and tier parity; records exceptions in #61 and anonymized economics in #54 where applicable.
- [ ] Update #53 with dated results and #51 rows in place. No closure or acceptance is granted by authoring evidence alone or by this execution register.
- [ ] **Exit:** eligible independent evidence recorded per gate in #53 with named owners for unresolved findings; rollback/next action recorded.

## 5. Validation, evidence and update rules

- **State coverage:** core states `default → hover → focus-visible → active/pressed → disabled → loading → success → error → empty`; data/access states per route `loading`, `empty`, `error`, `denied`, `offline`, `expired`, `revoked`; AI states where applicable `idle → ready → generating → streaming → review → accepted → edited → regenerated → failed → unavailable`. Mark not-applicable states; states are alternatives/concurrent conditions, not a strict linear lifecycle.
- **Viewport classes:** mobile 320/360/375/390/414/430; tablet 768/820/1024; laptop 1280/1366/1440; desktop 1536/1920; large display 2560 where practical; plus orientation, safe areas, virtual keyboards, touch/mouse/keyboard input and reduced motion.
- **WCAG 2.2 AA lens:** semantics/landmarks, names/roles/values, label-in-name, keyboard-only operation, visible unobscured focus and logical order, dialog/drawer focus restoration, status announcements without focus stealing, heading hierarchy, explicit labels/descriptions/errors, 4.5:1 normal / 3:1 large text and 3:1 non-text contrast, non-color cues, reduced motion, practical touch targets (24px minimum pointer target with defined exceptions), 200%/400% reflow, text resizing, `lang`/metadata, tables/lists/navigation, meaningful alt text. No certification/conformance claim from documentation.
- **Evidence record fields:** ID; revision/base SHA and environment; route/component; viewport/device class; category (UI/UX/A11y/CX/Responsive/Performance); severity; expected vs actual; reproduction/evidence link or screenshot; recommended remediation; acceptance test; supporting rule; status; owner for unresolved items. Sanitize evidence: no secrets, tokens, private reflections, customer data, prompts or identities.
- **Performance-visible boundary:** #53 field targets at the 75th percentile, separately mobile/desktop: LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1. Keep lab and field results separate; no field claim without telemetry/field evidence; exclude identities, tokens, evidence and prompts from telemetry.
- **Update protocol:** link exact revision SHAs and changed paths; record commands/results and failures/skips; keep authoring evidence separate from independent QA; skipped checks never pass; missing prerequisites stay blocked; update #53 with dated results and #51 rows in place; do not rewrite register statuses from planning documents.
- **Rollback:** documentation/PR changes are isolated and reversible by reverting the relevant commit; the initial L0 execution register commit (`b361c04`) made no runtime change. The owner-directed `/dashboard` sample UI commit on `docs/frontend-UI-flow` is tracked in the execution log below; any future runtime change follows its bounded PR rollback plan and does not alter #53/#51 dispositions without new evidence.

## 6. Open decisions and dependencies

| Decision | Owner | Needed for | Current state |
| --- | --- | --- | --- |
| M1 numeric invite/decision limits, windows, scope/retries | Engineering + Ops + Agent 1 | G6/security rate-limit UI tests | Unanswered per #58/#51 |
| M2/M3 distinct eligible builder/tester mapping and six P0 results | Agent 1 + Agent 2/QA | Independent P0 verification | Pending per #51/#60 |
| M6 shared workspace home and route migration | Product | Route/IA/shell/dashboard work | Proposed only; pending |
| M7 payer, seat and grant scope | Product + billing | Tier/offer/entitlement UI | Clarify per #51 |
| G8 optional attribution field | Decision owner | Decision form wording/schema | Unanswered; neutral label retained |
| L1 design-system approval scope for Trade | Design/frontend owner | Token/component/state docs becoming normative | L1 drafts submitted for review (`ef2b756`, `7d686ae`, `be6e5bf`); explicit approval/amendment not recorded; drafts remain `in review`/non-normative |
| M8 architecture publication shape (root `ARCHITECTURE.md` section vs linked `docs/frontend/` doc) | Agent 1 + Design + #53 owner | Architecture publication/verification Q7 | Draft `architecture-inventory.md` at `b9373d8`; role-separated Q7 pass at `01e72a9`; owner shape decision and eligible independent tester pending |
| #44/#33/#54 cost, risk and offer UI acceptance criteria | Product/billing + Agent 3 with Agent 2 | Cost/risk/tier UI implementation and review | Criteria recorded in `cost-risk-provenance-review-criteria.md` at `a65b888`; UI checklist/coverage recorded in `cost-risk-provenance-ui-checklist.md` at `be6e5bf`; surface reviews blocked pending pinned authorized surfaces/inputs |
| Antislop/skills integration | Repository owner | Any future skills adoption | Deferred; PR #127 open |

## 7. Execution log (dated, evidence-bound)

| Date | Increment | Revision / evidence | Boundary and status |
| --- | --- | --- | --- |
| 16 December 2026 | Bounded `/dashboard` illustrative portfolio UI: semantic status/provenance badges, sample/user-reported/unknown-value labeling, verification checklist, source panel, personal browser review marker, responsive layout | Branch `docs/frontend-UI-flow`, commits [`9a0f4b3`](https://github.com/vitrixLab/trade/commit/9a0f4b3e0617170094b0102a81a4268406373de9) and [`83bea9b`](https://github.com/vitrixLab/trade/commit/83bea9b65f13c8ff6ed882032944188390ef55fd); local lint, `tsc --noEmit`, production build, 10 Playwright tests pass; independent Agent 2 verification/review pending | Sample-only bounded L2 increment authorized in conversation on 16 December 2026; no live portfolio, API/auth/database/deployment changes, no team decision/order placement, no #53 acceptance claim; `in review` |
| 16 December 2026 | Agent 1 M8/Q7/Q3 L0 input: route→component inventory, shell/navigation composition, semantic token roles, shared primitive/state contracts, App Router loading/skeleton map, access/error semantics, ownership/evidence links | `docs/frontend/architecture-inventory.md` at [`b9373d8`](https://github.com/vitrixLab/trade/commit/b9373d8d3159a09b816e7b79f4ec00ab70a5ccde); docs-only; source/link consistency checked; doc SHA-256 `e28069a3a4a1e3e9a6bd10844958532eceadde203c7c205fc6ec6c9768735927` | L0 authoring input; M8 publication shape, Design/frontend review, formal independent verification and all runtime authorization pending; no acceptance claim; `in review` |
| 16 December 2026 | Agent 2 Q7 publication/pin check for the architecture inventory | `docs/frontend/architecture-inventory-verification.md` at [`01e72a9`](https://github.com/vitrixLab/trade/commit/01e72a9ecfef925ad598a5b351660df786286259); Q7-1–Q7-8 pass, Q7-9/Q7-10 blocked, Q7-11 pending | Role-separated check in same chat session; **not** eligible independent tester/formal QA (M2/M3 pending); no merge/acceptance; `in review` |
| 16 December 2026 | Agent 3 cost/risk/provenance/tier review criteria and dependency record for #44, #33/#54 and R3/R7/R8 | `docs/frontend/cost-risk-provenance-review-criteria.md` at [`a65b888`](https://github.com/vitrixLab/trade/commit/a65b888ab3ebc3d98f1d1658689b694b67e50716); criteria IDs A3-P/A3-C/A3-T/A3-R, dependency/blocker table and evidence protocol | Criteria authoring only; `/dashboard` sample increment not applicable to cost/risk/offer/tier arithmetic; surface reviews blocked pending pinned authorized surfaces/inputs; no pricing/offer/limit/readiness claim; `in review` |
| 16 December 2026 | Agent 1 Phase 1 L1 drafts: semantic token roles/contrast and primitive state contracts; App Router route/loading/skeleton map and structured error/status contract | `docs/frontend/design-system-foundation.md` (SHA-256 `5384478392373f5e5200eb8c7f9e12bdb9fed40adc440237c6e8ab1eff739cf6`) and `docs/frontend/route-state-error-contract.md` (SHA-256 `be4c324768acfe8cf65455f5f79520fa62391b99dfab863be9eda886b5cb7191`) at [`ef2b756`](https://github.com/vitrixLab/trade/commit/ef2b7561151dfe7ac0326db2ce959b471ad8dcb1); docs-only; local links/source/contrast consistency checked by submitter | L1 drafts for Design/frontend review only; **no L1 approval, runtime change or API/auth/DB/deployment change**; border-contrast gaps and candidate `error.tsx` prop contract/error mapping gaps recorded for review; team reroutes pending M6; `in review` |
| 16 December 2026 | Agent 2 L1 QA audit matrix/evidence template; role-separated documentation check of Agent 1 L1 drafts | `docs/frontend/qa-audit-matrix-evidence-template.md` (SHA-256 `14d4314484610570c0941c4352ec23c352640fd687af30aed1fafce7149f23f2`) and `docs/frontend/l1-design-system-draft-verification.md` (SHA-256 `c2eea096b5716302c88cf39e0f8020e5e67fd8b8ad26e6160688c89798479436`) at [`7d686ae`](https://github.com/vitrixLab/trade/commit/7d686aeed2d2c14a62d667805621637755d0a9fc); L1-1–L1-9 docs/pin checks pass, L1-10–L1-12 blocked, L1-13/L1-14 pending | Role-separated same-chat check only; **not** eligible independent QA (M2/M3), not L1 approval, no runtime/AT/performance verification or acceptance claim; audit execution items pending/blocked; `in review` |
| 16 December 2026 | Agent 3 cost/risk/provenance/tier UI checklist and L1 coverage observations | `docs/frontend/cost-risk-provenance-ui-checklist.md` (SHA-256 `ba8f2cccd5d572f89b4427c1899d0d0b2afe52fa342367fde33f0e6f49de3f47`) at [`be6e5bf`](https://github.com/vitrixLab/trade/commit/be6e5bf050acb7cabf6db267f125f34810cc5aaa); converts A3-P/C/T/R criteria into UI checklist with surface blockers and L1 coverage observations | Checklist/coverage only; `#44/#33/#54/R3/R7/R8` surface reviews remain blocked pending authorized inputs; `/dashboard` sample not applicable to cost/risk/tier arithmetic; no pricing/offer/limit/readiness decision; same-chat limitation recorded; `in review` |

**Phase 1 draft review handoff:** The four normative deliverables above are **drafts at `ef2b756`, `7d686ae` and `be6e5bf`** and remain `in review`. Design/frontend owner must record L1 approval/amendment scope and decide the border-contrast gap; #53 owner/Design must record M8 shape; Agent 1/QA must record M2/M3 eligible tester mapping; Agent 2's separate L3 runtime/UI/AT queue remains pending. No Phase 1 approval/exit checkbox is marked complete by this draft package.

**Bounded `/dashboard` incremental evidence (authoring evidence only; not independent QA):**

- **Revision/base:** `9a0f4b3` + `83bea9b` on `docs/frontend-UI-flow`, based on `main` `38e3277`; PR [#76](https://github.com/vitrixLab/trade/pull/76).
- **State coverage:** default (Not reviewed) and personal reviewed (`aria-pressed="true"`, browser-local storage only) are implemented and tested; unauthenticated access is the existing `307` redirect to `/login` (tested in `account.spec.ts`). Loading, empty, error, offline, expired and revoked states are not applicable to this static illustrative sample route; team decision/history is out of scope. A route-level `loading.tsx` was intentionally omitted because it streamed HTTP `200` for unauthenticated `/dashboard`, breaking the required redirect contract.
- **Viewports/input tested:** 320px and 390px mobile reflow (no horizontal scroll, 44px/46px review target), default desktop layout, keyboard Tab/Enter operation and visible focus outline.
- **A11y/provenance evidence:** non-color icon+text badges, semantic list/label/heading structure, skip link and `aria-current` from the shared shell, polite status announcement, external source link target/rel plus screen-reader new-tab cue; checked contrast ratios ≥ 4.5:1 for badge/text/action pairs (`#294531`/`#e7eadf` 8.66, `#5f410e`/`#f7efe0` 8.17, `#6c2f28`/`#f8ebe7` 8.69, `#ffffff`/`#395741` 8.03, `#294531`/`#e2e8dc` 8.45).
- **Commands/results:** `npm run lint` pass; `npx tsc --noEmit` pass; `BACKEND_ORIGIN=http://127.0.0.1:18000 npm run build` pass; `PATH=/tmp/opencode/bin:$PATH npm run test:integration -- --reporter=line` — 10 passed.
- **Limits:** authoring evidence only; Agent 2 independent verification, broader viewport classes and manual assistive-technology review remain pending under L3.

## 8. Tracked open FE-related PRs (inventory only; none accepted)

GitHub sub-issues support issues only, so pull requests cannot be attached as sub-issues of #53 through the API. The open FE-related PRs below were identified from open PRs touching `frontend/` or `docs/frontend/` on 16 December 2026 and are tracked here and in [#74](https://github.com/vitrixLab/trade/issues/74) without claiming merge, acceptance or changed ownership. Non-FE PRs and PRs where frontend paths are incidental to a stale/stacked branch (for example #70 multi-tenancy docs) are excluded.

| PR | Scope | Open state / base | Plan relationship and boundary |
| --- | --- | --- | --- |
| [#73](https://github.com/vitrixLab/trade/pull/73) | Research synthesis `docs/frontend/research/stabilisation-demo-fe-ui-ux-adoption.md` | Open; base `main`; head `1d46307` | Plan source for this register (L0); no runtime authorization |
| [#72](https://github.com/vitrixLab/trade/pull/72) | Trade Analysis favicon (`frontend/app/icon.svg`) | Open; base `main` | Separate cosmetic FE change; not part of P0; Agent 2 verification pending in #60 |
| [#59](https://github.com/vitrixLab/trade/pull/59) | P0 review workflow and Desk UI revision | Open draft; base `feat/week2-worker-runs` | Existing #53 P0 path; do not duplicate or claim accepted; keep its revision pin |
| [#62](https://github.com/vitrixLab/trade/pull/62) | Private invitations, dated submissions, shared decision history | Open; base `agent1/51-p0-workflow` | Stacked on #59; existing P0 path; preserve current ownership/pins and read-only constraints from #51 |
| [#67](https://github.com/vitrixLab/trade/pull/67) | Guest-safe API tester | Open; base `feat/week2-worker-runs` | Owner-authorized scoped FE work; separate from P0; Agent 2 UI verification pending in #60 |
| [#50](https://github.com/vitrixLab/trade/pull/50) | Async worker-run preview and local pair replay | Open; base `main` | Week 2 synthetic worker preview; not a private model-backed worker; not claimed accepted |
| [#31](https://github.com/vitrixLab/trade/pull/31) | Account onboarding state and hardened backend package | Open; base `fix/research-contracts-and-auth-matrix` | Older account UI/backend package stacked on #24; no merge/acceptance claim |
| [#30](https://github.com/vitrixLab/trade/pull/30) | Google redirect callback page prototype | Open; base `main` | Frontend-only prototype, not production OAuth flow; #25/G7 deployed identity remains separate |

## 9. Related records

- [Parent #53](https://github.com/vitrixLab/trade/issues/53) · [FE/UI plan and adoption synthesis comment](https://github.com/vitrixLab/trade/issues/53#issuecomment-7755604683)
- [Sub-issue #74](https://github.com/vitrixLab/trade/issues/74) · [Execution PR #75](https://github.com/vitrixLab/trade/pull/75) · [UI branch PR #76](https://github.com/vitrixLab/trade/pull/76)
- [M8/Q7 architecture and state inventory](./architecture-inventory.md) · [Agent 2 Q7 publication/pin check](./architecture-inventory-verification.md) · [Agent 3 cost/risk/provenance/tier criteria](./cost-risk-provenance-review-criteria.md)
- **Phase 1 L1 drafts:** [Agent 1 design-system foundation](./design-system-foundation.md) · [Agent 1 route/state/error contract](./route-state-error-contract.md) · [Agent 2 QA audit matrix/evidence template](./qa-audit-matrix-evidence-template.md) · [Agent 2 L1 draft check](./l1-design-system-draft-verification.md) · [Agent 3 cost/risk/provenance UI checklist](./cost-risk-provenance-ui-checklist.md)
- [Agent alignment #51](https://github.com/vitrixLab/trade/issues/51#issuecomment-7755529259)
- [PR #73 research synthesis](https://github.com/vitrixLab/trade/pull/73) at `1d46307d5aab8335e2bf7d8fdd94c08f012c2d03`
- Agent 1 [#58](https://github.com/vitrixLab/trade/issues/58) · Agent 2 [#60](https://github.com/vitrixLab/trade/issues/60) · Agent 3 [#61](https://github.com/vitrixLab/trade/issues/61)
- [ARCHITECTURE.md](../../ARCHITECTURE.md) · [request flows](../database/request-flows.md) · [UI/frontend business model review](../saas/ui-frontend-business-model-review.md)
