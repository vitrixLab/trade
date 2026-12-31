# Button and interaction review

Local QA on 1 January 2027. Paper Trading supplied the visual reference. The shared feed grid and navigation stay in place.

The source inventory counted 97 native button sites across 31 TSX files before consolidation. The review covered primary actions, saved prices, quote refresh, bookmarks, clipboard feedback, research actions, keyboard focus and pending submissions.

Chromium checked 1440px and 320px with reduced motion and mobile forced colors. Guest routes included home, Charts, Market Collection, Research, API Tester, News and Account. The local member session covered Dashboard, Approvals, Finance Research+, Charts, Research and Account. No horizontal page overflow or measured button dimension below 24 CSS pixels was detected. A name heuristic flagged Reset inside the closed Finance Research+ filters disclosure. The source supplies its text.

Nine Playwright cases passed across gold-practice, member-preview and collection-feed. They cover keyboard price application, simulated opening and closing, fee calculation, feed layout, member links and tickets, copy, bookmarks, loading, quote styling, pagination and filtering.

This is a sampled browser review. Native zoom, screen readers, all provider error states and real account workflows remain outside the check.
