# Navigation checks for issue #124

Implementation revision db8a55dab8e28e522809c2ba04259f59f72db47a. Compare with the [original audit](https://github.com/vitrixLab/trade/blob/5f8c6e40d7639cca0bc48d4003654ce661ef6bb3/docs/frontend/micro-navigation-audit.md) and [issue #124](https://github.com/vitrixLab/trade/issues/124).

## Reproduce the main checks

Enable the finance research pilot. From the frontend with the local test environment configured, run `npx playwright test micro-navigation.spec.ts`. The tests use simulated notes and news.

| ID | Exercise | Expected result |
|---|---|---|
| NAV-01 | From page two on Blog and Financial Articles, open an article with Enter, go Back and Forward, with and without Skip to content. | Check URL, page title, heading, list length and keyboard focus at 360 and 1280 CSS pixels. |
| NAV-02 | Switch demo filters, open History and evidence, then return. Discard, submit and reset in separate cases. | Notes and choices follow only the current plan and stage within the tab. Reload clears unsent demo text. Private team decisions use separate state. |
| NAV-03 | Return from filtered articles and paged headlines, then remove a simulated story. | Focus the original link or announce the missing item at the results target. |
| NAV-04 | Compare article titles and parent navigation. | The title identifies the article. Parent navigation indicates the section. |
| NAV-05 | Tab through a blog card. | One destination for photo and headline with separate action buttons. |
| NAV-06 | Use the review, results and search shortcuts and inspect target sizes. | Each shortcut moves focus without adding a fragment history entry. |

## Local observations

All 51 checks in the final Chrome run completed successfully. Two additional fixed-market checks and 40 backend workspace tests ran separately during implementation. A disposable local fixture exercised a member article return and confirmed that private and demo form text stayed separate. No team decision was submitted in the browser.

Chrome at 360 by 780 CSS pixels with axe-core 4.14.1, selected WCAG A and AA tags. The sample used the same 34 route and session combinations as the baseline. Each returned HTTP 200, had one H1 and one main landmark, and had zero reported axe violations and zero document overflow at capture. Dynamic data can change counts. No private identifiers were retained.

The table counts links and buttons with a rendered width or height below 24 CSS pixels. The two remaining instances were TradingView credit links. Check the spacing exception on devices before classifying them. Human checks remain for touch, zoom, assistive technology, team expiry and production data. No accessibility certification or approval is implied.

| Session | Route | Before | After |
|---|---|---:|---:|
| guest | `/` | 5 | 0 |
| guest | `/workspace?status=pending` | 0 | 0 |
| guest | `/research` | 0 | 0 |
| guest | `/market/collection` | 0 | 0 |
| guest | `/market/source` | 0 | 0 |
| guest | `/market/source/btcusd` | 0 | 0 |
| guest | `/evidence` | 1 | 1 |
| guest | `/evidence/btcusd` | 1 | 1 |
| guest | `/evidence/usgold` | 0 | 0 |
| guest | `/evidence/mgc` | 0 | 0 |
| guest | `/evidence/mnq/source` | 0 | 0 |
| guest | `/finance-research-plus` | 0 | 0 |
| guest | `/finance-research-plus/articles?topic=Cuts&page=2` | 0 | 0 |
| guest | `/finance-research-plus/articles/fomc-20240918` | 0 | 0 |
| guest | `/finance-research-plus/global-markets` | 0 | 0 |
| guest | `/news` | 0 | 0 |
| guest | `/blog?page=2` | 0 | 0 |
| guest | `/blog/reading-gold` | 0 | 0 |
| guest | `/blog/community` | 0 | 0 |
| guest | `/blog/write` | 0 | 0 |
| guest | `/api-tester` | 0 | 0 |
| guest | `/accessibility` | 1 | 0 |
| guest | `/privacy` | 1 | 0 |
| guest | `/terms` | 17 | 0 |
| guest | `/login` | 1 | 0 |
| member | `/account` | 0 | 0 |
| member | `/` | 5 | 0 |
| member | `/approvals` | 0 | 0 |
| member | `/approvals/estimate` | 0 | 0 |
| member | `/dashboard` | 0 | 0 |
| member | `/dashboard/sample` | 0 | 0 |
| member | `/dashboard/sample/source` | 0 | 0 |
| member | `/blog/write` | 1 | 0 |
| member | `/research` | 4 | 0 |
| Total | 34 observations | 37 | 2 |
