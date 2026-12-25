# Guest and client journey audit

24 December 2026 · Local QA v2 (386437f) with PR #119 (0e51dd3) · Local merge 7cebaae

[Track implementation and verification in issue #121](https://github.com/vitrixLab/trade/issues/121).

**Before an invited client walkthrough, separate demo and workspace navigation, protect unsent work and resume the requested task after sign-in.** Reachability was good in the sample. The main problems were valid links that sent people to the wrong context and state lost during transitions.

## How the site connects

| Goal | Current route | Recommended outcome |
|---|---|---|
| Guest discovers the product | Overview → Review demo → pending sample → evidence | Keep this public. Name the button “Try review demo” and mark all decisions as simulated. |
| Client reviews a plan | Account → workspace membership → Review plans → Pending or Decided | Add a direct “Team reviews” entry from Overview. Open the only eligible workspace, offer a chooser for several, or explain setup if none. |
| Client checks a portfolio | Portfolio → sample snapshot → dashboard → Transaction plans | Preserve the sample labels. Keep a personal review marker distinct from a submitted team decision. |
| Guest or member checks a quote | AI Research → Market Collection → Source → View chart → source or feed | Preserve the pair and list filters. Include All sources as a second entry from the collection. |
| Reader investigates an event | Finance Research+ → macro history, institutional articles or Global Markets | Identify the actual page and keep section-level navigation distinct from article selection. |
| Reader becomes a contributor | News Media → Blog → Write a post → sign in | Resume Write a post and recheck entitlement. Give nonmembers a route back to member posts. |
| User runs paper analysis | AI Research → Paper Trade Journal | Clearly distinguish local examples from authenticated provider runs. Preserve the journal destination through login. |
| User leaves the app | Account → Sign out → login | Keep the access check. Explain which bookmarks, reactions and sample markers remain on the browser. |

## Fix order with acceptance criteria

### 1. High — team review and public demo share an ambiguous entry point

Verified in Chrome. On a signed-in beta Overview, “Open review queue” goes to `/workspace?status=pending`, the same public simulation a guest sees. The account membership link goes to `/workspaces/[workspace_id]/reviews`. “Review demo” is hidden in the signed-in header, but the primary action still opens it. The demo stores decisions in the browser tab. A demo decision does not update a team queue.

Change the primary action according to account state. Preserve the public demo as an explicitly labeled secondary choice. Validate guest, no workspace, one workspace and multiple workspaces. A client should reach the correct pending queue without guessing which workspace label means “demo”.

Code: frontend/app/review-workspace.tsx, site-header.tsx, workspace/plan-queue.tsx and account/account-panel.tsx.

### 2. High — session changes discard work in another tab

Verified in Chrome. In a guest tab open the pending demo queue, type a reason without submitting, then sign in using CBT in a second tab. The first tab reloads and the 18-character note becomes empty. No decision was submitted. By inspection the paid editor also holds unsent text in the document, and the session timer uses the same reload path. Paid editor loss was not tested.

Keep authorization checks immediate. Refresh identity-sensitive UI without remounting unrelated public inputs. For private drafts, provide recovery scoped to the same authenticated user and workspace, with expiry and explicit discard. Never restore another person’s text on a shared device. Test sign-in, account switch, logout, session expiry and Back. The [W3C re-authentication guidance](https://www.w3.org/WAI/WCAG22/Understanding/re-authenticating.html) is a useful AAA design target.

Code: frontend/app/session-refresh.tsx, workspace/plan-queue.tsx and blog/write/editor.tsx.

### 3. High — sign-in loses the intended destination

| Entry | Observed result | Expected after authentication |
|---|---|---|
| /dashboard and /approvals | CBT returned to the requested page | Keep this behavior |
| /dashboard/sample | Login receives next=/dashboard | Return to the sample |
| /blog/write | Membership link → login → Account | Return to the editor or membership explanation |
| Workspace reviews with status=decided | Signed-out link redirects to /login with no destination | Return to that authorized workspace and filter |
| /research journal | Code uses plain /login for pilot sign-in | Return to the journal when eligible |

Extend the existing destination allowlist with typed, same-origin routes and known filters. Validate membership again after login and after first-time setup. Do not accept arbitrary redirect URLs. Test invalid destinations, unavailable sessions and removed memberships. Preserve paste and password-manager support for the invite code. See [W3C accessible authentication](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html).

Code: frontend/lib/access.ts, lib/server-access.ts, app/dashboard/sample/page.tsx, app/blog/write/page.tsx, app/paper-research.tsx and app/workspaces/[workspace_id]/reviews/page.tsx.

### 4. Medium — market return discards list context

At 390px, opening a source from `/market/collection?q=BTC` and choosing Market feed returned to `/market/collection#BTCUSD`. The anchor worked, but search was gone. The source link also omits sort, filter, saved-only and page state. Carry validated collection parameters on in-app links, restore focus to the originating card and keep standalone shared URLs usable. Test pagination and a changed snapshot where the pair is no longer in the filtered list.

### 5. Medium — navigation and access cues

- The Finance Research+ parent uses aria-current=page on child pages. The institutional article list is also marked current while reading a detail page. Reserve page for exact destinations. Use section styling or location for ancestors. Check the expanded AI Research menu on source pages, where the component passes /research as current.
- A non-entitled beta tester sees a membership requirement at /blog/write and a back link, with no explanation of how beta publishing access is obtained. Offer a real access path if available. Keep this independent of whether a person has a workspace.
- The privacy page says the API tester makes a health request on load. The current client sends a request only on user action. Align the disclosure with the actual destination, optional header and explicit Run action. Check this again after API tester changes.
- Bookmarks, review markers and news reactions use browser storage without a member ID. Explain browser-local scope near actions. Separate private state by account where appropriate. This is a source observation, not evidence of access to another user's server records.

## Research and design rationale

Keep browsing and the demo available without an account, then request identity when a task requires it. Distinguish the public demo, invited beta workspace and paid publishing entitlement. Keep sign-in focused, with related reading secondary. These recommendations draw on [GOV.UK account design](https://design-system.service.gov.uk/patterns/create-accounts/), [WCAG consistent navigation](https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation.html), [link purpose](https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html), [multiple ways to find pages](https://www.w3.org/WAI/WCAG22/Understanding/multiple-ways.html) and [MDN aria-current](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current). These are UX recommendations, not a conformance certification.

## Coverage and limits

Chrome on localhost with the finance pilot enabled and CBT available. The 28 guest and 29 signed-in visits each had one main heading and no observed document-width overflow at 320, 390 and 1440 CSS pixels. Measurements used a brief settling interval. They do not cover every asynchronously expanded state, zoom level or assistive technology.

The [link map](flow-links.csv) groups 1,166 relationships by role, requested page, rendered page, area, target, active marker and coverage. It includes repeated site navigation, observed links and menu links expanded on Overview. Workspace and news identifiers are normalized. External URLs are represented by host. “HTTP 200” means a separate guest request to the destination succeeded, not that every role clicked it. All 66 additional guest destinations returned 200. All 14 tested fragment IDs existed after rendering. One real headline detail opened. Logging out and revisiting Portfolio returned to sign-in.

Not independently verified: all outbound destinations on the 20 observed hosts, live Google sign-in, first-time Google setup, an entitled publisher, an approved community post detail, multi-workspace selection, live AI generation or hosted deployment. No article, decision or trade was submitted. The beta account was signed out. No site code was modified.
