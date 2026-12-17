# L1 design-system foundation (draft for Design/frontend approval)

**Status:** **L1 draft for Design/frontend owner review — not approved, not normative, no runtime authorization.** Prepared under the #53 Phase 1 L1 design-system documentation scope; stays `in review` until explicit approval is recorded in #53/#51.<br>
**Date:** 16 December 2026<br>
**Author role:** Agent 1 ([#58](https://github.com/vitrixLab/trade/issues/58))<br>
**Parent / sub-issue:** [#53](https://github.com/vitrixLab/trade/issues/53) · [#74](https://github.com/vitrixLab/trade/issues/74)<br>
**Plan source:** [#53 FE/UI plan and adoption synthesis comment](https://github.com/vitrixLab/trade/issues/53#issuecomment-7755604683) · Phase 1 L1 design-system documentation row<br>
**Source inventory:** [`architecture-inventory.md`](./architecture-inventory.md) at `b9373d8d3159a09b816e7b79f4ec00ab70a5ccde` (role-separated check [`architecture-inventory-verification.md`](./architecture-inventory-verification.md) at `01e72a9ecfef925ad598a5b351660df786286259`)<br>
**Execution register:** [`fe-ui-plan-execution.md`](./fe-ui-plan-execution.md)<br>
**Source pin:** `origin/main` at `38e327789fd2428c9e2a5eb686c8dac6b6af011c` plus the owner-directed `/dashboard` sample increment on branch `docs/frontend-UI-flow` (`9a0f4b3`, `83bea9b`, evidence `70fa4ee`; PR [#76](https://github.com/vitrixLab/trade/pull/76))

> **Decision boundary.** This is design-system documentation only. It does not change React/CSS/runtime files, authorize L2 implementation, approve tokens or components as normative, decide pricing/offer/tier terms, verify G7 deployed identity, grant customer validation or record any #53 gate/M4 acceptance. No WCAG/ISO conformance or certification is claimed. L1 approval scope is an open owner decision (see section 8).

## 1. Scope, constraints and approval request

- **Preserve Trade's editorial identity:** `--paper`, `--ink`, `--muted`, `--line`, `--green`, `--display`, Instrument Serif and DM Sans Variable stay the visual foundation. BookFlow colors, typography, gradients, layouts, commerce/checkout flows, domain components and Pages Router patterns are not adopted.
- **No big-bang rename/removal:** the six root variables in `frontend/app/globals.css` and the local `--dashboard-*` variables in `frontend/app/dashboard/dashboard.module.css` remain the source of truth at this pin. Semantic role names below are proposed documentation labels for mapping and review; no CSS custom properties are added or renamed by this draft.
- **Incremental adoption:** future authorized L2 work would consume approved semantic roles and bounded primitives on routes that need them. Token changes would require rendered-surface contrast validation and visual-regression review; any change to existing palette/identity requires explicit Design/frontend approval.
- **Explicit owner approvals needed before this draft becomes normative:**
  1. L1 design-system approval scope for Trade (owner: Design/frontend owner; recorded in #53/#51).
  2. Approval or amendment of the semantic token role map and the border-contrast gap handling in section 3.
  3. Approval or amendment of the bounded primitive contracts in section 5 and their adoption order.
  4. M8 architecture publication shape (root `ARCHITECTURE.md` section vs linked `docs/frontend/` document) remains a separate pending decision.

## 2. Design principles (review lens)

- **Hierarchy before decoration, calm over noisy:** restrained surfaces, predictable states and readable type hierarchy; preserve the editorial research identity rather than copying another product's visual system.
- **Human control and provenance:** consequential actions require explicit human choice and confirmation; AI research/proposals are distinguishable from committed evidence; a recorded approval never places an order; estimated, reported, unknown and illustrative values stay visibly distinct.
- **State completeness:** every interaction/data/access state is designed or explicitly marked not applicable. States are alternatives/concurrent conditions, not a strict linear lifecycle.
- **Accessibility baseline (WCAG 2.2 AA lens, no certification claim):** semantics/landmarks, accessible names/roles/values, keyboard-only operation, visible unobscured focus, logical focus order/restoration, label-in-name, 4.5:1 normal / 3:1 large text contrast, 3:1 non-text contrast where required, non-color cues, 24px minimum pointer target with defined exceptions, 200%/400% reflow, reduced motion, accessible forms/tables/dialogs/navigation/status messages.
- **Human-centred interaction lens (ISO 9241-210/110, Nielsen heuristics/Norman affordances as review lenses only):** task suitability, self-descriptiveness, controllability, error prevention and recovery, visibility of system status.

## 3. Semantic token roles over existing Trade variables

### 3.1 Foundation, brand and surface roles

Proposed semantic labels map to existing values; they are not new CSS variables at this stage.

| Semantic role | Proposed role label | Existing token / value | Current provenance | Intended use |
| --- | --- | --- | --- | --- |
| Page background | `surface.page` | `--paper` `#faf9f5` | `globals.css` `:root` | Body/page foundation |
| Elevated surface (candidate global) | `surface.raised` | `#fffef9` (currently local/dashboard + several `globals.css` cards) | `dashboard.module.css` `--dashboard-surface`; `globals.css` `.source-note`, `.plan-detail`, `.account-card` | Cards, panels, detail containers |
| Soft surface (candidate global) | `surface.soft` | `#f2f4ec` (currently local dashboard) | `dashboard.module.css` `--dashboard-surface-soft` | Review/soft panels |
| Primary text | `text.primary` | `--ink` `#272e28` | `globals.css` `:root` | Body/headings/strong values |
| Secondary text | `text.secondary` | `--muted` `#566057` | `globals.css` `:root` | Supporting copy, metadata, labels |
| Brand / accent / focus | `accent.primary` | `--green` `#395741` | `globals.css` `:root` | Brand mark, links, primary action, global focus outline |
| Structural divider | `border.structural` | `--line` `#d5d8cd` | `globals.css` `:root` | Section/list dividers and card borders |
| Card/panel border (candidate) | `border.subtle` | `#d4d7ca` (dashboard local `--dashboard-border`; `globals.css` `.source-note` uses `#d4d7ca`) | `dashboard.module.css`; `globals.css` | Bounded card/panel edges (contrast gap; see 3.3) |
| Display typography | `font.display` | `--display` `"Instrument Serif", Georgia, serif` | `globals.css` `:root` | Editorial headings/display values |
| Body typography | `font.body` | DM Sans Variable / `system-ui` fallback | `layout.tsx` imports + `body` rule | Body/navigation/controls |
| On-accent text | `text.onAccent` | `#ffffff` | `dashboard.module.css` `--dashboard-on-accent`; `globals.css` `.primary-action` | Primary action label on accent fill |
| Accent pressed/strong | `accent.strong` | `#294531` | `dashboard.module.css` `--dashboard-accent-strong`; `globals.css` `.primary-action:hover` | Hover/strong accent, pressed badge ink |
| Accent soft/pale | `surface.accentSoft` | `#e7eadf` (also `#e7eadf` `.note-mat`/`.complete-note`) | `dashboard.module.css` `--dashboard-accent-soft`; `globals.css` | Sample/status badge background, soft accent surface |
| Accent border (soft) | `border.accentSoft` | `#b9c8b7` | `dashboard.module.css` `--dashboard-accent-border` | Badge/step borders (contrast gap; see 3.3) |
| Reviewed background | `state.reviewed.bg` | `#e2e8dc` | `dashboard.module.css` `--dashboard-reviewed-bg`; `globals.css` `.detail .primary-action[aria-pressed="true"]` | Toggled/reviewed action background |
| Reviewed border | `state.reviewed.border` | `#9fac99` | `dashboard.module.css` `--dashboard-reviewed-border`; `globals.css` `.queue-list li a[aria-current]` uses `#9fac99` | Reviewed/selected borders (contrast gap; see 3.3) |
| Warning reported ink/bg/border | `state.reported.*` | `#5f410e` / `#f7efe0` / `#d5bd8c` | `dashboard.module.css` `--dashboard-warning-*` | User-reported/attention badge (border contrast gap) |
| Alert unknown ink/bg/border | `state.unknown.*` | `#6c2f28` / `#f8ebe7` / `#dfb9b0` | `dashboard.module.css` `--dashboard-alert-*` | Unknown/missing badge (border contrast gap) |
| Focus outline | `focus.ring` | `2px solid var(--green)`, offset 4px; `outline-color: #fff` inside `.evidence-card` | `globals.css`; `.evidence-card :focus-visible` | Global keyboard focus; preserve offset and visible contrast on dark cards |
| Disabled | `state.disabled` | Opacity `.65` on `.spot-refresh:disabled`; `.55` on `.plan-form button:disabled`; native disabled attributes | `globals.css` | Disabled controls; do not rely on opacity alone for state meaning; verify contrast for approved usage |
| Motion | `motion.ticker` | `@keyframes market-scroll` wrapped in `prefers-reduced-motion: no-preference`; hover/focus pauses; local dashboard transition none under reduce | `globals.css`; `dashboard.module.css` | Reduced-motion-safe behavior; no unapproved animation additions |

### 3.2 Typography, spacing, shape and elevation conventions observed at pin

- **Type scale (existing patterns):** display headings use `--display` with large responsive `clamp()` sizes and tight leading; body/meta use DM Sans Variable at 12–16px for supporting text (some 10–11px uppercase labels in existing CSS are candidate accessibility/readability review items, not approved new minimums).
- **Spacing/layout:** `.frame` is `min(1120px, 89%)`; page sections use generous editorial spacing and CSS Grid breakpoints at 760px/500px plus dashboard 860px/500px. Spacing tokens are deliberately not invented ahead of an approved scale; L2 work should reuse route-approved spacing until Design defines a named scale.
- **Shape:** small radii observed (`4px`–`7px`, pill `999px` for badges); controls use consistent `min-height: 44px`/`46px` on primary/review actions at the dashboard pin.
- **Elevation:** minimal; `.source-note` has a small shadow; dashboard cards are flat bordered surfaces. No new elevation system is proposed in L1.
- **Hard-coded colors/opacities remain candidate gaps:** `globals.css` contains page-specific classes and hard-coded values (for example `#294531`, `#e7eadf`, `#e7ecdf`, `#9fac99`, `#a8b4a6`, `#b2c1ab`, `#71816f`, `#99671e`, `#974a43`, `#f0f2e9`, `#faf9ed`, `#294338`, `#233d32`, `#637e6b`, `#d9e5d4`, `#c6d7c7`, `#e1e9da`, `#fbfbed`, disabled opacities). They are not silently renamed or redesigned; any consolidation is future bounded L2 work after approval and visual-regression review.

### 3.3 Contrast validation on calculated rendered surface pairs (authoring calculation; not certification)

Ratios computed from the hex values at the pin using WCAG relative-luminance formula. They are authoring evidence for L1 review, not a rendered screenshot audit or conformance claim; Agent 2 verifies the calculation/claims independently where assigned.

| Foreground / background pair | Ratio | Assessment for review |
| --- | ---: | --- |
| `--ink` `#272e28` / `--paper` `#faf9f5` | 13.22:1 | Passes normal-text 4.5:1 |
| `--muted` `#566057` / `--paper` `#faf9f5` | 6.22:1 | Passes normal-text 4.5:1 |
| `--green` `#395741` / `--paper` `#faf9f5` | 7.63:1 | Passes normal-text 4.5:1 |
| `--ink` / elevated surface `#fffef9` | 13.79:1 | Passes normal-text 4.5:1 |
| `--muted` / elevated surface `#fffef9` | 6.49:1 | Passes normal-text 4.5:1 |
| `--green` / elevated surface `#fffef9` | 7.96:1 | Passes normal-text 4.5:1 |
| `--muted` / soft surface `#f2f4ec` | 5.90:1 | Passes normal-text 4.5:1 |
| `--green` / soft surface `#f2f4ec` | 7.24:1 | Passes normal-text 4.5:1 |
| `--green` / pale accent `#e7eadf` | 6.59:1 | Passes normal-text 4.5:1 |
| Sample badge: `--dashboard-accent-strong` / `--dashboard-accent-soft` | 8.66:1 | Passes normal-text 4.5:1 |
| Reported badge: `--dashboard-warning-ink` / `--dashboard-warning-bg` | 8.17:1 | Passes normal-text 4.5:1 |
| Unknown badge: `--dashboard-alert-ink` / `--dashboard-alert-bg` | 8.69:1 | Passes normal-text 4.5:1 |
| On-accent `#ffffff` / `--green` | 8.03:1 | Passes normal-text 4.5:1 |
| On-accent `#ffffff` / accent strong `#294531` | 10.55:1 | Passes normal-text 4.5:1 |
| Reviewed pressed ink `#294531` / reviewed bg `#e2e8dc` | 8.45:1 | Passes normal-text 4.5:1 |
| `--line` `#d5d8cd` / `--paper` (non-text structural border) | 1.37:1 | Below 3:1 non-text threshold; candidate gap if boundary is required to identify a component/state |
| Dashboard border `#d4d7ca` / elevated surface `#fffef9` | 1.45:1 | Below 3:1; candidate gap for required component boundaries |
| Accent border `#b9c8b7` / accent soft `#e7eadf` | 1.44:1 | Below 3:1; badge/state meaning also carried by icon + text |
| Reported border `#d5bd8c` / warning bg `#f7efe0` | 1.60:1 | Below 3:1; badge has icon + text non-color cue |
| Unknown border `#dfb9b0` / alert bg `#f8ebe7` | 1.54:1 | Below 3:1; badge has icon + text non-color cue |
| Reviewed border `#9fac99` / reviewed bg `#e2e8dc` | 1.90:1 | Below 3:1; pressed state also uses `aria-pressed`, label and icon |

**Border-contrast decision required from Design/frontend:** whether decorative separators may remain low contrast while required UI component boundaries/state indicators are strengthened or rely on approved non-color cues. This draft records the gap; it does not change colors or claim a fix. Any approved adjustment requires rendered-surface contrast retest and visual-regression review in L2.

## 4. Interaction, state and responsive/a11y rules

- **Core interaction states:** `default → hover → focus-visible → active/pressed → disabled → loading → success → error → empty` (alternatives/concurrent, not a strict sequence). Every component contract in section 5 states behavior for applicable states and marks not-applicable states explicitly.
- **Data/access states per route:** `loading`, `empty`, `error`, `denied`, `offline`, `expired`, `revoked`; route-specific applicability and current coverage are in [`route-state-error-contract.md`](./route-state-error-contract.md).
- **AI states where applicable:** `idle → ready → generating → streaming → review → accepted → edited → regenerated → failed → unavailable`. Current baseline surfaces are sample/static research records without a live model-backed generation UI at this pin; mark future AI surfaces not actionable until separately authorized.
- **Focus:** preserve global `:focus-visible` 2px outline and 4px offset; internal dark `.evidence-card` uses white outline. Focus must remain visible, unobscured and logically ordered; dialogs/drawers (if later approved) return focus to trigger; route transitions should not steal focus unexpectedly.
- **Forms:** explicit visible labels (`label for`), required indicators and field-level errors with associations, busy/disabled states that preserve entered data, safe retry copy, no preselecting consequential outcomes (candidate F-05 is on open #59/#62 path, not changed here), stable idempotency key for persisted decisions, recorded approval never places an order.
- **Tables/lists/navigation:** semantic lists/tables/nav landmarks, current-location `aria-current`, skip link `#main`, unique `h1` per route and logical heading hierarchy; navigation labels come from `lib/access.ts` `siteLinks` and keep role/setup filtering.
- **Status announcements:** `role="status"` (polite) for non-urgent result/notice updates; `role="alert"` (assertive) for errors that need immediate attention; avoid focus stealing and duplicate announcements; clear/re-trigger deliberately.
- **Non-color cues:** state/status badges and review markers pair text with icons/shape/`aria-pressed`; do not rely on color alone.
- **Responsive/viewport classes:** mobile 320/360/375/390/414/430; tablet 768/820/1024; laptop 1280/1366/1440; desktop 1536/1920; large display 2560 where practical; plus orientation, safe areas, virtual keyboards, touch/mouse/keyboard input and reduced motion. Existing CSS wraps masthead/nav at 760px/500px/761–980px without a separate drawer; dashboard stacks at 860px and uses full-width review action at ≤500px.
- **Pixel/UX inspection rules:** no unintended horizontal scroll; no clipped/overlapping/inaccessible content; no layout shift from late assets/fonts/data; spacing/alignment consistent with approved system; complete interaction visual states; readable under wrapping/zoom/localization; fixed/sticky UI does not obscure content; deliberate responsive strategy for dense data; practical touch controls without hover-only reliance.
- **Reduced motion:** preserve existing `prefers-reduced-motion: no-preference` gate on market ticker and `prefers-reduced-motion: reduce` transition suppression; loading skeletons/transitions must not animate when reduced motion is preferred.
- **Performance-visible boundary:** #53 field targets at 75th percentile, separately mobile/desktop: LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1. Keep lab and field evidence separate; no field claim without telemetry/field evidence; exclude identities, tokens, evidence and prompts from telemetry. Documentation does not replace a dedicated performance audit.

## 5. Bounded primitive contracts and state matrix

No shared primitives directory exists at this pin. These are L1 contracts proposed for bounded adoption only when an authorized route needs them; they do not authorize creating components now. Candidate existing local patterns are listed for reuse/reconciliation, not as claims of compliance.

| Primitive | Purpose | Inputs / outputs (proposed contract) | Hierarchy & semantics | States (default/hover/focus/active/disabled/loading/success/error/empty as applicable) | Keyboard / focus | Responsive / screen reader / reduced motion | Candidate existing pattern |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `PageHeader` | Consistent route title/intro/meta/action block | Inputs: eyebrow, title (`h1`), intro, optional meta/actions; outputs: semantic header region and optional slots | One `h1` per route; eyebrow decorative text paired with short rule; intro paragraph; optional action cluster; no nested landmark duplication | Default; actions inherit hover/focus/active/disabled; no own loading/empty/error state | Actions remain in DOM order; visible focus; no focus trap | Wraps title/intro/actions at 320px; `overflow-wrap`/balanced wrap; reduced motion not applicable | Inline `.workspace-heading`, `.account-page`, `.brief`, dashboard header |
| `StatePanel` | Explicit loading/empty/error/denied/offline/expired/revoked/not-found state | Inputs: state kind, title, explanation, optional safe retry/action, optional `role` override; outputs: status/alert region with action buttons/links | State chosen as first-class content, not hidden in toast; heading level appropriate to page; no indefinite spinner; distinguishes retryable vs terminal | Loading (skeleton/status text), empty, error, denied, offline, expired, revoked; action hover/focus/active/disabled; retry busy→success/error | If focus moves, target panel heading/action deliberately; do not steal focus for non-urgent status; retry button keyboard operable | Stack content at 320px; 44px target class for primary action; polite `role="status"` for non-urgent/assertive `role="alert"` for urgent errors; reduced-motion-safe skeleton | Inline `queue-empty`, `complete-note`, `storage-note`, account alerts, team empty copy |
| `StatusBadge` | Label sample/user-reported/unknown/approved/rejected/reviewed state with non-color cue | Inputs: tone (`sample`, `reported`, `unknown`, `reviewed`, `neutral`), icon, text label; outputs: inline list item/badge | Text label is source of truth; icon `aria-hidden` unless meaningful; optional `srOnly` clarification | Default; no interactive states unless wrapped in control (then inherit); pressed state uses `aria-pressed` on control, not badge | Non-interactive badge not focusable; if used in toggle, control owns keyboard/`aria-pressed` | Wrap badges at 320px; text+icon must not rely on color; reduced motion not applicable | Dashboard `badge*` classes; `.plan-status` dot/text |
| `EvidencePanel` | Show source provenance, observation time, units, unknowns, provenance links | Inputs: source name, observed/effective time, facts/measures, link (internal/external), status/provenance labels, optional citation; outputs: semantic section with `dl`/list and link affordances | Distinguishes illustrative sample vs saved observation vs team evidence; external link has explicit new-tab cue and `rel="noreferrer"`; unknown/legacy visibly distinct from zero | Default/loading placeholder; empty/unavailable/partial/stale copy; long values wrap; link hover/focus | Links keyboard operable; no hover-only disclosure; focus outline visible on dark and light surfaces | Facts stack/wrap at 320px; `overflow-wrap:anywhere`; `aria-label` names the evidence region; reduced motion not applicable | `EvidenceCard` (`workspace/evidence.tsx`), `EvidenceNote` (`review-workspace.tsx`), `DecisionForm` `EvidenceList` |
| `ConfirmDecision` | Capture explicit human decision with reason and safe retry | Inputs: workspace/plan or sample context, cited evidence, outcome choices, reason constraints, idempotency key (persisted flow), read-only/eligibility state; outputs: recorded/decision state or structured error | No default preselected outcome for consequential decisions; required reason; explicit recorded state (`Decision recorded`) and read-only/ineligible explanation; never places an order; distinguish demo vs persisted | Default; busy/disabled; validation error; server error; success/recorded; empty/ineligible read-only; retry preserves user input | Radio/fieldset/legend; textarea labelled; error `role="alert"`; focus remains usable/visible; success announcement without stealing focus | Stack controls at 320px; reason max length visible as needed; action ≥44px; accessible names include plan context; reduced-motion-safe busy state | `DecisionForm` (team reviews; currently preselects `approved` at baseline pin — candidate F-05 on #59/#62), `ActionForm` (public demo) |
| `QueuePagination` / cursor control | Deterministic queue/order navigation and completeness | Inputs: current status/filter, cursor/page info, total/count, next/previous/restart targets; outputs: links/controls and explicit end-of-list/empty/error states | URL state preserves selection/filter; current position announced; no hidden truncation | Default/hover/focus/active/disabled; loading (pending transition); empty/end-of-list; error/stale-cursor handling | Links/buttons keyboard operable in logical order; focus remains on list/current control; `aria-current` for active filter | Wrap toolbar at 320px; announce count changes politely; reduced motion not applicable | Not implemented at baseline; `/workspace` filters local array; team reviews display fetched queue without cursor |
| `StatusAnnouncer` / live region | Consistent polite/assertive async result notices | Inputs: message, politeness (`polite`/`assertive`), clear/re-trigger behavior; outputs: visually hidden live region | Use one controlled region; errors needing immediate action use alert; avoid duplicate live regions per item | Idle/empty (no announcement), updated; re-trigger for repeated identical messages; clear when context changes | Never moves focus; screen-reader text included for icon-only/new-tab cues | Works at all viewports (sr-only); no animation; respects reduced-motion/noisy updates | Local `role="status"`/`aria-live` messages in dashboard, workspace, account, decision form |

**Component state coverage matrix (authoring checklist for future L2/L3):**

| Contract area | default | hover | focus-visible | active/pressed | disabled | loading | success | error | empty |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `PageHeader` | Required | Action-level | Action-level | Action-level | Action-level | N/A unless route loading wrapper | N/A | N/A | N/A |
| `StatePanel` | Required | Action-level | Action-level | Action-level | Action-level | Required | Status outcome | Required | Required |
| `StatusBadge` | Required | N/A (non-interactive) | N/A | `aria-pressed` only on control | N/A | N/A | N/A | N/A | N/A |
| `EvidencePanel` | Required | Link-level | Link-level | Link-level | N/A | Placeholder state | N/A | Partial/unavailable copy | Required |
| `ConfirmDecision` | Required | Control-level | Control-level | Control-level | Required | Required | Recorded | Validation/server error | Read-only/ineligible |
| `QueuePagination` | Required | Control-level | Control-level | Control-level | Required at bounds | Pending transition | N/A | Stale/error path | Required |
| `StatusAnnouncer` | No announcement | N/A | N/A | N/A | N/A | Pending status | Announce once | Alert/error announce | Clear/idle |

**AI-native/human-control state coverage (apply only to authorized AI surfaces):** `idle → ready → generating → streaming → review → accepted → edited → regenerated → failed → unavailable`; declare AI role/capability boundaries, preserve a non-AI path where practical, keep failures/partial/unavailable first-class, and never imply automatic execution/order placement. Current `/research` uses static sample records and market collection at the pin; no live model-backed generation surface is claimed.

## 6. Content, provenance and trust wording

- Preserve explicit sample labels (`Illustrative sample`, `User-reported`, `Market value unknown`, `Demo`, `Synthetic evidence`) and the sample boundary statement; never present static sample/personal-browser review markers as team decisions, persisted approvals or live portfolios.
- Distinguish personal-browser state (`localStorage`/`sessionStorage`) from saved team records; show observation/effective time and source; show unknown/unavailable rather than coercing to zero or success.
- Decision copy must make clear that a recorded approval never places an order; read-only/ineligible roles must not see actionable controls that imply authority; G8 optional attribution remains undecided and neutral wording stays pending owner decision.
- Link affordances: external links that open a new browsing context include explicit screen-reader new-tab cue and safe attributes; internal routes use Next `Link`.

## 7. Responsive and accessibility verification expectations

- The Agent 2 responsive/a11y audit matrix, viewport classes, state/route checks, keyboard/manual assistive-technology checks and sanitized evidence template are recorded separately by Agent 2 in `docs/frontend/qa-audit-matrix-evidence-template.md` (L1 draft following this authoring commit).
- The Agent 3 cost/risk/provenance UI checklist derived from A3 criteria is recorded separately by Agent 3 in `docs/frontend/cost-risk-provenance-ui-checklist.md` (L1 draft following this authoring commit).
- Any future L2 increment requires lint, typecheck, production build, relevant unit/component tests, Playwright desktop/mobile, and applicable accessibility checks; independent L3 verification requires eligible tester separation (M2/M3) and pinned evidence. Documentation checklists do not mark runtime checks passed.

## 8. Review disposition, blockers and evidence

**Current disposition:** `in review` as an L1 draft only. No approval or runtime authorization is recorded.

| Item | Owner | State at 16 December 2026 |
| --- | --- | --- |
| L1 design-system approval scope | Design/frontend owner | Open/not granted; must be recorded in #53/#51 before this draft is normative |
| Semantic token role map and border-contrast gap decision | Design/frontend owner + Agent 1 | Draft ready for review; border ratios 1.37–1.90 below 3:1 require owner decision; no CSS change |
| Component contracts/state matrix adoption order | Design/frontend + Agent 1 | Draft ready for review; bounded adoption only after L2 authorization |
| M8 architecture publication shape | Agent 1 + Design + #53 owner | Pending; no root `ARCHITECTURE.md` edit |
| M2/M3 eligible independent tester mapping | Agent 1 + Agent 2/QA | Pending; same-chat role-separated checks do not satisfy this |
| L2 runtime implementation authorization | #53 owner / Design/frontend owner | Not granted; no runtime change in this draft |

**Validation evidence for this draft:** docs-only Markdown/source consistency and link checks by the submitter; contrast ratios computed from pinned hex values; no runtime files changed. Agent 2's role-separated L1 draft check is recorded separately in `docs/frontend/l1-design-system-draft-verification.md` (following this authoring commit) and does not satisfy eligible independent QA (M2/M3).

## 9. Related records

- [Parent #53](https://github.com/vitrixLab/trade/issues/53) · [FE/UI plan and adoption synthesis comment](https://github.com/vitrixLab/trade/issues/53#issuecomment-7755604683) · [Execution sub-issue #74](https://github.com/vitrixLab/trade/issues/74)
- [Execution register](./fe-ui-plan-execution.md) · [Architecture inventory](./architecture-inventory.md) · [Q7 publication/pin verification](./architecture-inventory-verification.md)
- [Route/state/error contract draft](./route-state-error-contract.md) · [Agent 3 review criteria](./cost-risk-provenance-review-criteria.md)
- Agent 2 L1 drafts follow separately: `docs/frontend/qa-audit-matrix-evidence-template.md`, `docs/frontend/l1-design-system-draft-verification.md` · Agent 3 L1 draft follows separately: `docs/frontend/cost-risk-provenance-ui-checklist.md`
- Agent 1 [#58](https://github.com/vitrixLab/trade/issues/58) · Agent 2 [#60](https://github.com/vitrixLab/trade/issues/60) · Agent 3 [#61](https://github.com/vitrixLab/trade/issues/61) · [PR #76](https://github.com/vitrixLab/trade/pull/76)
