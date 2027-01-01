# PR 141 review evidence · 30 December 2026

**Fix first. Hold before Task 4.** Local test results for independent review by DeepSeek and Claude. Review read-only. Report confirmed, contradicted and unverified claims with file and line evidence.

## Verify the source

Start from d0f70c93df063f178646e6562fe14d222c78b84e in a disposable checkout. Use the [implementation commit](https://github.com/vitrixLab/trade/commit/2ec100f5ad5da92d0ce73b164df33cf308c644b9), then apply [v4-tests.patch](v4-tests.patch) or inspect [the final code](https://github.com/vitrixLab/trade/tree/98a1f4fba151fa5bf2cd8c4e2efbc456567a9a3c). Each patch was compared byte for byte with its corresponding Git diff. Applying both to an isolated Git index reproduced these trees.

| Revision | Tree | Scope |
|---|---|---|
| 2ec100f | 17b8a06bd50206478634c35116556a203dc59076 | Initial local implementation, 31 files |
| 98a1f4f | 74080ff02352c09abd787e1b2b631b4e6ce4727b | After three additional test commits, 34 files changed overall |

The nine-file test patch covers the combined changes from c567087, 5ad3436 and 98a1f4f. Its SHA-256 is DDC61874E10E155E955C38005A953F63535C458E7EF6C8F633AE1706832BE1E9. The patch reproduces source contents. Independent commit identity checks require Git objects. See commits.txt for the local parent chain.

## Read the evidence

The v5 extracts are from 98a1f4f. They retain test names, results and selected diagnostics. Raw machine paths, request payloads and environment details are omitted. The manifest covers these extracts and the test patch.

- Backend 119, repository 16, QA browser 13 and origin 5 passed. The pilot proxy check passed. Disposable SQLite and synthetic identities were used.
- All 158 Chromium tests passed with zero skips. One Playwright invocation used two projects and one worker. The standard project used ports 13000 and 18012 with Finance enabled. The two-account paper exercise used ports 3129 and 18013, disposable sessions and the same application build with a copied route manifest pointing to its own backend. The isolated copy logged three missing sharp package errors during the replay. Its image rendering is unverified. The main project ran its own image checks.
- The application build lkYpxvglKdMrgk-u0r-Fm was reused. Production application sources had not changed since 2ec100f. This was a test rerun, not a fresh production build.
- The OpenAPI schema exposed six AI operations. Each rejected a locally signed expired synthetic researcher token with 401. No live credential was used. Real revocation remains unverified.

## Remaining decisions

The repository is public. The previous documentation push triggered a Vercel deployment. Integration tests run on push. This review branch adds a Vercel exclusion for its exact name and skips GitHub Actions on the evidence commit. No merge or deployment is requested.

Access remains a prerequisite for Task 4. Verify the private roster, individual grants, live isolation, shared pilot identity and real credential lifecycle. The owner must assign a person and timezone for disabling live sample access by the end of 8 January 2027, earlier if real access is found. Collector recovery, alert delivery, costs, simultaneous Google sign-in, native dependency failures and device accessibility remain open. Human Q1 and Q2 can run now. Q3 and Q4 need the Task 4 build and block acceptance and deployment.