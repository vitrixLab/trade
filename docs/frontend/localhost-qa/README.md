# Frontend review record · 17 December 2026

## Localhost FE/UI review

The requester reported a visual pass on 17 December 2026. The exact browser, screens and revision of that manual check were not recorded. Codex separately tested the [frontend revision](https://github.com/vitrixLab/trade/commit/894344c4fe89cf528bc160cc013fd0543801d163) and inspected the [desktop gold capture](https://github.com/vitrixLab/trade/blob/a7180748e6d0cc244b30ab7b018327365304cd1c/docs/frontend/localhost-qa/gold.png) and [mobile portfolio capture](https://github.com/vitrixLab/trade/blob/a7180748e6d0cc244b30ab7b018327365304cd1c/docs/frontend/localhost-qa/portfolio.png).

This branch consolidates the [local integration](https://github.com/vitrixLab/trade/commit/77859795fc7c9aef312b962f45f3966050bd0a36), [quick links and guest API tester](https://github.com/vitrixLab/trade/commit/13fe934dfa144b248f6afdb46f5c3d57873f8ead) and [evidence pages](https://github.com/vitrixLab/trade/commit/894344c4fe89cf528bc160cc013fd0543801d163) against [dev](https://github.com/vitrixLab/trade/commit/38e327789fd2428c9e2a5eb686c8dac6b6af011c). Review overlap with [dashboard implementation #83](https://github.com/vitrixLab/trade/pull/83) and [verification plan #84](https://github.com/vitrixLab/trade/pull/84) before merging.

## Progress

- [x] Check [account keyboard shortcuts](https://github.com/vitrixLab/trade/blob/894344c4fe89cf528bc160cc013fd0543801d163/frontend/e2e/account.spec.ts) and the [guest API tester](https://github.com/vitrixLab/trade/blob/894344c4fe89cf528bc160cc013fd0543801d163/frontend/e2e/api-tester.spec.ts) from overview and workspace.
- [x] Review [US spot gold and both futures samples](https://github.com/vitrixLab/trade/blob/894344c4fe89cf528bc160cc013fd0543801d163/frontend/lib/demo-plans.ts) with inline JSON. Keep [15 USD pairs](https://github.com/vitrixLab/trade/blob/894344c4fe89cf528bc160cc013fd0543801d163/frontend/lib/spot-prices.ts) separate. [Browser coverage](https://github.com/vitrixLab/trade/blob/894344c4fe89cf528bc160cc013fd0543801d163/frontend/e2e/evidence.spec.ts) uses mocked BTC and missing ETH quotes. Provider availability remains unverified.
- [x] Replace the dashboard’s external shortcut with a [protected portfolio page](https://github.com/vitrixLab/trade/blob/894344c4fe89cf528bc160cc013fd0543801d163/frontend/app/dashboard/sample/page.tsx). [Dashboard tests](https://github.com/vitrixLab/trade/blob/894344c4fe89cf528bc160cc013fd0543801d163/frontend/e2e/dashboard.spec.ts) cover guest redirection, same-tab navigation and unknown values.
- [x] Run production build, ESLint, TypeScript and 25 Chromium tests locally. All 25 passed in 36.9 seconds.
- [ ] Obtain independent review of the UI, annotations and overlapping branches before merge.

Tracks [frontend work #74](https://github.com/vitrixLab/trade/issues/74), [parent #53](https://github.com/vitrixLab/trade/issues/53) and [agent coordination #51](https://github.com/vitrixLab/trade/issues/51).

## Reproduce the checks

From `frontend` with Node 22.23.4, npm 10.9.9, backend dependencies and Playwright Chromium installed, set `BACKEND_ORIGIN=http://127.0.0.1:18000` for the build. Reserve ports 13000 and 18000 for the [isolated test servers](https://github.com/vitrixLab/trade/blob/894344c4fe89cf528bc160cc013fd0543801d163/frontend/playwright.config.ts).

```sh
npm run build
npm run lint
npx --no-install tsc --noEmit --incremental false
npm run test:integration -- --reporter=list
```

The results above are a local run summary. Raw execution logs are not attached. For the separate visual comparison, open `/evidence/usgold` at 1200 × 900 and expand the JSON. At 390 × 844 sign into the test dashboard and follow Sample portfolio snapshot. Both full-page captures fit the viewport width.

## Annotation pilot

[AAP v1.2.2 field requirements](https://github.com/vitrixLab/trade/blob/d9c7ebf9b3c715240a223ecd7dfb06d2776dfd9b/docs/AAP_V1.2.2.md#7-canonical-annotation-record) guide this pilot under [issue #86](https://github.com/vitrixLab/trade/issues/86) and [PR #87](https://github.com/vitrixLab/trade/pull/87). The draft targets L1 for two observable render claims only. Specification approval, schema publication, validator implementation, protocol test execution and independent conformance assessment remain separate. No approval or conformance decision is recorded.

[FE-LOCALHOST-RENDER-001](annotation.json) links [FE-RENDER-GOLD](https://github.com/vitrixLab/trade/blob/a7180748e6d0cc244b30ab7b018327365304cd1c/docs/frontend/localhost-qa/gold.png) and [FE-RENDER-PORTFOLIO](https://github.com/vitrixLab/trade/blob/a7180748e6d0cc244b30ab7b018327365304cd1c/docs/frontend/localhost-qa/portfolio.png) to the tested revision. Codex visually compared the paper replay label and the unknown market value against the captures. The evidence commit stores the images separately from the implementation. Recheck both views and issue a new revision of the record when the UI changes.

AI disclosure · OpenAI Codex · GPT-6 · Frontend integration, local QA and documentation · 17 December 2026 UTC+8. The requester supplied the visual pass. Codex collected the browser evidence and authored the pilot record.
