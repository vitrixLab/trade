export const dashboardSample = {
  edition: "portfolio-snapshot-2026-11-19",
  date: "2026-11-19",
  title: "Verify the portfolio snapshot",
  summary: "The sample portfolio records a user-reported holding. Its market price and value are unknown.",
  sourceStatus: "User-reported",
  reportedHolding: "1,000 MER shares",
  marketValue: "Unknown",
  facts: [
    ["Reported holding", "1,000 MER shares"],
    ["Market value", "Unknown"],
    ["Source status", "User-reported"],
  ],
  checklist: [
    {
      title: "Reconcile the reported quantity",
      detail: "Confirm 1,000 MER shares against a dated broker or custodian statement.",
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
    href: "https://github.com/Hopkins-Talent-Group/trade/blob/dc294ffe157ff68ebed069924a802a59ffefb2da/examples/portfolio-snapshot.sample.json",
  },
} as const;

export type DashboardSample = typeof dashboardSample;
