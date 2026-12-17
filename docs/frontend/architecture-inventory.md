# Frontend architecture and state inventory (M8 · Q7 · Q3 input)

**Status:** L0 authoring input for Design/frontend review and the #53 M8 publication-shape decision; not a runtime authorization, design-system approval or acceptance claim.<br>
**Date:** 16 December 2026<br>
**Author role:** Agent 1 ([#58](https://github.com/vitrixLab/trade/issues/58))<br>
**Parent / sub-issue:** [#53](https://github.com/vitrixLab/trade/issues/53) · [#74](https://github.com/vitrixLab/trade/issues/74)<br>
**Plan source:** [#53 FE/UI plan and adoption synthesis comment](https://github.com/vitrixLab/trade/issues/53#issuecomment-7755604683)<br>
**Research synthesis:** [`stabilisation-demo-fe-ui-ux-adoption.md`](https://github.com/vitrixLab/trade/blob/1d46307d5aab8335e2bf7d8fdd94c08f012c2d03/docs/frontend/research/stabilisation-demo-fe-ui-ux-adoption.md) on PR [#73](https://github.com/vitrixLab/trade/pull/73) at `1d46307d5aab8335e2bf7d8fdd94c08f012c2d03` (open, unmerged)<br>
**Inventory pin:** `origin/main` at `38e327789fd2428c9e2a5eb686c8dac6b6af011c`, plus the owner-directed `/dashboard` sample increment on branch `docs/frontend-UI-flow` (commits `9a0f4b3`, `83bea9b`, evidence `70fa4ee`; PR [#76](https://github.com/vitrixLab/trade/pull/76))<br>
**Execution register:** [`fe-ui-plan-execution.md`](./fe-ui-plan-execution.md)

> **Boundary.** This document is a static source inventory and architecture proposal input only. It does not authorize runtime changes, design-system approval, pricing/offer decisions, G7 deployed-identity verification, customer validation or any #53 gate/M4 disposition. M8 publication shape (root `ARCHITECTURE.md` section vs linked `docs/frontend/` document) remains pending Design/frontend + #53 owner decision; no root `ARCHITECTURE.md` edit is made by this draft. BookFlow pages, domain logic, visual identity and Pages Router patterns are not adopted.

## 1. Scope and source files

The inventory covers the current user-visible routes, API route handlers, shared shell, CSS token/class layer, and open-pr-independent frontend source at the pinned baseline. Existing open drafts (#59, #62, #50, #52, #67, #72, etc.) remain distinct and are not described as merged or accepted.

Primary source paths inspected:

- App Router shell/pages: `frontend/app/layout.tsx`, `page.tsx`, `[section]/page.tsx`, `dashboard/page.tsx`, `workspace/page.tsx`, `workspaces/[workspace_id]/reviews/page.tsx`, `login/page.tsx`, `account/page.tsx`, `error.tsx`
- Shared/client components: `app/site-header.tsx`, `app/session-refresh.tsx`, `app/review-workspace.tsx`, `app/spot-prices.tsx`, `app/market-collection.tsx`, `app/account/account-panel.tsx`, `app/account/google-sign-in.tsx`, `app/workspace/plan-queue.tsx`, `app/workspace/evidence.tsx`, `app/workspaces/[workspace_id]/reviews/decision-form.tsx`, `app/dashboard/dashboard-view.tsx`
- API handlers/configuration: `app/api/market/prices/route.ts`, `app/api/market/collection/route.ts`, `next.config.js`, `lib/backend-origin.mjs`
- State/access/data helpers: `lib/access.ts`, `lib/server-access.ts`, `lib/api.ts`, `lib/review-records.ts`, `lib/dashboard-sample.ts`, `lib/demo-plans.ts`, `lib/spot-prices.ts`, `lib/market-reference.ts`
- Styling/tests: `app/globals.css`, `app/dashboard/dashboard.module.css`, `e2e/account.spec.ts`, `e2e/dashboard.spec.ts`, `e2e/team-workspace.spec.ts`, `e2e/workspace.spec.ts`

## 2. Route → component → data/state inventory

| Route / surface | Server entry and access boundary | Components and state owners | Data / persistence | Current states and candidate gaps (re-verify at pin) |
| --- | --- | --- | --- | --- |
| `/` research home | `app/page.tsx`; `readAccess()` + `canOpen()` filter `reviewRecords` | `SiteHeader`, `SessionRefresh`, `ReviewHome` (`review-workspace.tsx`), `SpotPrices`, `MarketCollection` (as evidence for `/research`), `EvidenceCard`, local `reviewRecords` | Public/user-filtered sample records; `/api/market/prices` + `/api/market/collection` client polls (60s); `localStorage` key `trade-analysis:reviewed:<edition>` | Public/user role filtering; prices/collection loading/unavailable/partial; review default/reviewed/complete/next; no route `loading.tsx`; global `error.tsx` exists; freshness/fallback labels remain candidate U1 work |
| `/research` | `app/[section]/page.tsx` over `reviewRecords`; `requirePage("/research")` (public) | `SiteHeader`, `ReviewDetail` (`review-workspace.tsx`), `MarketCollection` via `EvidenceNote` | `reviewRecords` sample edition `research-market-collection-2026-12-01`; collection handler; browser-local reviewed marker | Public; collection loading/empty/storage-unavailable states; sample review state; source link is internal `/api/market/collection` rendered in new browser context without explicit new-tab cue |
| `/approvals` | `app/[section]/page.tsx`; `requirePage("/approvals")` (user) | `SiteHeader`, `ReviewDetail`, local `ReviewHome` record link to `/workspace?status=pending` | Static illustrative cost record `plan-costs-2026-11-29`; browser-local reviewed marker; no API-backed approval | Denied/unauthenticated → `307` login with `next=/approvals`; static default/reviewed; no cost/risk provenance interaction or persisted decision; Agent 3 criteria apply before any #44/runtime expansion |
| `/dashboard` (PR #76 increment; baseline `/dashboard` was served by `[section]`) | `app/dashboard/page.tsx`; `requirePage("/dashboard")` (user) | `SiteHeader`, `DashboardView` (`app/dashboard/dashboard-view.tsx`), local CSS-module semantic tokens | Static `dashboard-sample.ts` (`portfolio-snapshot-2026-11-19`); browser-local reviewed marker; external sample source link | Default/reviewed; unauthenticated `307` login covered in `account.spec.ts`; static route intentionally has no `loading.tsx` (a route loading boundary streamed `200` and broke the `307` redirect contract); loading/empty/error/offline/expired/revoked are not applicable to a static illustrative sample; no live portfolio |
| `/workspace` public team demo | `app/workspace/page.tsx`; `readAccess()` public; query params `status`, `plan` | `SiteHeader`, `PlanQueue` (`plan-queue.tsx`), `EvidenceCard`, local `demoPlans` | Public sample plans; `sessionStorage` key `trade-analysis:public-demo:v1` with in-memory fallback; no server write | Filters all/pending/draft/decided, selected plan, submit/decision demo, history, reset, empty view, `role="status"` notice; no error/denied/offline/expired/revoked states beyond global error; copy says changes stay in this tab; not private/team history |
| `/workspaces/[workspace_id]/reviews` | Server page under `app/workspaces/[workspace_id]/reviews/`; `readAccess()` requires user; server `fetch` with `trade_web_session` cookie to `/api/v1/workspaces/:id/plans?status=` | `SiteHeader`, `EvidenceList`, `DecisionForm` (`decision-form.tsx`), client `lib/api.ts` `workspacePlans.decide` | Pending/decided queue from FastAPI; no-store server read; `Idempotency-Key` per mounted form; no pagination/cursor control | Pending/decided, empty copy, redirect login/account for non-user; `fetchQueue` collapses 401/404/non-OK to `null` → `notFound()` (candidate Q3 structured error gap); no distinct denied/offline/expired/revoked or route loading states; decision busy/error/decided states; no role-based read-only presentation beyond backend behavior |
| `/login` | `app/login/page.tsx`; server `readAccess()`, redirects member to destination; public guest | `SiteHeader`, `AccountPanel page="login"`, `GoogleSignIn` | Session/auth-method fetches to `/api/v1/auth/*`; same-site `withDestination`; local test-admin only when API exposes it | Loading/checking, guest with Google/test-admin/unconfigured, busy, error alert, unavailable + reload retry; live GIS/deployed identity remain outside Agents 1–3 (G7 Ops/auth under #25) |
| `/account` | `app/account/page.tsx`; `requirePage("/account")` (user) | `SiteHeader`, `SessionRefresh`, `AccountPanel page="account"` | Session fetch, setup/onboarding POST, logout POST, workspace memberships; redirects/session refresh | Member setup form, workspace list/no-active-membership empty copy, busy/error, unavailable retry, logout; client state only for session view; SessionRefresh reloads on `BroadcastChannel`, `pageshow`, expiry timer |
| `/api/market/prices` | Route handler `GET`; public, no session dependency | `lib/spot-prices.ts`, `lib/market-reference.ts` provider fetchers | External gold/LBMA/stock/crypto providers; `Promise.allSettled`; no-store for incomplete snapshots, short shared cache for complete snapshots | Returns `200` with available quotes/Nasdaq or `503` when none; per-provider rejections are intentionally partial; UI shows `Loading…`/`Unavailable`/`Feed not connected`; freshness/fallback labels are candidate U1 work |
| `/api/market/collection` | Route handler `GET`; optional `next.config.js` rewrite to backend when `BACKEND_ORIGIN` is configured | Local filesystem reader `latest.json` under `MARKET_DATA_DIR` or `../data/market` | `no-store`; missing file returns `200 {currency:"USD",series:[]}`; malformed/storage errors return `503` | Loading/empty/storage-unavailable states in `MarketCollection`; stale `lastAttempt` shows last saved value; no auth; rewrite precedence must be considered when backend is configured |
| `/api/v1/:path*` | Next `beforeFiles` rewrite in `next.config.js`; no local route handler | Backend FastAPI origin validated by `lib/backend-origin.mjs` | Cookie/session forwarded by browser; server checks use the same origin | Backend owns 401/403/404/409/422/503 semantics; frontend currently collapses several into generic text/not-found paths (candidate Q3 contract work) |
| Global shell/error | `app/layout.tsx`, `app/error.tsx`, `app/site-header.tsx` | Skip link `#main`, metadata/lang, role-filtered nav, `aria-current`, `SessionRefresh`; global error component with `retry` prop | CSS variables in `globals.css`; no server state | Skip link/focus-visible/reduced-motion rules exist; no shared primitives directory, no route `loading.tsx`, no custom `not-found.tsx`; `error.tsx` prop naming (`retry`) should be re-verified against the App Router error-boundary contract before treating it as a defect |

## 3. Shell and navigation composition

- **Frame:** top masthead (`header.masthead`) with `.masthead-inner.frame`, wordmark link with accessible name `Trade Analysis home`, and `<nav aria-label="Workspace">`. Trade does not use an admin sidebar, chat widget, notification dropdown or avatar menu; those BookFlow patterns are explicitly rejected.
- **Navigation model:** `siteLinks` in `lib/access.ts` is the single source for route labels/access:
  - public: `/` Overview, `/workspace` Review demo, `/research` AI research
  - user: `/approvals` Transaction plans, `/dashboard` Portfolio, `/account` Account
  - public-only `Sign in` link to `/login`
- **Role/state filtering:** `canOpen()` hides user links for `public`, and restricts a user with `needsSetup` to `/account` until setup completes. `SiteHeader` marks the current route with `aria-current="page"` and updates when `SessionRefresh` reloads after access changes.
- **Responsive behavior:** `globals.css` wraps the masthead and nav at narrow/tablet widths (760px/500px/761–980px rules) rather than introducing a separate mobile drawer. Existing 320/390 reflow is covered only selectively by Playwright; broader viewport classes remain Agent 2 verification work.
- **Loading/account controls:** `SessionRefresh` is mounted inside the header and manages session-expiry reloads plus cross-tab `BroadcastChannel` notifications. There is no separate account-control dropdown.

## 4. Semantic token roles over Trade variables

No rename/removal of the six root variables is proposed. The mapping is an L1 input for approval; the `/dashboard` increment already uses local semantic aliases in `dashboard.module.css`.

| Semantic role | Existing root / local token | Value / provenance | Notes |
| --- | --- | --- | --- |
| Page background | `--paper` | `#faf9f5` in `globals.css` | Foundation surface |
| Primary text | `--ink` | `#272e28` | Body/heading ink |
| Secondary text | `--muted` | `#566057` | Supporting copy, labels, metadata |
| Divider/border | `--line` | `#d5d8cd` | Structural borders |
| Brand/accent/focus | `--green` | `#395741` | Brand mark, primary action, global `:focus-visible` outline |
| Display typography | `--display` | `"Instrument Serif", Georgia, serif` | Editorial display headings |
| Body typography | DM Sans Variable via layout imports | `body { font-family: "DM Sans Variable", system-ui, sans-serif; }` | Preserve editorial identity |
| Elevated surface (candidate) | `--dashboard-surface` | `#fffef9` local to dashboard | Candidate foundation surface; not yet global |
| Soft surface (candidate) | `--dashboard-surface-soft` | `#f2f4ec` local | Review panel background |
| Sample/status accent | `--dashboard-accent-strong`, `--dashboard-accent-soft`, `--dashboard-accent-border` | `#294531` / `#e7eadf` / `#b9c8b7` | Sample badge and step numbers |
| Warning/reported | `--dashboard-warning-ink`, `--dashboard-warning-bg`, `--dashboard-warning-border` | `#5f410e` / `#f7efe0` / `#d5bd8c` | User-reported status |
| Unknown/alert | `--dashboard-alert-ink`, `--dashboard-alert-bg`, `--dashboard-alert-border` | `#6c2f28` / `#f8ebe7` / `#dfb9b0` | Unknown market value |
| Reviewed/pressed | `--dashboard-reviewed-bg`, `--dashboard-reviewed-border`, `--dashboard-accent-strong` | `#e2e8dc` / `#9fac99` / `#294531` | `aria-pressed="true"` action |
| On-accent text | `--dashboard-on-accent` | `#ffffff` | Primary button text |
| Interaction/disabled/motion | Global focus outline; local reduced-motion transition override; button padding/radius rules | `globals.css`, `dashboard.module.css` | Complete global semantic mapping remains candidate L1 work |

**Contrast evidence for dashboard pairs (authoring calculation, not certification):** `#294531`/`#e7eadf` 8.66; `#5f410e`/`#f7efe0` 8.17; `#6c2f28`/`#f8ebe7` 8.69; `#566057`/`#faf9f5` 6.22; `#566057`/`#fffef9` 6.49; `#ffffff`/`#395741` 8.03; `#294531`/`#e2e8dc` 8.45; `#272e28`/`#fffef9` 13.79.

**Candidate gap:** `globals.css` is 678 lines with page-specific classes and several hard-coded colors/opacities; a big-bang token rename/redesign is not proposed. Any L1 mapping must validate rendered surfaces and avoid changing existing visual identity without review.

## 5. Shared primitives and state contracts

No shared primitives directory exists at this pin. Existing route-local patterns establish contract inputs; the list below is a proposal for bounded adoption, not an implementation claim.

| Candidate primitive / pattern | Current location / status | Purpose and required state contract |
| --- | --- | --- |
| `PageHeader` | Inline per route (`workspace-heading`, `account-page`, `brief`, dashboard header) — not shared | Eyebrow, unique `h1`, intro, optional actions/meta; preserve heading hierarchy and wrap/zoom behavior; no nested landmark duplication |
| `StatePanel` | Inline messages across routes — not shared | First-class states `loading`, `empty`, `error`, `denied`, `offline`, `expired`, `revoked`; distinguish `role="status"` (non-urgent) from `role="alert"`/assertive errors; optional safe retry; reversible action copy; never indefinite spinner |
| `StatusBadge` | Dashboard local badge classes + icons; `plan-status` text/dot in demo — not shared | Text + non-color cue (icon/shape/label), semantic color roles, sufficient text/non-text contrast, no color-only meaning; explicit sample/user-reported/unknown/approved/rejected labels |
| `EvidencePanel` / evidence card | `EvidenceCard` (`workspace/evidence.tsx`), `EvidenceNote` (`review-workspace.tsx`) — route-specific | Show source, observation time, units, provenance, unknown/legacy markers, external/internal link affordance, sanitized metadata; distinguish illustrative sample vs saved observation vs team evidence |
| `ConfirmDecision` / decision forms | `DecisionForm` (team reviews), `ActionForm` (public demo) — separate implementations | Explicit outcome choice, required reason, busy/disabled/error/recorded states, focus/status announcements, stable idempotency key where persisted; recorded approval never places an order; read-only/ineligible roles must not see actionable controls |
| Queue cursor/pagination | Not implemented; `/workspace` filters local array, reviews displays fetched queue | Deterministic order, current filter/selection, total/count, cursor/page controls, URL state for selection/filter, empty/end-of-list states, no duplicate/missing items under concurrency |
| Live-region/status announcer | Local `role="status"`/`aria-live` messages in account/workspace/dashboard/decision form — not shared | Centralize polite/assertive usage, avoid focus stealing, announce async result once, clear/re-trigger appropriately, respect reduced-motion/noisy repeated updates |
| Session/auth feedback | `AccountPanel`/`GoogleSignIn` local patterns | Checking/busy/error/unavailable/retry states with accessible names/focus; do not claim deployed identity verification (G7 owner) |

## 6. Declarative route → loading/skeleton map (App Router)

Use `loading.tsx`, Suspense and pending transitions where approved; do not copy Pages Router `router.events` or add an unrelated skeleton. The map records current coverage and candidate work; none of these are L2 runtime changes in this L0 document.

| Route | Loading | Empty | Error | Denied / auth | Offline | Expired | Revoked | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | No route `loading.tsx`; inline `Loading…` for prices/collection | Review complete when all records reviewed; collection empty copy | Global `error.tsx`; price/collection failures show Unavailable/storage unavailable | User records filtered out; public shell | Inline unavailable states for polls | `SessionRefresh` reload timer/`pageshow` | Session refresh reload + server re-check | Candidate route skeleton approximates hero/ticker/list geometry; verify global error prop contract |
| `/research` | No route `loading.tsx`; collection inline loading | `No observations collected yet.` | Collection `role="status"` storage unavailable; global error | Public only | Collection failure copy | `SessionRefresh` shell | Session refresh shell | Candidate skeleton for detail + evidence panel |
| `/approvals` | No route `loading.tsx` | Not applicable to static record | Global error | `307` login with `next=/approvals` | Static content remains; no API call | Session refresh reload | Session re-check/reload | Static illustrative sample; review marker browser-local |
| `/dashboard` | Intentionally no `loading.tsx` at this pin (preserves `307`); static content | Not applicable to static sample | Global error only | `307` login with `next=/dashboard` (covered) | Static content; external source link requires connectivity | Session refresh shell | Session re-check/reload | Loading/offline/expired/revoked not applicable to static sample; do not add route loading boundary without preserving redirect contract |
| `/workspace` | No route `loading.tsx`; client memory storage hydration | `No plans in this view` | Global error only | Public demo; no private data | Static sample/localStorage fallback; no network dependency | Not applicable (demo storage may persist in tab) | Not applicable | Candidate skeleton for queue/detail; loading must not flicker or hide filters |
| `/workspaces/[workspace_id]/reviews` | No route `loading.tsx` yet (candidate for authorized work) | `No plans awaiting review.` / `No decided plans.` | Non-OK server fetch collapses to `notFound()` (candidate Q3) | Non-user redirect to `/login` or `/account`; backend deny unclear | No explicit offline copy | No explicit expired copy beyond session reload | No explicit revoked copy | Candidate skeleton for queue + form; requires structured 401/403/404/409/422/503 handling |
| `/login` | Client `Checking your session…`, `Loading Google sign-in…`, `Signing you in…` | Sign-in not configured copy | `role="alert"` error + retry/unavailable reload | Member redirect to destination; same-site `next` validation | Generic error/retry copy only | Session state rechecked | Session state rechecked | Deployed identity/G7 remains Ops/auth-owned |
| `/account` | Client `Checking your session…` | `You have no active workspace memberships.` | Unavailable alert + Retry; save error alert | `requirePage` redirect to login/account setup | Generic error/retry copy only | SessionRefresh timer/reload | Session refresh reload | Setup form and logout states |
| Market APIs | Client Loading states | Collection empty series copy | 503/error HTTP handling in UI | Public endpoints | Provider failure partial responses / collection failure | N/A (market data not session-scoped) | N/A | Freshness/fallback labels remain U1 work |

## 7. Access and error semantics

- **Server access (`lib/server-access.ts`):** `readAccess()` is cached per request; missing/malformed `trade_web_session` (must be 43 URL-safe base64 chars) → public. A backend `401` → public. A valid `user` response with a finite `expires_at` exposes `validFor` and `needsSetup = display_name === null`. Fetch/timeout/upstream failures fall back to public with `unavailable: true` so public routes remain available; `requirePage` throws when an unavailable session blocks a protected route.
- **Destination safety** — `returnPath` in `lib/access.ts` accepts only known user routes and defaults to `/account`. `withDestination` omits `next` for that default and encodes other user destinations. `canOpen` enforces public/user and setup restrictions.
- **Server/Next boundary:** `next.config.js` rewrites `/api/v1/:path*` to `BACKEND_ORIGIN` (and optional `/api/market/collection`); `backend-origin.mjs` requires a bare HTTP(S) origin, rejects credentials/query/path/hash, requires HTTPS on hosted Vercel, and requires `BACKEND_ORIGIN` for production builds outside Vercel. Browser cookie forwarding stays same-origin via rewrites.
- **Current structured-error gaps (candidate Q3/error contract work):**
  - Team reviews `fetchQueue` maps 401/404 and all non-OK statuses to `null` → `notFound()`; 403/409/422/503 lack distinct UI treatment and field errors.
  - `lib/api.ts` throws `body.detail` or `API error: <status>` without mapping status to login resume, denied explanation, neutral not-found, canonical reload on 409, field mapping on 422 or safe retry on 503; both demo and team decision forms surface a string error.
  - Signed-out requests to `/account` redirect to `/login` with HTTP 307. The [redirect contract](./route-state-error-contract.md) also covers the encoded `next` destinations for `/dashboard` and `/approvals`. Redirects and reloads provide partial coverage of denied, expired and revoked sessions.
  - No API/auth/DB/deployment change is authorized by this inventory; any implementation requires separate bounded authorization and verification.

## 8. Ownership, evidence and open dependencies

- **Ownership:** Agent 1 authors/implements ([#58](https://github.com/vitrixLab/trade/issues/58)); Agent 2 independently verifies ([#60](https://github.com/vitrixLab/trade/issues/60)); Agent 3 reviews cost/risk/provenance/tier surfaces ([#61](https://github.com/vitrixLab/trade/issues/61)). None grants #53 acceptance or M4 readiness.
- **Source/provenance links:** [#53 plan comment](https://github.com/vitrixLab/trade/issues/53#issuecomment-7755604683), [PR #73 research synthesis](https://github.com/vitrixLab/trade/pull/73) at `1d46307`, [execution register](./fe-ui-plan-execution.md), [Agent alignment #51](https://github.com/vitrixLab/trade/issues/51#issuecomment-7755529259), [sub-issue #74](https://github.com/vitrixLab/trade/issues/74), [PR #76](https://github.com/vitrixLab/trade/pull/76).
- **Open decisions/dependencies (unchanged owners):** M1 numeric limits (Engineering + Ops + Agent 1), M2/M3 eligible builder/tester map (Agent 1 + Agent 2/QA), M6 shared workspace/route migration (Product), M7 payer/seat/grant scope (Product + billing), G8 optional attribution (decision owner), L1 design-system approval scope (Design/frontend owner), M8 publication shape (Agent 1 + Design + #53 owner), #44/#33/#54 acceptance criteria (Product/billing + Agent 3 with Agent 2). G7 deployed identity stays Ops/auth under #25.
- **Authoring evidence:** this file is a docs-only draft; local Markdown/source consistency checks are recorded by the submitter. Independent Q7 publication/pin verification is queued in #60 and remains pending/role-separated until an eligible independent tester is recorded (M2/M3). No merge, acceptance or deployed-identity claim is made.
