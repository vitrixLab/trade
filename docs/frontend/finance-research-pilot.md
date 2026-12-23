# Finance Research+ local pilot

[Issue 105](https://github.com/vitrixLab/trade/issues/105) · [Draft PR 106](https://github.com/vitrixLab/trade/pull/106) · [Pilot acceptance review](https://github.com/vitrixLab/trade/pull/106#issuecomment-7812574664)

## Run locally

Use the normal frontend setup with BACKEND_ORIGIN pointing to the local API. Set FINANCE_RESEARCH_PILOT=1 in the shell running Next.js and the Playwright tests. Bind the server to 127.0.0.1. The pilot is public to anyone who can reach that server. Remove the variable and restart to hide navigation and return 404 on the research routes. Keep the flag off in hosted environments pending access and rights decisions.

Run the following from frontend with the backend test dependencies available on PATH and Playwright Chromium installed.

```powershell
$env:BACKEND_ORIGIN="http://127.0.0.1:18000"
$env:FINANCE_RESEARCH_PILOT="1"
npm.cmd run build
npm.cmd run test:integration -- e2e/finance-research.spec.ts
```

## Reproduce the pilot

- Open /finance-research-plus and choose 12 April 2025. The simulated UK rate is 4.25%. Move to 15 April to see the revised 4.00%. The cutoff uses both publication and receipt timestamps through the end of the selected UTC day.
- Filter to Canada. February is missing and March has no valid preceding level for a move. The export leaves unknown cells empty. CSV values use integer basis points and include fixture IDs, timestamps and revisions.
- The two simulated policy rates compare lower bounds. Both target endpoints appear in the history table. Comparisons between different asset classes omit the spread.
- Open /finance-research-plus/articles, search by month or institution and follow the historical source link. The three summaries are AI-assisted examples awaiting editorial review. The publication queue is a static fixture keyed by ID. It does not accept submissions or ingest feeds.

## Coverage and limits

The local scenarios cover US and UK policy decisions and a Canadian two-year yield. All figures are simulated. Only synthetic series are available for CSV export. The sample articles point to the [September 2024](https://www.federalreserve.gov/newsevents/pressreleases/monetary20240918a.htm), [November 2024](https://www.federalreserve.gov/newsevents/pressreleases/monetary20241107a.htm) and [January 2025](https://www.federalreserve.gov/newsevents/pressreleases/monetary20250129a.htm) Federal Reserve statements. No article full text is mirrored.

This pilot exercises client-side selection over public fixtures. It cannot enforce historical or licensed-data access against a client inspecting the sample records. Before connecting real data, implement authorized adapters, server-side entitlement checks, a migration-backed revision store and reviewed publication workflow. Provider permissions, outreach, pricing, and release approval remain open. Blog membership has no bearing on the pilot.

_AI-Tool: OpenAI Codex · AI-Model: GPT-6 · Role: local implementation and verification · Generated: 2026-12-18 · Scope: fixture pilot only._
