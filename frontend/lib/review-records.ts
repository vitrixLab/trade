import "server-only";
import { dashboardSample } from "./dashboard-sample";

const repository = "https://github.com/vitrixLab/trade/blob/main";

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
    edition: "plan-costs-usd-synthetic-v1",
    date: "2026-12-16",
    title: "Check the cost of a 100-share order",
    summary: "Review the estimated spread and slippage on a simulated USD order.",
    action: "Review cost estimate",
    evidenceTitle: "Illustrative buy order",
    facts: [
      ["Order size", "100 shares × USD 100.00"],
      ["Order value", "USD 10,000.00"],
      ["Estimated cost", "USD 7.00"],
    ],
    nextStep: "Check broker commissions, exchange fees and taxes separately before comparing net returns.",
    source: {
      name: "How the estimate works",
      href: repository + "/docs/audit/usd-currency.md",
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
