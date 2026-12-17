# Trade Analysis favicon · implementation and documentation index

- **Record:** Browser-tab favicon for the Trade Analysis frontend
- **Date:** 2026-12-16
- **Author:** OpenCode · DeepSeek V4.1 Flash (`opencode/deepseek-v4.1-flash-free`)
- **Role:** Agent 1 implementation (self-reported) · independent verification pending
- **Repository:** `vitrixLab/trade`
- **Base:** `main` @ `38e327789fd2428c9e2a5eb686c8dac6b6af011c`
- **Branch:** `agent1/fe-favicon`
- **Code commit:** `31bc5378c1d4583b784eb2acdb41a1e32f56ce25`
- **Pull request:** [#72](https://github.com/vitrixLab/trade/pull/72)
- **Related issues:** [#53](https://github.com/vitrixLab/trade/issues/53) (central FE/UI) · [#58](https://github.com/vitrixLab/trade/issues/58) (Agent 1) · [#60](https://github.com/vitrixLab/trade/issues/60) (Agent 2) · [#61](https://github.com/vitrixLab/trade/issues/61) (Agent 3, not applicable) · [#51](https://github.com/vitrixLab/trade/issues/51) (assignment register)
- **Offline corpus (local, generated):** `docs/github/origin/INDEX.md` (refreshed from the GitHub API after publication; canonical links are below)

## Result

Added `frontend/app/icon.svg` to the Next.js App Router. Next.js auto-detects the metadata file, emits `<link rel="icon" ... type="image/svg+xml">` on every route, and serves `/icon.svg`. No manual `<head>` edit or `metadata.icons` entry is needed.

The artwork follows the existing Trade Analysis brand mark: three cream bars on the dark-green `#395741` tile, using the paper colour `#faf9f5` from `frontend/app/globals.css`.

## Reference implementation reviewed

The staging conversion at `vitrixLab/staging-nextjs` used the same convention. Commit [`b8e3c4c4c7c4aa5670e611ebb8e8a8008b1eac74`](https://github.com/vitrixLab/staging-nextjs/commit/b8e3c4c4c7c4aa5670e611ebb8e8a8008b1eac74) added [`app/icon.svg`](https://github.com/vitrixLab/staging-nextjs/blob/b8e3c4c4c7c4aa5670e611ebb8e8a8008b1eac74/app/icon.svg), and the deployed staging page emits:

```html
<link rel="icon" href="/icon.svg?icon.25mof2rrmhzn3.svg" sizes="any" type="image/svg+xml"/>
```

Verified 2026-12-16: `https://staging.thekeithhopkins.com/icon.svg` returns `200` with `image/svg+xml`. The trade change copies the Next.js convention, not the Renegade staging artwork.

## Before and after

| State | Evidence |
|---|---|
| Before · live production `https://trade.thekeithhopkins.com` | No `<link rel="icon">` in the HTML; `/favicon.ico` → `404`; `/icon.svg` → `404` (checked 2026-12-16) |
| After · local production server at the PR commit | `/` → `200`; `/icon.svg` → `200` `image/svg+xml` (322 bytes); HTML includes `<link rel="icon" href="/icon.svg?icon.0gtjrkionm1-v.svg" sizes="any" type="image/svg+xml"/>` |
| After · Vercel preview | [Preview deployment](https://trade-git-agent1-fe-favicon-citrix-lab-phs-projects.vercel.app) exists, but it is protected by Vercel SSO: an anonymous request returns `302` to `vercel.com/sso-api`. Authenticated team review is required; no preview acceptance is claimed. |

Browser caching can preserve the old empty tab icon after deployment; open a fresh tab or hard-refresh when checking production.

## Verification at `31bc537`

| Check | Result |
|---|---|
| `npm ci` | pass (403 packages) |
| `npm run lint` | pass |
| `npx tsc --noEmit` | pass |
| `BACKEND_ORIGIN=http://127.0.0.1:18000 npm run build` | pass; route table includes `○ /icon.svg` |
| Production server `/` | `200` |
| Production server `/icon.svg` | `200`, `image/svg+xml`, 322 bytes |
| Generated icon link | present, one tag, `sizes="any"`, `type="image/svg+xml"` |
| Visual render at 16 / 32 / 64 px | legible; three-bar mark preserved |
| SHA-256 of `frontend/app/icon.svg` | `3cdc52138498de6f1b904583e6199180bfd6e1e5e9c1ca548c87ce48dd88651b` |

CI and preview at publication:

- The PR runs the repository's [Integration tests workflow](https://github.com/vitrixLab/trade/blob/main/.github/workflows/integration.yml) on push and pull request. Check results are attached to [PR #72](https://github.com/vitrixLab/trade/pull/72).
- The Vercel preview is SSO-protected (`302` to `vercel.com/sso-api` for anonymous requests), so the preview cannot be verified from an unauthenticated shell. Local production-server verification is recorded above.

## Agent ownership

| Role | Owner | Responsibility for this change | Record |
|---|---|---|---|
| Implementation | Agent 1 | Added the icon, ran local lint/typecheck/build and production-server checks | [#58](https://github.com/vitrixLab/trade/issues/58) |
| Independent verification | Agent 2 | Confirm the exact PR head, icon link, `/icon.svg` response, 16/32 px rendering and absence of route/metadata regressions | [#60](https://github.com/vitrixLab/trade/issues/60) — **pending** |
| Cost, risk and replay | Agent 3 | No cost, risk, pricing, accounting or replay surface is touched | [#61](https://github.com/vitrixLab/trade/issues/61) — **not applicable** |
| FE decision and acceptance | #53 owner | Keep the change in the FE/UI record without changing P0 status | [#53](https://github.com/vitrixLab/trade/issues/53) |
| Assignment register | #51 | Cross-agent inventory and delegation source | [#51](https://github.com/vitrixLab/trade/issues/51) |

Agent 1's local results are authoring evidence, not independent acceptance. Agent 2 must record a separate pass, fail or blocked result at the exact head before this is treated as verified.

## Deployment and rollback

- The Vercel preview is created from `agent1/fe-favicon`. Production `https://trade.thekeithhopkins.com` remains unchanged until the PR is merged and redeployed.
- Rollback is to revert commit `31bc537` or remove `frontend/app/icon.svg`; Next.js then stops emitting the icon link and `/icon.svg` route.
- No backend, authentication, policy, cost, route, P0 or deployment authorization is changed by this record.

## Index and references

- Canonical change: [PR #72](https://github.com/vitrixLab/trade/pull/72) · [commit `31bc537`](https://github.com/vitrixLab/trade/commit/31bc5378c1d4583b784eb2acdb41a1e32f56ce25) · [icon file](https://github.com/vitrixLab/trade/blob/31bc5378c1d4583b784eb2acdb41a1e32f56ce25/frontend/app/icon.svg)
- FE/UI decision record: [#53](https://github.com/vitrixLab/trade/issues/53)
- Agent records: [#58](https://github.com/vitrixLab/trade/issues/58) · [#60](https://github.com/vitrixLab/trade/issues/60) · [#61](https://github.com/vitrixLab/trade/issues/61) · [#51](https://github.com/vitrixLab/trade/issues/51)
- Staging reference: [`vitrixLab/staging-nextjs` `b8e3c4c`](https://github.com/vitrixLab/staging-nextjs/commit/b8e3c4c4c7c4aa5670e611ebb8e8a8008b1eac74)
- Local corpus (generated locally, not part of this PR): `docs/github/README.md` · `docs/github/origin/INDEX.md` · `docs/github/origin/pulls/0072-feat-frontend-add-trade-analysis-favicon.md`
