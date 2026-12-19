export const dashboardSample = {
  edition: "portfolio-usd-demo-2026-11-19",
  date: "2026-11-19",
  title: "Verify the portfolio snapshot",
  summary: "This USD sample uses a fictional holding. Its current market price and value are unknown.",
  sourceStatus: "User-reported",
  reportedHolding: "100 DEMO shares",
  marketValue: "Unknown",
  facts: [
    ["Holding", "100 DEMO shares"],
    ["Average cost per share", "USD 100.00"],
    ["Available cash", "USD 15,000.00"],
    ["Market value", "Unknown"],
  ],
  checklist: [
    {
      title: "Reconcile the reported quantity",
      detail: "Confirm 100 DEMO shares against a dated broker or custodian statement.",
    },
    {
      title: "Attach a dated market price",
      detail: "Market value stays unknown until the price source and observation time are recorded.",
    },
    {
      title: "Confirm cost basis and currency",
      detail: "Record cost basis, currency and FX provenance before using this holding in portfolio analysis.",
    },
  ],
  nextStep: "Reconcile the quantity and cost against a dated broker statement before using the holding in portfolio analysis.",
  source: {
    name: "Sample portfolio snapshot",
    href: "https://github.com/vitrixLab/trade/blob/ab6fc141d3601d1a24ccf1fce9ae1098d32da0f5/examples/portfolio-snapshot.sample.json",
  },
} as const;

export type DashboardSample = typeof dashboardSample;
