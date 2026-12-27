# Review thread dispositions

**27 December 2026 UTC · All ten threads remained unresolved in GitHub at capture.** The [decision register](threads.csv) preserves the review URLs, source priorities, exact revisions and proposed actions. The following additional checks supplement A16–A18. No thread was resolved, no review was submitted and no product code was changed.

## Legacy tests

From a checkout with the pinned Git objects and Python JSON Schema dependencies installed, run `python -B docs/audit/swarm-2026-12-26/batch6/legacy.py .`. The [script](legacy.py) reads named Git objects, then executes the selected historical code on synthetic inputs in a temporary directory. Use a disposable environment. The comparison ran on Windows with Python 3.12.5.

| Thread | Observed result and scope |
|---|---|
| [#28](https://github.com/vitrixLab/trade/pull/28#discussion_r4942859817) | Relative to 100, costs of 80 and 120 printed −20% and +20% under savings. [#109](https://github.com/vitrixLab/trade/blob/2dcbb7fc010d3af1848052c0fe88d1ed9cb55100/simulations/token-savings/analyze.py#L95) uses the same Git blob, `99237e74a6b26c6d071d75abb49c872c767b5fe6`. Confirm which baseline and sign the product should display before adoption. |
| [#35](https://github.com/vitrixLab/trade/pull/35#discussion_r4882278146) | [The reviewed tip](https://github.com/vitrixLab/trade/blob/d794ddf5e072542556b07e84a89b5da24452da9e/backend/tests/test_sample_fixtures.py#L30-L44) skips missing schema IDs. All three tests passed with its ten schemas, including the ID-less USGOLD entry. All three passed again after adding another ID-less schema. QA lacks the suite. Its separate research sample failed validation in [A16-04](a16/README.md). |
| [#59](https://github.com/vitrixLab/trade/pull/59#discussion_r4924446934) | See [A14](../batch5/a14/README.md) for mocked credential rejection and key-service failure. Preserve the QA response distinction and recheck the incoming branch. |
| [#78 admission](https://github.com/vitrixLab/trade/pull/78#discussion_r4941634894) and [stage gate](https://github.com/vitrixLab/trade/pull/78#discussion_r4941634901) | [#85](https://github.com/vitrixLab/trade/blob/65808b784ede8fcf1a3b1127e0a096e1e5336431/tools/research_portfolio_simulation.py) classified six injected cases correctly. With a 0.5 leverage ceiling it returned BLOCKED after two stages. QA lacks this runner. Keep the successor evidence attached to the two historical occurrences. |
| [#87](https://github.com/vitrixLab/trade/pull/87#discussion_r4956521075) | [Draft 10](https://github.com/vitrixLab/trade/blob/8bc560acf07b0ac91001c1123a5e84d6ffadec45/docs/AAP_V1.2.2.md#L459) defines the two negative cases. The [QA copy](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/AAP_V1.2.2.md#L415) predates them. The evidence is textual. Executable conformance remains pending. |

## Two #88 browser checks

Built [PR #88](https://github.com/vitrixLab/trade/commit/1df499f15623bf7a26c00d9bbcf053cf817f9bbc) and [QA v2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285) separately with the same frontend lock, Next 16.4.6, Node 22.23.4, webpack and Chromium at 360 × 780. The coordinator used the same fixture for each build. Intercept the collection endpoint with four last trades of 100, successful retrieval status and minute baselines of null, 100, 99 and 101. Stub other APIs as unavailable. Save BTCUSD, reload, visit `/market/collection?saved=1` directly and return to the feed URL. Inspect article IDs, class lists, computed background images, pressed state, page errors and hydration console warnings. Flat and absent baselines omit the movement attribute, so select articles by ID.

| Observation | PR #88 | QA v2 |
|---|---|---|
| [Bookmark hydration](https://github.com/vitrixLab/trade/pull/88#discussion_r4957830867) | Saved button pressed, 4 → 1 → 4 articles, no hydration errors | Same result |
| [Texture on no baseline and unchanged](https://github.com/vitrixLab/trade/pull/88#discussion_r4991934270) | Both lack class and image | Both have class and image |
| Texture on gain and loss | Both have class and image | Both have class and image |

The server-rendered state may differ with a populated initial feed. Keep that case open. These comparisons are separate from the [three coordinator observations](../batch3/README.md) and the browser suite counts.

## Governance and CI

- [#133](https://github.com/vitrixLab/trade/pull/133#discussion_r5056964906) still includes closure wording. Use a non-closing reference to #132 until the recovery criteria are reviewed.
- [#136](https://github.com/vitrixLab/trade/pull/136#discussion_r5057157068) now has a checked branch-to-record mapping and repeated reverse-reference controls. [A18](a18/README.md) distinguishes the two implementations.
- The [six failing preview contexts](hosting.csv) belonged to three open PRs. The [33 historical failures](historical-checks.csv) belonged to 17 merged or closed PRs. A rollup may retain earlier runs. Inspect each run's own SHA before attributing a regression. No hosted preview was redeployed.
- [#134](https://github.com/vitrixLab/trade/commit/a1232f28e1d20d19feb52d4367011f235f564125) is merged. The pair-analysis and paper-trades handlers plus the market-analysis and paper-research components matched QA byte for byte in Git. [A11](../batch4/a11/README.md), the [browser replay](../batch3/README.md) and [A16](a16/README.md) cover pair changes, mocked request counts, reuse, failure and retained history. Keep simulation cold-cache concurrency separate from confirmed market actions.
