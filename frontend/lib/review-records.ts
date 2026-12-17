import "server-only";
import { dashboardSample } from "./dashboard-sample";

const repository = "https://github.com/Hopkins-Talent-Group/trade/blob/dc294ffe157ff68ebed069924a802a59ffefb2da";

export const reviewRecords = [
  {
    section: "AI research",
    path: "/research",
    edition: "research-market-collection-2026-12-01",
    date: "2026-12-01",
    title: "Review collected market data",
    summary: "Check the latest saved gold quote, daily exchange rate, and crypto trades against their source dates.",
    action: "Review observations",
    nextStep: "Gold is quoted per troy ounce. The ECB publishes a daily reference rate, while Binance reports individual trades. Open the collection data to check when each was retrieved.",
    evidenceTitle: "Saved observations",
    facts: [],
    source: { name: "Collection data", href: "/api/market/collection" },
  },
  {
    section: "Transaction plans",
    path: "/approvals",
    edition: "plan-costs-2026-11-29",
    date: "2026-11-29",
    title: "Check the cost of a 100-share order",
    summary: "The baseline strategies use a single share’s price to estimate fees for the whole order.",
    action: "Review cost estimate",
    evidenceTitle: "Illustrative buy order",
    facts: [
      ["Order size", "100 shares"],
      ["Value used for fees", "Price of 1 share"],
      ["Correct fee basis", "Price × 100 shares"],
    ],
    nextStep: "Reconcile fees against price times quantity before comparing the strategies’ net returns.",
    source: {
      name: "Issue remediation plan",
      href: repository + "/docs/ISSUE_REMEDIATION_PLAN.md#week-2--correct-costs-before-measuring-performance",
    },
  },
  {
    section: "Portfolio",
    path: "/dashboard",
    edition: dashboardSample.edition,
    date: dashboardSample.date,
    title: dashboardSample.title,
    summary: dashboardSample.summary,
    action: "Review snapshot",
    evidenceTitle: "Sample portfolio",
    facts: dashboardSample.facts.map(([label, value]) => [label, value]),
    nextStep: dashboardSample.nextStep,
    source: dashboardSample.source,
  },
];

export type ReviewRecord = (typeof reviewRecords)[number];
