# Frontend page QA

Run the production build and the Playwright integration suite against the disposable API. Review the paths below at 320, 768 and 1200 CSS pixels. Check the keyboard order, visible focus, page heading and horizontal overflow. Repeat key actions with reduced motion, forced colors and enlarged text. Use sample accounts and fictional content only.

| Page | Task and expected result |
| --- | --- |
| / | Skip to content, reach each quote and provider link, and refresh prices. Quotes and sources have separate touch targets. |
| /research | Retry a failed collection. When storage is blocked the review control explains the tab-only scope. |
| /approvals | Sign in, review an illustrative cost and open the team demo. The personal marker stays separate from a team decision. |
| /api-tester | Retry with Enter. Focus stays on the request control. A long response header wraps and the response body is keyboard scrollable. |
| /market/collection | Save and filter a pair, then remove the focused bookmark. Focus returns to Saved. Copy link announces a result. |
| /market/source/xauusd | Confirm the pair in the page title and open its chart from the saved observation. |
| /evidence | Switch pairs and intervals, inspect the chart with arrows, and open a paused data table. |
| /evidence/usgold and /evidence/eurusd | Read the fixed replay price without splitting digits. Bypass the external chart with the keyboard. |
| /news | Retry offline, like or save an article, reload and paginate. Confirm the current page and publisher. |
| /blog | Follow an article from the second page and return to the same page. |
| /blog/reading-gold | Check the publisher, image description, source link and article-specific actions. |
| /blog/community | Check empty, offline and published states. Verify retry and pagination when available. |
| /blog/community/[id] | Open a published fixture while signed out. Confirm its title, contributor label and public link. |
| /blog/write | Verify guest and expired access. With a paid test account, check field limits, focus after validation, and draft retention after failure. |
| /login | Use keyboard sign-in and recover from invalid credentials. |
| /account | Check password manager hints and workspace-specific review links. |
| /dashboard | Confirm sample provenance, review scope and the clear-marker hint. |
| /dashboard/sample | Check value labels at phone width and return to the protected dashboard. |
| /workspace | Check note limits, required reason, reviewer decision and plan history. |
| /workspaces/[workspace_id]/reviews | Navigate pending and decided plans, check current status, UTC evidence dates and external-link warnings. |
| /privacy | Open from the footer, check current notice and return focus to the heading. |
| /terms | Follow the notice links by keyboard and check reading width. |
| /accessibility | Check chart instructions, report guidance and return-to-top focus. |

Automated checks cover rendered application content. Separately test screen-reader announcements, mobile touch behavior and embedded third-party controls on real devices. Record the URL, viewport, account state, expected behavior and observed result for each issue. Never include live credentials or financial details in reports.
