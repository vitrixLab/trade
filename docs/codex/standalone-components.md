# Standalone component plan

Planning only. Preserve the current feed layout, visible workspace review, navigation labels and trading behavior. A standalone component has explicit inputs, scoped presentation and a testable responsibility. It can stay inside its feature directory.

## Delivery order

| Phase | Proposed component | Current location under frontend/app | Responsibility and acceptance |
| --- | --- | --- | --- |
| 1 | ResearchMenu | media-menu.tsx | Move research destinations and active-route logic to research-menu.tsx. Share Dropdown with MediaMenu. Verify one open menu, current links, Escape, Tab and mixed mouse and keyboard use. |
| 1 | SiteFooter | layout.tsx | Own the copyright year and policy links. Mount once in the root layout and verify wrapping at 320px. |
| 2 | PracticeSyncStatus | charts/journal-provider.tsx | Render browser-only, pending, saved, offline and conflict states from props. Call the supplied retry handler. Verify no false synced status and no duplicate retry. |
| 2 | PracticeHistory | charts/practice.tsx | Render completed positions, stored receipts and exact net totals from supplied rows. Verify reload, losses after fees and correct opening and closing IDs. |
| 3 | WorkspaceReview | charts/paper-panel.tsx | Move the existing component into its own file. Keep it visible inside the chart card for applicable roles. Verify guest, member, setup and demo states. |
| 3 | OrderFields, DemoTicket, WorkspaceTicket | charts/ticket.tsx | Extract shared fields first. Separate demo simulation and workspace approval flows. Keep the current Ticket export compatible. Test all four modes, validation, nonfills, zero fees on misses and duplicate submission. |

## Reuse and boundaries

- SiteHeader owns branding and session refresh. SiteNav owns server-side link selection. WorkspaceNav and Dropdown share one active menu. Check pending, public, demo, ungranted and entitled states with the Finance flag on and off.
- Reuse PairPicker, PairChart, ChartFrame, PlotLoading, QuoteFreshness, RelatedRail, PlanEditor and OrderReceipt. Keep third-party embeds and locally rendered history separate.
- JournalProvider retains command IDs, locking, recovery, settlement and outbox behavior. Keep money calculations in the existing domain helpers. UI components receive values and callbacks. They must never create a second transaction on remount.
- Keep one-off branding and buttons inline. Revisit a shared mobile sheet only if two confirmed flows need modal interaction. Preserve current navigation and inline order entry during this work.

## Review and release

Cy implements one phase at a time. Ladi independently reviews permissions and transaction boundaries. Kai gets one small visual check per milestone. Compare screenshots at 320, 390, 768 and 1280px, check keyboard and reduced motion, run the production build and relevant Playwright tests. Use isolated fixtures for member flows and journal writes. Record skipped checks before advancing.
