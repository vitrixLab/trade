# Stabilisation-demo FE/UI/UX research adoption synthesis

**Status:** Research synthesis (L0 planning)<br>
**Date:** 16 December 2026<br>
**Trade baseline:** `origin/main` at `38e327789fd2428c9e2a5eb686c8dac6b6af011c`<br>
**Source repository:** `vitrixLab/stabilisation-demo` (private, BookFlow)<br>
**Related trade issues:** [#53](https://github.com/vitrixLab/trade/issues/53) · [#51](https://github.com/vitrixLab/trade/issues/51) · [#58 (Agent 1)](https://github.com/vitrixLab/trade/issues/58) · [#60 (Agent 2)](https://github.com/vitrixLab/trade/issues/60) · [#61 (Agent 3)](https://github.com/vitrixLab/trade/issues/61) · related [#54](https://github.com/vitrixLab/trade/issues/54), [#33](https://github.com/vitrixLab/trade/issues/33), [#44](https://github.com/vitrixLab/trade/issues/44)

> **Decision boundary.** This document is a research and planning synthesis only. It is not runtime implementation authorization, design-system approval, a formal #53 gate disposition, a pricing/offer decision, a customer-validation result, or a claim of WCAG/ISO conformance. Merging it does not authorize a frontend redesign or changes to authentication, APIs, database or deployment. Formal results remain in #53, ownership and workload remain in #51, and implementation/verification/review records remain in #58, #60 and #61.

## 1. Purpose

This document answers one question: **what can Trade adopt from the FE/UI/UX, dashboard, component and audit research in `vitrixLab/stabilisation-demo`, and who handles what next?**

It provides:

- a provenance-bound inventory of the source research and its true merge/status;
- an adoption matrix that separates transferable principles from BookFlow-specific material that must not be copied;
- a route-and-component map of the current Trade frontend baseline;
- a phased, bounded planning backlog aligned with existing #51 UI inventory IDs (#53 M/W/U/G/R/Q rows);
- Agent 1, 2 and 3 ownership and next actions; and
- validation, accessibility, responsive and evidence gates for any future authorized work.

It does not replace [#53](https://github.com/vitrixLab/trade/issues/53) (requirements, decisions, dated acceptance), [#51](https://github.com/vitrixLab/trade/issues/51) (delegation and workload register), or the agent progress issues #58/#60/#61. It does not disturb existing trade branches or open PRs.

## 2. Source inventory and provenance

All source references below are frozen snapshots inspected on 16 December 2026. `stabilisation-demo` `main` is behind several research branches, so branch + commit matters more than the default branch name. No source repository files were modified.

| Source ref | Commit | Status / gate | Inspected artifacts | Planning value |
| --- | --- | --- | --- | --- |
| `main` | `e5cfb056503047deca5d4ce1dfe14114bd8d474c` (2026-08-27) | Repository `main` | `docs/implementation/ui-ux/README.md`, `FRONTEND_MASTER_WORKING_PLAN.md`, `FRONTEND_PRE_FLIGHT_CHECKLIST.md`, `FRONTEND_WORK_ISSUE_TEMPLATE.md`, `FRONTEND_DESIGN_DIRECTION.md`, `docs/audits/frontend/PR_84_CLIENT_DASHBOARD_DESIGN_UPGRADE_SCOPE.md`, `components/skeleton/*` | Pre-flight governance (L0–L3), bounded work-issue structure, planning boundary. Note: some standards/tokens/component documents listed in the README live only on branches, not on `main` at this SHA. |
| `design/frontend-modern-ui-ux-baseline` | `e6ee7fed1ed90a72a243593385def00d2abdde79` (2026-08-17) | PR #84 **closed, unmerged** (draft); status register labels it `PLANNING / UNMERGED` | `docs/research/ui-ux/MODERN_UI_UX_LITERATURE_REVIEW.md`, `VISUAL_DESIGN_REFERENCE_ANALYSIS.md`, `ECOMMERCE_UX_PATTERNS.md`; `docs/implementation/ui-ux/UI_UX_VISUAL_DESIGN_STANDARD.md`, `AI_NATIVE_UI_UX_STANDARD.md`, `FRONTEND_DESIGN_DIRECTION.md`, `FRONTEND_DESIGN_TOKENS.md`, `FRONTEND_COMPONENT_PRINCIPLES.md`, `FRONTEND_INTERACTION_PRINCIPLES.md`; frontend audit docs | Human-centred/WCAG baseline, design direction, semantic token architecture, component states, interaction principles, AI-native UI standard, ecommerce trust patterns. |
| `AntiGravity` | `f9b416798523d2570244ddff96e58e78fa42eebd` (2026-08-24) and `audit/frontend-pixel-ui-ux-a11y-cx` @ `ad884030a106784ec926467336832e9ac10bc2c0` (2026-08-17) | PR #83 **merged into `AntiGravity`, not `main`** | `docs/audits/frontend/FRONTEND_PIXEL_AUDIT.md`, `PR_83_FRONTEND_AUDIT_SLA.md`, `PR_83_PHASE_B_EXECUTION_REQUEST.md`, `PHASE_B_AUTHORIZATION.md`, `README.md`, `evidence/phase-b/README.md`; also carries UI standards and pre-flight docs | Pixel/UX/A11y/CX audit matrix, viewport classes, screen inventory, finding classification, definition of done, evidence rules. Phase B baseline capture remains separately gated and not authorized. |
| `docs/master-dashboard-plan-v1` | `11f727cd12788c55958991fd1b160d187b6801c2` (2026-09-30) | No PR; **unmerged planning branch** | `docs/plans/master-dashboard-plan-v1.md`; `docs/plans/components/plan-dashboard-layout.md`, `plan-sidebar-nav.md`, `plan-topbar-header.md`, `plan-mobile-drawer.md`, `plan-chat-widget.md`, `plan-notification-dropdown.md`, `plan-avatar-menu.md`, `plan-skeleton-router.md`, `plan-provision-*.md`; `components/ui/*` (`ConfirmModal`, `DataTable`, `EmptyState`, `ErrorBoundary`, `ErrorState`, `FaultObservationPanel`, `FilterBar`, `KpiCard`, `Modal`, `PageHeader`, `Pagination`, `Toaster`) | Hub/plan format, shell decomposition idea, declarative route→skeleton map idea, shared primitive candidate list. Component status labels (`🟡 In Progress`, `🔴 Not Started`) are planning claims, not current implementation evidence. |
| `docs/research-status-register` | `55e745a1076a83a1b4fc7a4e0888fa3bad58e23b` (2026-09-23) | PR #109 **open** | `docs/implementation/research/APPLIED_STUDY_STATUS_REGISTER.md` | Status vocabulary and rules: research merge does not authorize runtime implementation; modern UI/UX baseline and client dashboard study are `PLANNING / UNMERGED`; explicit boundary against frontend redesign authorization. |
| `docs/antislop-skills-integration-plan` | `347d9a330480653d87b62f2ec7e5d829d93a1a21` (2026-09-23) | PR #127 **open** | `docs/implementation/ui-ux/ANTISLOP_SKILLS_INTEGRATION_PLAN.md` | Proposed conflict/governance analysis for skills suite; only design guardrail heuristics are relevant now. Installation is deferred. |

**Portability note.** The BookFlow plans contain environment-specific `file:///D:/...` links and private-repo paths. This synthesis references source paths and commit SHAs only; no environment-specific links are copied. Any future code or doc adoption must use Trade paths, Trade contracts and Trade evidence.

**Status rule (from the register).** Research evidence must distinguish fact, inference and unknowns. A merged research doc does not authorize runtime work. Findings presented as historical/planning claims must be re-verified at the pinned Trade revision before being treated as current defects.

## 3. Adoption matrix

Decisions: **Adopt** (transferable practice with provenance), **Adapt** (useful pattern requiring Trade-specific design and approval), **Defer** (planning value only; not ready/authorized), **Reject** (BookFlow-specific or unsuitable for Trade).

| # | Topic / artifact | Source | Decision | Trade application and conditions |
| --- | --- | --- | --- | --- |
| 1 | Human-centred design and interaction lens (ISO 9241-210/110, Nielsen heuristics, Norman affordances) | Literature review; `UI_UX_VISUAL_DESIGN_STANDARD.md` | **Adopt** | Use as design-review and QA lens for Trade review workflows: task suitability, self-descriptiveness, controllability, error recovery, visibility of system status. Documents do not establish certification or conformance. |
| 2 | WCAG 2.2 AA accessibility baseline | Visual standard; pixel audit; #53 quality gates | **Adopt** | Mandatory acceptance lens for every Trade UI increment: semantics/landmarks, accessible names/roles/values, keyboard operation, visible focus, focus management, label-in-name, 4.5:1 normal text / 3:1 large text and non-text contrast, non-color cues, 24px minimum pointer target (with defined exceptions), 200%/400% reflow, reduced motion, practical touch targets, accessible forms/tables/status messages. |
| 3 | Modern product minimalism, hierarchy before decoration, calm over noisy, gradients as emphasis not information | Design direction; visual standard | **Adopt as principle, keep Trade identity** | Apply hierarchy, spacing, restrained surfaces and predictable states to Trade. Preserve Trade's existing editorial research identity (`--paper`, `--ink`, `--green`, Instrument Serif + DM Sans) rather than copying BookFlow colors, fonts or reference-board compositions. Avoid decorative gradients/glass/neon and motion that delays tasks. |
| 4 | Semantic design-token architecture | `FRONTEND_DESIGN_TOKENS.md`; visual standard §5 | **Adapt** | Map Trade's current CSS variables (`--paper`, `--ink`, `--muted`, `--line`, `--green`, `--display`) into semantic roles (foundation, brand/accent, semantic state, interaction, typography, spacing, shape, elevation, motion). Rules: components consume semantic tokens; validate contrast against actual rendered surfaces; states need non-color cues; token changes require visual-regression review; support themes later without component rewrites. No big-bang `globals.css` rename or visual redesign without explicit L1/L2 approval. |
| 5 | Component contract and state model | `FRONTEND_COMPONENT_PRINCIPLES.md`; visual standard §10 | **Adopt + adapt** | Define each shared component's purpose, inputs/outputs, hierarchy, states, keyboard, responsive, screen-reader and reduced-motion behavior. Core states: `default → hover → focus-visible → active/pressed → disabled → loading → success → error → empty`; these are alternatives/concurrent conditions, not a strict lifecycle. Add data/access states required by #53: `loading`, `empty`, `error`, `denied`, `offline`, `expired`, `revoked`. AI surfaces additionally use `idle → ready → generating → streaming → review → accepted → edited → regenerated → failed → unavailable`. |
| 6 | Composition and shared UI primitives | Master dashboard plan; component principles | **Adapt, implement incrementally** | Candidate Trade primitives, only when a bounded route needs them: `PageHeader`, `StatePanel` (`EmptyState`/`ErrorState`/denied/offline/expired/revoked), `StatusBadge` with non-color cue, `EvidencePanel`, `ConfirmDecision`, queue pagination/cursor control, live-region/status announcer/toast primitive. BookFlow's full list (`DataTable`, `KpiCard`, `FilterBar`, `Modal`, `Toaster`, etc.) is a menu of patterns, not a build order. Do not copy BookFlow component code, props or `ObservatoryPanel`/`FaultObservationPanel` internals. |
| 7 | Shell decomposition (split monolithic `DashboardLayout` into sidebar/topbar/mobile drawer/etc.) | `plan-dashboard-layout.md`, `plan-sidebar-nav.md`, `plan-topbar-header.md`, `plan-mobile-drawer.md` | **Adapt principle, reject exact structure** | Adopt separation of concerns (navigation model, shell frame, mobile navigation, account controls, route loading) and role-aware navigation. Trade currently uses a top masthead (`site-header.tsx`), not an admin sidebar; any future workspace shell must follow Product route/IA decisions (M6/U4) and Trade roles. Do not add BookFlow chat widget, notification dropdown, avatar menu or admin/employee/client dashboards unless separately authorized. Preserve skip link, current-location semantics and `aria-current`. |
| 8 | Declarative route→skeleton/loading map | `plan-skeleton-router.md` | **Adapt to Next.js App Router** | The BookFlow plan uses Pages Router `router.events`; **do not copy that mechanism**. Build a documented route→component→loading/skeleton map for Trade using App Router `loading.tsx`, Suspense and pending navigation/`useTransition` where appropriate. Skeletons approximate final geometry, avoid layout shift and respect reduced motion; loading is a product state, not indefinite spinner. The `≤50ms` skeleton target is an unverified research goal, not current evidence. |
| 9 | Route-to-component inventory and full screen coverage | Pixel audit §4; master plan hub format | **Adopt** | Maintain a Trade route/component/state inventory (baseline in section 4; expanded in M8 architecture publication). Every user-visible route, shared surface, loading/error boundary and API-backed state is in scope. Cover future approved routes, not BookFlow routes. |
| 10 | Interaction principles (context → purpose → primary action → content → support → recovery) | `FRONTEND_INTERACTION_PRINCIPLES.md` | **Adopt + adapt** | Every workflow should answer: where am I, what can I do, what happened, what next, can I recover, is the system still working. Use contextual success, actionable failure identifying field/problem/recovery, useful empty states, destructive-action confirmation, motion only for feedback/transition and reduced-motion alternatives, no hover-only controls, practical touch targets. |
| 11 | Forms, tables, dialogs, navigation rules | Visual standard §11; interaction principles | **Adopt** | Explicit labels and inline validation; tables preserve column meaning with a deliberate responsive strategy, not accidental overflow; dialogs/drawers preserve focus/context and work on small screens; navigation distinguishes current vs available destinations; mobile navigation is task-oriented. |
| 12 | AI-native UI standard | `AI_NATIVE_UI_UX_STANDARD.md` | **Adopt + adapt** | AI must declare its role; show capability boundaries; keep consequential actions under explicit human control using `Generate → Review → Modify → Accept → Commit`; communicate uncertainty without false precision; treat failure/partial/unavailable states as first-class; preserve a non-AI path where practical; show provenance/traceability; obey the same role/tenant/permission boundaries as conventional UI. For Trade: distinguish AI research/proposals from committed evidence; a recorded approval never places an order. |
| 13 | Centralized frontend pre-flight governance L0–L3 | `FRONTEND_MASTER_WORKING_PLAN.md`, `FRONTEND_PRE_FLIGHT_CHECKLIST.md`, `FRONTEND_WORK_ISSUE_TEMPLATE.md` | **Adapt, fold into Trade issues** | Adopt the gate concepts and bounded work-item fields rather than cloning a parallel docs tree/board: record activation layer, implementation/evidence authorization, dependencies, a11y/responsive/test/evidence criteria on each bounded Trade FE item. L0 docs/research; L1 design-system docs (requires explicit approval, no runtime); L2 runtime implementation (explicit authorization + bounded PR); L3 evidence/regression. Phase B or baseline-capture-style work stays separately gated. Use #53/#51/#58/#60/#61 as the existing control surface. |
| 14 | Pixel/UX/A11y/CX audit framework | `FRONTEND_PIXEL_AUDIT.md`; `PR_83_FRONTEND_AUDIT_SLA.md` | **Adopt/adapt as QA framework** | Use the audit matrix (UI, UX, A11y, CX, responsive, performance-visible), screen inventory, 10 pixel inspection rules, viewport classes, interaction-state coverage, finding record fields and Definition of Done for Trade QA (#60). Historical BookFlow findings are re-verification targets, not Trade defects. BookFlow SLA/valuation classes and rate formulas are **not** adopted as Trade policy without a separate decision. |
| 15 | Pinned-revision evidence and independent verification | Pixel audit; trade #51/#53/#60 conventions | **Adopt** | Record revision/base SHA, environment, route/viewport, command/test, screenshots, failures and skips, reviewer disposition. Keep authoring/builder evidence separate from independent QA evidence; separate builder and eligible tester IDs; no self-certification; skipped tests never pass; no finding/closure without evidence; sanitize evidence and use synthetic identities. |
| 16 | Antislop / design-engineering skills suite | `ANTISLOP_SKILLS_INTEGRATION_PLAN.md` | **Defer installation; adopt guardrail heuristics only** | PR #127 is open/proposed and governance conflicts are unresolved. Do not install skills or treat the plan as authorization. Use only general review heuristics consistent with the standards above: avoid decorative slop, one-off components, gratuitous motion, unclear copy and incomplete states. |
| 17 | Ecommerce UX trust/discovery/comparison patterns | `ECOMMERCE_UX_PATTERNS.md` | **Adapt selectively** | Useful for public research/offer/tier clarity (#33/#54, W5/W7): transparent comparison, plain-language pricing/limits/rights, provenance and trust signals, conversion without manipulation/dark patterns. Reject BookFlow commerce/checkout/pricing page flows. |
| 18 | Dashboard plan hub/documentation pattern | `master-dashboard-plan-v1.md` | **Adopt format only** | Use a single hub linking component/route plans, owner, acceptance and evidence. Reject BookFlow provision routes, component statuses and plan contents. Map to #53/#51 and M8 architecture publication instead of creating duplicate planning docs. |

### Not adopted from BookFlow

- BookFlow-specific pages, routes and domain logic: financial workspace/ledger/journals/reports/tax/periods/recurring billing/source docs/control center; procurement suppliers/purchase orders; appointments/booking; settings buckets; chat widget; notification dropdown; avatar menu; admin/employee/client dashboards; AI assistant; knowledge base/logging/traces/Observatory; marketing/pricing/register pages.
- Pages Router patterns (`router.events`, monolithic 1000-line `DashboardLayout`), inline `<style jsx>` migration plans and BookFlow component implementations/status claims.
- BookFlow colors, typography, brand tokens, gradients, reference-board layouts and visual identity. Trade keeps its own design language unless a separately approved design-system work item changes it.
- Environment-specific `file:///D:/...` links, Windows paths and private-repo file links as references in Trade docs.
- BookFlow SLA valuation formulas, rate bases and delivery classes as Trade policy.
- PR #84 design baseline, PR #109 status register and PR #127 Antislop plan as implementation authorization. PR #83 is merged only into `AntiGravity`, not `main`; Phase B baseline capture is not authorized by this synthesis.

## 4. Current Trade frontend baseline

Observed from `origin/main` at `38e3277` (App Router under `frontend/app/`, Tailwind + CSS variables, server-side access helpers, Playwright e2e). This is a static source baseline, not a runtime audit; verify at the pinned revision before changing anything. Other open PRs (#59 `feat/week2-worker-runs`, #62 `agent1/51-p0-workflow`, #50, #52, #72, etc.) are not merged into this baseline and are not claimed as accepted.

| Route / surface | Baseline files | Observed behavior | Research-lens opportunities / candidate gaps (to verify) | Relevant IDs |
| --- | --- | --- | --- | --- |
| `/` Overview / research home | `frontend/app/page.tsx`, `frontend/app/review-workspace.tsx`, `frontend/app/site-header.tsx`, `frontend/lib/review-records.ts` | Server-reads access; filters sample `reviewRecords` by role; hero, market prices, research brief, record list; personal “Reviewed” marker stored in browser (`localStorage` + tab map) for dated editions. | Label sample/personal-browser state clearly vs team history (U3); state coverage for section filtering/empty/complete (already has a complete state); hero/record hierarchy and CTA consistency; shared `PageHeader`/status patterns; ensure server errors degrade with clear states (Q3). | U1, U3, U4, Q3 |
| `/research`, `/approvals`, `/dashboard` section details | `frontend/app/[section]/page.tsx`, `frontend/app/review-workspace.tsx`, `frontend/lib/review-records.ts` | Dynamic route resolves only records in `reviewRecords` (`/research` public; `/approvals` user-only; `/dashboard` user-only). Records are illustrative/sample (cost estimate, user-reported portfolio snapshot), with source links to GitHub examples; “Mark as reviewed” is a browser-local marker, not a persisted approval. | `/dashboard` is a sample holding, not an approved permanent portfolio dashboard (Product decision pending); separate static examples/personal state/team history (U3); cost/risk/provenance presentation on `/approvals` and #44 surfaces; freshness/fallback labels on market data (U1); clear illustrative labels. | U1, U3, W1, R7, R8, Q8 |
| `/workspace` public team demo | `frontend/app/workspace/page.tsx`, `frontend/app/workspace/plan-queue.tsx`, `frontend/app/workspace/evidence.tsx`, `frontend/lib/demo-plans.ts` | Public sample queue over `demoPlans`; `status`/`plan` query params select filter/item; state lives in the tab/sessionStorage; inline submit/decision forms, history list, empty state, reset demo, status announcements (`role="status"`), pilot-terms details. | Demo vs private/team separation and labeling (U3/U4); route/cursor/pagination and state coverage patterns (loading/empty/error/denied/offline/expired/revoked where applicable); keyboard/focus/mobile checks (320px/390px); avoid implying sample actions are persisted approvals. | U3, U4, U6, W1, Q1, Q2 |
| `/workspaces/[workspace_id]/reviews` | `frontend/app/workspaces/[workspace_id]/reviews/page.tsx`, `frontend/app/workspaces/[workspace_id]/reviews/decision-form.tsx`, `frontend/lib/api.ts`, `frontend/lib/server-access.ts` | Server fetch with `trade_web_session` cookie; non-user redirected; queue renders pending/decided items and evidence citations; decision form posts with `Idempotency-Key` and shows error/recorded states. | Structured HTTP error semantics rather than collapsing non-OK to not-found (401 login resume, 403 denied explanation, 404 neutral, 409 reload canonical state, 422 field errors, 503 safe retry — Q3); loading/empty/denied/offline/expired/revoked states; queue completeness/cursor and decision-integrity fixes tracked in G1–G4/G6/G8 and open drafts #59/#62; focus/status/contrast checks (Q1/Q2); route migration per M6/U6. | G1–G6, G8, U4/U6, Q1–Q3 |
| `/login`, `/account` | `frontend/app/login/page.tsx`, `frontend/app/account/page.tsx`, `frontend/app/account/account-panel.tsx`, `frontend/app/account/google-sign-in.tsx`, `frontend/app/session-refresh.tsx`, `frontend/lib/access.ts` | Client fetch of `/api/v1/auth/session` and auth methods; views for loading/unavailable/guest/member; Google and local test-admin paths; setup form; logout; `withDestination` validates same-site return target; session refresh scheduling. | Explicit state coverage and recovery copy; focus/status announcements; retry with fresh Google challenge; live GIS unverified (U2); deployed identity remains Ops/auth-owned under G7/#25; keep server-side access checks authoritative. | U2, G7, Q3 |
| Market prices and collection | `frontend/app/spot-prices.tsx`, `frontend/app/market-collection.tsx`, `frontend/app/api/market/prices/route.ts`, `frontend/app/api/market/collection/route.ts`, `frontend/lib/spot-prices.ts`, `frontend/lib/market-reference.ts` | Next.js route handlers proxy backend market data; client components render quotes/trades; reduced-motion-gated ticker with pause controls; freshness/time metadata present. | Label partial/fallback/stale feeds and data provenance consistently (U1); explicit loading/error/offline states; accessible ticker/focus behavior review (Q1/Q2); performance-visible layout stability. | U1, Q1, Q2, Q4 |
| Global shell / errors | `frontend/app/layout.tsx`, `frontend/app/site-header.tsx`, `frontend/app/error.tsx`, `frontend/app/globals.css` | Root layout includes skip link and metadata; role-filtered navigation with `aria-current`; global error page with retry; 678-line `globals.css` holds 6 CSS variables plus page-specific classes; no `loading.tsx` or shared component/primitives directory in this baseline. | Shared semantic tokens/roles; shared primitives/state panels/error semantics (Q3); route→loading/skeleton map; mobile navigation at 320/390 (Q2); keep current strengths (skip link, focus-visible, reduced-motion media query, 44px controls). | M8, Q1–Q3, U4 |

### Existing strengths to preserve

- **Server-first access:** `readAccess`/`requirePage` in `frontend/lib/server-access.ts` and same-site destination validation in `frontend/lib/access.ts`; `SiteHeader` hides unavailable destinations via `canOpen`.
- **Accessible foundations already present:** skip link, visible focus style, `aria-current` navigation, semantic landmarks, reduced-motion handling on the market ticker, explicit button labels/status regions, 44px minimum height on some controls.
- **Testing baseline:** Playwright specs in `frontend/e2e/` cover Google/test-admin account flow, deep-link access, public demo, and phone reachability; existing backend/frontend tests and architecture docs ([ARCHITECTURE.md](../../../ARCHITECTURE.md), [request flows](../../database/request-flows.md), [UI review](../../saas/ui-frontend-business-model-review.md)).
- **Explicit boundary culture:** Trade already distinguishes illustrative/sample records from team workspace decisions and states that approval does not place an order. Preserve that wording and provenance.

### Items not on the `main` baseline

Routes/components such as `/workspace/overview`, `/workspace/worker-runs`, private worker UI, and related Desk/worker specs belong to open branches/PRs (#50, #52, #59, #62, etc.). They are out of scope for this baseline map and must not be described as merged or accepted. Any adoption plan that touches them must coordinate with their existing PR/revision pins.

## 5. Mapping to #51 UI inventory and phased backlog

### Existing ID mapping

| #51 / #53 IDs | Agent/research mapping | Synthesis input |
| --- | --- | --- |
| M8 · Q7 · Q3 | **Agent 1** authors architecture/inventory input; Design/frontend review; **Agent 2** independently verifies publication at pinned revision; #53 formal disposition | Publish architecture through `ARCHITECTURE.md` (or a linked `docs/frontend/` document referenced from root) covering route→component inventory, shell/navigation composition, semantic token map, shared primitives/state contracts, route→loading/skeleton map, access/error semantics, ownership and evidence links. |
| U1 · U3 · U4 · U6 | **Agent 1** implements; **Agent 2** independent QA | Freshness/fallback labels, static/sample vs personal vs team history labeling, demo/private/internal separation, route migration and legacy links; Product owns route contract (M6). |
| U2 · G5 | **Agent 1** + API/ops; **Agent 2** verification | Account/login state coverage, retry/session recovery, deep-link/auth isolation. |
| G7 | **Ops + auth owner**; #53 formal disposition | Deployed identity under #25 (currently blocked — no deployed revision). Agents 1–3 do not own or verify this gate; frontend scope is limited to the identity states it exposes. |
| G1–G4 · G6 · G8 | **Agent 1** implements/fixes; **Agent 2** independently retests; decision owner resolves G8; M1/M2/M3 prerequisites | Authoring, queue completeness/cursor, decision integrity/read-only ineligible roles, deep links, CSRF/origin/limits/security. Follow the pinned state of #59/#62 rather than duplicating them. |
| W1 · W2 · W5 · W7 | Design/frontend + **Agent 1**; **Agent 2** verifies; **Agent 3** reviews offer/tier/cost/risk clarity | Traceable public sample, private invitation/handoff, navigation/reviewer inclusion, tier parity and same-team economics. Product/billing own offer, pricing and publication decisions. |
| R1 · R3 · R6 · R7 · R8 | **Agent 1** implements UI; **Agent 2** verifies; **Agent 3** reviews cost/risk/provenance | Private worker UI/history, evidence and risk stops, localization/RTL/fallback, tier-neutral outcomes, finance consumers/export and estimated-vs-actual presentation. |
| Q1 · Q2 · Q4 · Q5 · Q6 · Q9 · Q10 | **Agent 2** independent QA + **Agent 1** fixes; performance owner for Q4; #53 owner reconciles | Contrast/accessible names, reflow/keyboard/focus/touch, reproducible evidence, audience×role coverage, research navigation, closure reconciliation. |
| #44 cost/risk display surfaces · #33/#54 tier/offer surfaces | **Agent 3** reviews and supplies acceptance criteria; Product/billing decisions | Currency codes/rate units/bases, scheduled vs effective rates, FX/model provenance, estimated vs actual, unknown legacy values, saved components vs total vs export; tier-neutral numbers/vetoes and transparent offer explanations. |

### Phased backlog (planning only)

**Phase 0 — L0 research, inventory and decisions (this PR and issue updates)**

- Publish this synthesis and link it from the issue handoffs.
- Agent 1 drafts the M8 architecture/inventory input (including route→component table, shell/primitives/token proposal, state and loading map) as an L0 document; Agent 2 schedules independent document/pin verification (Q7).
- Agent 3 converts the cost/risk/provenance/tier findings into review criteria for #61 and records dependencies.
- Product/Engineering owners resolve or keep explicitly blocked: M1 limits, M2 distinct tester mapping, M6 shared home/route migration, M7 payer/seat/grant scope, G8 optional attribution, L1 design-system approval scope.
- Exit: document merged; issue comments record owners, dependencies and next evidence; **no runtime change**.

**Phase 1 — L1 design-system documentation (requires explicit approval; no runtime implementation)**

- Define Trade's semantic token roles over existing variables without renaming/removing the current palette in a big-bang change; document contrast validation on rendered surfaces.
- Define component contracts and state matrix for the bounded Trade primitives listed in section 3; document form/table/dialog/navigation rules.
- Produce the declarative route→component→loading/skeleton map for all current and approved future routes; define loading, empty, error, denied, offline, expired and revoked behavior per route.
- Define the structured error/status contract aligned with #53 quality gates (401/403/404/409/422/503) and server-read boundaries.
- Define the responsive/a11y verification checklist and evidence template for Agent 2, and the cost/risk/provenance UI checklist from Agent 3.
- Exit: approved L1 docs + bounded review evidence; still no claim of runtime acceptance.

**Phase 2 — L2 runtime implementation (only after explicit authorization, bounded issues and prerequisite clearance)**

- Keep existing P0 fixes in #59/#62 on their current ownership path; do not duplicate or destabilize them. Adopt shared patterns incrementally on approved Trade routes rather than rewriting the app.
- Apply shared primitives/state handling to real surfaces: route labels (sample/private/team), account/login states, `/workspace` and `/workspaces/[workspace_id]/reviews` loading/empty/error/denied/offline/expired/revoked treatment, queue cursor/pagination behavior, role-appropriate read-only decision presentation, accessible names/contrast/reflow/mobile nav fixes, status announcements and focus management.
- Implement route-level loading/skeletons for approved server routes via App Router mechanisms; keep skeletons geometry-faithful and reduced-motion safe.
- Do not expand dashboard scope (e.g., `/dashboard` live portfolio) until M6/Product decisions and data/contract prerequisites exist.
- Required checks per increment: lint, typecheck, build, relevant unit/component tests, Playwright (desktop/mobile), accessibility checks; no unrelated API/DB/auth/deployment changes without separate authorization.

**Phase 3 — L3 evidence, independent verification and review**

- Agent 2 independently verifies each authorized increment at pinned revision/base with the audit matrix, viewport classes, keyboard/manual assistive-technology review, state/route/isolation checks and evidence record; skips are not passes; failures/unknowns stay open.
- Agent 3 reviews authorized cost/risk/tier/offer UI surfaces for provenance, estimated-vs-actual clarity, currency/rate/risk-veto correctness and tier parity; records exceptions in #61 and anonymized economics in #54 where applicable.
- Update #53 with dated results and #51 rows in place. No closure or acceptance is granted by authoring evidence alone or by this research document.

## 6. Agent 1–3 assignments and handoffs

**Sequencing rule:** Agent 1 implements/authors; Agent 2 independently verifies; Agent 3 independently reviews cost/risk and offer/tier surfaces. None of the three grants final #53 readiness; Product/decision owners own M1/M6/M7/G8, and #53/#51 record formal dispositions.

| Agent | Issue | Owns from this synthesis | Immediate next actions | Boundaries / return format |
| --- | --- | --- | --- | --- |
| **Agent 1 — implementation and authoring** | [#58](https://github.com/vitrixLab/trade/issues/58) | Frontend implementation, route/component/state mapping, architecture publication input, bounded fixes | 1) Use this synthesis as L0 input; draft M8/Q7 architecture input for publication through `ARCHITECTURE.md` (or a linked `docs/frontend/` doc) covering route→component inventory (section 4), navigation/shell composition, semantic token map, shared primitives/state contracts, route→loading/skeleton map, access/error semantics and provenance. 2) Re-verify candidate gaps against the pinned revision before editing. 3) Fold approved UI work into bounded items: U1/U3/U4/U6 labeling/routes, U2 account/login states, Q1/Q2/Q3 a11y/mobile/shared UI/error handling, and coordinate G1–G4/G6 fixes with existing #59/#62 ownership; do not duplicate. 4) Supply exact revision SHAs, changed paths, commands/results and unresolved prerequisites per pass. | Authoring evidence only; do not self-certify or claim independent verification. Preserve #62 as read-only and do not write to that branch, do not claim #59/#62 merged/accepted, and do not start L2 runtime changes without the bounded issue/authorization. Keep secrets, private reflections and customer data out of comments. Return one consolidated pass comment with IDs/links and remaining blockers. |
| **Agent 2 — independent verification** | [#60](https://github.com/vitrixLab/trade/issues/60) | Independent QA, audit matrix execution, pinned-revision evidence, accessibility/responsive/state/route/isolation verification | 1) Adapt the pixel audit framework to a Trade verification matrix and evidence template: revision/base, environment, route/component, viewport, category, severity, expected/actual, reproduction/evidence, acceptance test, status. 2) Build/refresh the Trade route inventory at the pinned revision and verify M8/Q7 publication at that revision. 3) Execute keyboard/focus/contrast/label-in-name/reflow/reduced-motion/state/route/isolation/offline/expired/revoked checks (and mobile widths) for authorized increments; separate authoring evidence from independent results. 4) Prepare distinct builder/tester identity evidence (M2/M3) and record pass/fail/blocked/unknown per gate. | Do not certify your own or Agent 1's authored changes; keep #59/#62 revision pins distinct; skipped tests never pass; no closure without evidence or missing prerequisites. Report findings with IDs and link each to evidence and owner. Do not grant #53 acceptance/M4 readiness; formal disposition stays with #53/#51. |
| **Agent 3 — independent cost and risk review** | [#61](https://github.com/vitrixLab/trade/issues/61) | Independent cost/risk/provenance/tier UI review and acceptance criteria input | 1) Convert research principles into review criteria for: #44 cost breakdown display — currency codes, rate units/bases, scheduled vs effective rates, FX/model provenance, estimated vs actual status, unknown legacy values, and consistency of saved components/total/export; #33/#54 W5/W7 — tier/offer clarity, rights/limits/explanations, same numbers/vetoes across profiles/tiers, same-team economics, conversion without manipulation; R3/R7/R8 — risk stops/warnings/vetoes, evidence/provenance visibility, no favorable output bypass, assumptions not presented as measured facts. 2) Inspect authorized UI surfaces against those criteria when revisions are supplied. 3) Identify actual M1/M6/M7/F-02/other dependencies and record them explicitly; report exceptions in #61 and anonymized economics in #54. | Analysis/review only; no new limits, pricing/offer publication, launch authorization, timing run or readiness claim. Do not modify implementation files; distinguish estimates/assumptions from measured costs. Independent from authoring; coordinate with Agent 2's persistence/record checks without duplicating them. |

**Handoff anchors:** keep the existing issue-comment convention and canonical anchors (#53 formal results, #51 UI rows `#ui-53` sections, #58/#60/#61 execution indexes). Prefer targeted dated comments over rewriting large issue bodies; link this document, the source SHAs and the specific rows/IDs above. If a row owner is missing, mark it unconfirmed rather than assigning silently.

## 7. Validation gates and evidence rules

### Activation layers for Trade

| Layer | Allowed scope | Required gate/evidence | Owner |
| --- | --- | --- | --- |
| **L0 — Documentation / research** | Research synthesis, route/component inventory, architecture prose, issue/evidence records | Markdown/link integrity, provenance and decision-boundary statements; no runtime authorization; architecture publication independently checked where Q7/M8 requires it | Agent 1 authors; Design/frontend and #53 owner review; Agent 2 checks publication/pin |
| **L1 — Design-system docs** | Semantic token map, component contracts/state model, interaction/responsive/a11y rules, route→loading/skeleton map | Explicit design-system approval recorded; no React/CSS/runtime changes; docs a11y/responsive/state rules complete | Design/frontend + Agent 1; independent review by Agent 2 where assigned |
| **L2 — Runtime implementation** | Authorized Trade React/CSS/components/shell/state/error fixes in bounded issues/PRs | Explicit implementation authorization; lint, typecheck, production build, relevant unit/component tests, Playwright; applicable accessibility checks; no unrelated API/DB/auth/deployment scope without new authorization | Agent 1 implements; PR checks; Agent 2 independent verification |
| **L3 — Evidence / regression** | Audit matrix execution, viewport/keyboard/manual checks, visual regression, acceptance evidence | Pinned revision/base, environment, commands/results, screenshots, failures/skips, reviewer disposition; independent tester distinct from builder; skips never pass; no closure without evidence | Agent 2 independent QA; Agent 3 cost/risk review; #53/#51 record dispositions |

### State coverage checklist

- **Core interaction states:** default, hover, focus-visible, active/pressed, disabled, loading, success, error, empty (explicitly mark not-applicable states).
- **Data/access states required by #53:** loading, empty, error, denied, offline, expired, revoked — checked per route/surface.
- **AI states where applicable:** idle, ready, generating, streaming, review, accepted, edited, regenerated, failed, unavailable; AI output remains a proposal until explicit human acceptance.
- States are alternatives/concurrent conditions; do not assume a strict linear lifecycle. Loading skeletons must approximate final geometry, preserve layout stability and respect reduced motion.

### Accessibility acceptance (WCAG 2.2 AA)

Semantic HTML and landmarks; accessible names/roles/values; label-in-name; keyboard-only operation; visible unobscured focus and logical focus order; focus trapping/restoration for dialogs/drawers; screen-reader semantics and status announcements without focus stealing; heading hierarchy; explicit form labels, descriptions and validation errors; error identification/recovery; text contrast 4.5:1 normal / 3:1 large and non-text indicators 3:1 against actual surfaces; non-color state cues; reduced-motion behavior; practical touch targets including 24px minimum pointer target with documented exceptions; zoom/reflow at 200%/400% where applicable; text resizing without loss; `lang`/metadata; accessible tables/lists/navigation; meaningful image alt text. Re-verify previously reported issues at the current pin rather than assuming they are current defects (for example #53's reported 11px label contrast, accessible-name interruption, and 320px Desk menu overflow on the reviewed revision).

### Responsive/device coverage

| Class | Representative widths |
| --- | --- |
| Mobile | 320, 360, 375, 390, 414, 430 px |
| Tablet portrait/landscape | 768, 820, 1024 px |
| Laptop | 1280, 1366, 1440 px |
| Desktop | 1536, 1920 px |
| Large display | 2560 px where practical |

Also test orientation changes, safe areas, virtual keyboards, touch/mouse/keyboard input, and reduced-motion preferences where applicable.

### Pixel/UX inspection rules (adapted from the audit framework)

1. No unintended horizontal scroll.
2. No clipped, overlapping or inaccessible content.
3. No layout shift from late assets, fonts or data.
4. Spacing/alignment follow the design system.
5. Interactive controls have complete visual state coverage.
6. Text remains readable under wrapping, zoom and localization pressure.
7. Fixed/sticky UI does not obscure content or controls.
8. Dialogs/drawers remain usable on small viewports.
9. Tables/dense data have a deliberate responsive strategy.
10. Touch controls remain practical without relying on hover.

### Evidence record and definition of done

Each finding/evidence item should include: ID; revision/base SHA and environment; route/component; viewport/device class; category (UI/UX/A11y/CX/Responsive/Performance); severity (Blocker/Critical/High/Medium/Low); expected vs actual behavior; reproduction/evidence link or screenshot; recommended remediation; acceptance test; supporting rule (design system, WCAG criterion, interaction rule); status; and owner for unresolved items. Evidence must be sanitized (no secrets, tokens, private reflections, customer data or prompts). Definition of done: every current user-visible route inventoried; shared components covered; representative viewport classes tested; UI/UX/A11y/CX/responsive/performance-visible findings recorded; applicable standards cited; critical/high findings have owners/follow-ups; fixes regression-tested across affected classes; no finding closed without evidence.

### Performance-visible boundary

#53 proposes field targets at the 75th percentile, separately for mobile and desktop: **LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1**. Keep lab results separate from field samples; no field claim without telemetry/field evidence; exclude identities, tokens, evidence and prompts from telemetry. Skeleton fidelity, font behavior, layout stability, image sizing and main-thread blocking are design-review concerns, not a replacement for a dedicated performance audit.

## 8. Risks, non-goals and open decisions

### Risks and mitigations

- **Treating planning as authority:** BookFlow research is largely unmerged/planning; keep L0–L3 boundaries and require bounded Trade authorization/evidence.
- **Copying BookFlow domain/styling:** would import wrong IA/features; use the adoption matrix and preserve Trade's editorial identity.
- **Source drift/stale claims:** `main` lags branches and README references missing branch docs; pin SHAs and re-verify before reuse. Master-plan component statuses are not evidence.
- **Colliding with open Trade PRs:** #59/#62/#50/#52/#72 and others are active; coordinate pins, don't duplicate fixes, don't claim merged/accepted work.
- **Big-bang token/CSS rewrite:** current `globals.css` is 678 lines with page-specific classes; migrate semantically and incrementally with visual regression.
- **Accessibility/state regressions:** mobile nav/reflow, label-in-name, contrast and missing error/denied/offline/revoked states; use automated plus manual checks and independent QA.
- **API/schema and environment gaps:** #53 U5 schema drift, live Google/deployed identity and field/performance evidence remain unverified; don't infer from local fixtures or browser interception.
- **Demo/private confusion:** sample plans, illustrative records and browser-local markers are not team history or a live portfolio; label clearly and await Product decisions.
- **Self-certification/evidence gaps:** keep builder and independent tester separate; record skips/failures; pin revisions.
- **Cost/risk misrepresentation:** assumptions, estimated vs actual, FX/model provenance, unknown legacy values and tier parity must be explicit; Agent 3 reviews but Product/billing own offer decisions.
- **Privacy/evidence leakage:** no private reflections, customer data, secrets, tokens, prompts or identities in GitHub issues/telemetry.
- **Governance duplication / skills install:** fold into existing Trade issues and defer Antislop installation until separately decided.

### Non-goals

No runtime UI redesign or frontend code change in this research PR; no API/auth/database/deployment changes; no new pricing/entitlement/offer/launch; no replacement of #53 gates, #51 register, or #58/#60/#61 agent records; no acceptance of other open PRs; no copying BookFlow pages/domain/visual identity/Pages Router patterns; no Phase B baseline capture authorization; no Antislop skills installation; no claim of WCAG/ISO conformance from documentation; no L1/L2 authorization implied by merging this document.

### Open decisions

| Decision | Owner | Needed for | Current state |
| --- | --- | --- | --- |
| M1 numeric invite/decision limits, windows, scope/retries | Engineering + Ops + Agent 1 | G6/security rate-limit UI tests | Unanswered per #58/#51 |
| M2/M3 distinct eligible builder/tester mapping and six P0 results | Agent 1 + Agent 2/QA | Independent P0 verification | Pending per #51/#60 |
| M6 shared workspace home and route migration | Product | Route/IA/shell/dashboard work | Proposed only; pending |
| M7 payer, seat and grant scope | Product + billing | Tier/offer/entitlement UI | Clarify per #51 |
| G8 optional attribution field | Decision owner | Decision form wording/schema | Unanswered; neutral label retained |
| L1 design-system approval scope for Trade | Design/frontend owner | Token/component/state docs becoming normative | To be requested after this L0 pass |
| M8 architecture publication shape (root `ARCHITECTURE.md` section vs linked `docs/frontend/` doc) | Agent 1 + Design + #53 owner | Architecture publication/verification Q7 | Draft in Phase 0 |
| #44/#33/#54 cost, risk and offer UI acceptance criteria | Product/billing + Agent 3 with Agent 2 | Cost/risk/tier UI implementation and review | Review criteria to be recorded in #61/#54 |
| Antislop/skills integration | Repository owner | Any future skills adoption | Deferred; PR #127 open |

## 9. References

### Trade references

- [ARCHITECTURE.md](../../../ARCHITECTURE.md)
- [Request routing, identity and API inventory](../../database/request-flows.md)
- [UI, frontend and business model integration review](../../saas/ui-frontend-business-model-review.md)
- Frontend baseline files: `frontend/app/`, `frontend/lib/access.ts`, `frontend/lib/server-access.ts`, `frontend/lib/api.ts`, `frontend/lib/review-records.ts`, `frontend/lib/demo-plans.ts`, `frontend/e2e/`
- Issues: [#53](https://github.com/vitrixLab/trade/issues/53), [#51](https://github.com/vitrixLab/trade/issues/51), [#58](https://github.com/vitrixLab/trade/issues/58), [#60](https://github.com/vitrixLab/trade/issues/60), [#61](https://github.com/vitrixLab/trade/issues/61), [#54](https://github.com/vitrixLab/trade/issues/54), [#33](https://github.com/vitrixLab/trade/issues/33), [#44](https://github.com/vitrixLab/trade/issues/44)

### Source references (`vitrixLab/stabilisation-demo`)

- `main` @ `e5cfb056503047deca5d4ce1dfe14114bd8d474c`: `docs/implementation/ui-ux/FRONTEND_MASTER_WORKING_PLAN.md`, `FRONTEND_PRE_FLIGHT_CHECKLIST.md`, `FRONTEND_WORK_ISSUE_TEMPLATE.md`, `FRONTEND_DESIGN_DIRECTION.md`, `docs/audits/frontend/PR_84_CLIENT_DASHBOARD_DESIGN_UPGRADE_SCOPE.md`
- `design/frontend-modern-ui-ux-baseline` @ `e6ee7fed1ed90a72a243593385def00d2abdde79` (PR #84 closed/unmerged): `docs/research/ui-ux/MODERN_UI_UX_LITERATURE_REVIEW.md`, `VISUAL_DESIGN_REFERENCE_ANALYSIS.md`, `ECOMMERCE_UX_PATTERNS.md`; `docs/implementation/ui-ux/UI_UX_VISUAL_DESIGN_STANDARD.md`, `AI_NATIVE_UI_UX_STANDARD.md`, `FRONTEND_DESIGN_TOKENS.md`, `FRONTEND_COMPONENT_PRINCIPLES.md`, `FRONTEND_INTERACTION_PRINCIPLES.md`
- `AntiGravity` @ `f9b416798523d2570244ddff96e58e78fa42eebd` and `audit/frontend-pixel-ui-ux-a11y-cx` @ `ad884030a106784ec926467336832e9ac10bc2c0` (PR #83 merged into `AntiGravity`, not `main`): `docs/audits/frontend/FRONTEND_PIXEL_AUDIT.md`, `PR_83_FRONTEND_AUDIT_SLA.md`, `PR_83_PHASE_B_EXECUTION_REQUEST.md`, `PHASE_B_AUTHORIZATION.md`, `evidence/phase-b/README.md`
- `docs/master-dashboard-plan-v1` @ `11f727cd12788c55958991fd1b160d187b6801c2` (unmerged): `docs/plans/master-dashboard-plan-v1.md`, `docs/plans/components/*`, `components/ui/*`
- `docs/research-status-register` @ `55e745a1076a83a1b4fc7a4e0888fa3bad58e23b` (PR #109 open): `docs/implementation/research/APPLIED_STUDY_STATUS_REGISTER.md`
- `docs/antislop-skills-integration-plan` @ `347d9a330480653d87b62f2ec7e5d829d93a1a21` (PR #127 open): `docs/implementation/ui-ux/ANTISLOP_SKILLS_INTEGRATION_PLAN.md`

### Standards and literature cited by the source research

- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [ISO 9241-210:2019](https://www.iso.org/standard/77520.html) · [ISO 9241-110:2020](https://www.iso.org/standard/75258.html)
- [Nielsen — 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/)
- [Norman — The Design of Everyday Things](https://mitpress.mit.edu/9780262525671/the-design-of-everyday-things/)
- [Microsoft — Guidelines for Human-AI Interaction](https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/)
- [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/) · [Material 3](https://m3.material.io/)
