# PR #91 → PR #88 Commit Inventory

**Document ID:** TRADE-PR91-PR88-IMPORT-001  
**Version:** 1.2  
**Recorded:** 2026-12-17  
**Source:** [PR #91 — Micro UI motion and progressive loading](https://github.com/vitrixLab/trade/pull/91)  
**Destination:** [PR #88 — Frontend QA](https://github.com/vitrixLab/trade/pull/88)  
**Destination branch:** `qa/fe-localhost-eye-test`

## Import method

The eleven implementation commits are represented on the QA branch as eleven new, sequential, single-parent commits, preserving the pre-existing QA history. The replay is cherry-pick-equivalent patch application; replayed commits have new SHAs because they are based on the QA branch history.

The original QA work was retained, including the market-source route and E2E changes. The first imported implementation commit was based on the previously recorded QA baseline `7ebf892c79edfc0c4212dc9bb0ff5946d3349340`.

## Commit mapping

| # | PR #91 source commit | Source message | PR #88 / QA replay commit |
|---:|---|---|---|
| 1 | `eaa5128cd07570c15082fbdeac0c1ca2ed10d00b` | feat(ui): add accessible motion and depth system | `0e1a7856b2109c4cadf26b44b464e03314d3be74` |
| 2 | `427ce93d28cc2be5b1c1aa551c7d2f81ea9456ae` | feat(ui): add responsive route loading skeleton | `5401774c73d9329b140808be8e1ca90d5a923e3a` |
| 3 | `239bcc5d147bb5b0d27090e0b41a4ae5b4fc9f2c` | feat(ui): show market price skeleton states | `8c8c0b7d4bbadec9e532d3af5d13a145ccbcced5` |
| 4 | `1db52414c00670978d1571bb729dfc06047859b7` | feat(ui): add market collection loading skeleton | `39c2a2ad640b81e09eb42706e653aad1a19eb9bf` |
| 5 | `6464c0948a78057d2ed10fc635d1433908ccff17` | feat(ui): refine loading feedback and layered card lighting | `db94dd88cd61758b22785c974d937502b8a3d912` |
| 6 | `3129de3ded5e77cd65709868e42d2743c303bf5c` | feat(ui): add reusable micro-UI feedback patterns | `ebc87e82165e2fc120ceb212eff84f5d1872c86a` |
| 7 | `73e4c69473dabc8b1a93febaa2c4d47323196039` | fix(ui): keep all entrance motion within restraint limits | `74e8c7fa94ac721673bd5ae298de657ebb48ba57` |
| 8 | `5206ee4c4a29c9328a184a7a52afc29567eb8aab` | Keep workspace navigation visible during skeleton loading | `87b1283dbf1acad7cc469391b108fd175b49d471` |
| 9 | `6000d36c03781644be5c0ac2cba41e8c3e191af9` | feat(ui): add page-shaped skeleton loading states across routes | `753f0f128ef280a199bd4e73967de23c6646072d` |
| 10 | `1d5160eb5142945822f8c969dd1c6395664e8efc` | feat(ui): render page labels before pending data skeletons | `7d35b4ad95fcb12a8db9ee042b85837c99d605bd` |
| 11 | `ee7533a8429d2edb3c1f7f545690e9a3dcd2f1c4` | feat(ui): stream market source sections independently | `4b1785009def56a0d0dde132fb69b390761ea0dd` |

## Scope carried into QA

- Shared motion, focus, hover-depth, reduced-motion, and restrained skeleton shimmer.
- Page-shaped loading layouts and real page titles, section headings, field labels, and control labels.
- Skeleton placeholders reserved for genuinely pending data, not known interface copy.
- Independent server-rendered loading boundaries on market-source detail pages: saved observation data and latest crypto trade data resolve separately under React Suspense.
- The market-source page shell (navigation, pair title, and chart link) is rendered outside those data boundaries; a slow provider does not hold the other section behind it.
- Existing client-side market prices and collection fetching continue to reveal their own data when ready.

## Architecture boundary

This applies the Facebook/Meta-inspired principles of shell-first rendering, meaningful content priority, and progressive delivery using the repository's existing Next.js App Router and React Suspense. It does **not** add Relay, GraphQL, or claim Facebook's internal infrastructure has been reproduced. The independent server streaming pattern is currently applied to the market-source detail route and can be extended to other independently fetched page sections where appropriate.

## Verification and limits

- The source and QA refs were advanced with expected-head checks and non-force fast-forward updates.
- The eleven replay commits are sequential and each has the preceding QA/replay commit as its sole parent.
- Commit mapping verifies repository history and patch placement; it does not prove a successful build, browser visual regression, accessibility audit, or deployed-runtime acceptance.
- CI must be checked on the new PR #88 head after GitHub Actions evaluates it.

**Final QA head after implementation replay:** `4b1785009def56a0d0dde132fb69b390761ea0dd`  
**Source implementation head before inventory update:** `ee7533a8429d2edb3c1f7f545690e9a3dcd2f1c4`
