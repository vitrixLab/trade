const samples = "https://github.com/vitrixLab/trade/blob/ab6fc141d3601d1a24ccf1fce9ae1098d32da0f5/examples/";

export type Decision = { outcome: "approved" | "rejected"; reason: string; at: string };
export type Progress = { submittedAt?: string; decision?: Decision };
export type PlanStatus = "draft" | "pending" | Decision["outcome"];
export type QueueFilter = "all" | "pending" | "draft" | "decided";

export type DemoPlan = {
  id: string;
  title: string;
  thesis: string;
  evidence: {
    symbol: string; name: string; observedAt: string; source: string;
    measures: [string, string][];
    fixture: string; record: Record<string, string | number>;
  };
  initial: Progress;
};

export const analyst = "Mara Santos";
export const reviewer = "Leo Reyes";

export const demoPlans: DemoPlan[] = [
  {
    id: "spot-gold", title: "Spot gold quote review",
    thesis: "Check the captured bid and ask before using this snapshot in a paper replay.",
    evidence: {
      fixture: samples + "usgold-paper.sample.json",
      record: {"contract": "USGOLD", "source": "synthetic-paper", "observed_at": "2026-12-04T01:01:59Z", "received_at": "2026-12-04T01:02:00Z", "bid": 3500.99, "ask": 3501.01},
      symbol: "USGOLD", name: "US spot gold", observedAt: "2026-12-04T01:01:59Z",
      source: "Gold paper scenario",
      measures: [["Bid · USD / oz", "$3,500.990"], ["Ask · USD / oz", "$3,501.010"]],
    },
    initial: { submittedAt: "2026-12-04T01:02:00Z" },
  },
  {
    id: "nasdaq-replay", title: "Nasdaq futures replay",
    thesis: "Verify the closing level and volume of the Nasdaq futures bar before adding it to a replay.",
    evidence: {
      fixture: samples + "futures-research.sample.jsonl#L3",
      record: {"symbol": "MNQ", "contract": "MNQZ25", "source": "synthetic-example", "open": 5000, "high": 5002, "low": 4998, "close": 5001, "volume": 100},
      symbol: "MNQ", name: "Micro E-mini Nasdaq-100", observedAt: "2025-12-02T15:03:00Z",
      source: "Futures replay bars",
      measures: [["Close · points", "5,001"], ["Volume · contracts", "100"]],
    },
    initial: {},
  },
  {
    id: "micro-gold", title: "Micro Gold bar check",
    thesis: "Confirm the closing price against the dated bar used in the Micro Gold replay.",
    evidence: {
      fixture: samples + "futures-research.sample.jsonl#L1",
      record: {"symbol": "MGC", "contract": "MGCG26", "source": "synthetic-example", "open": 2000, "high": 2002, "low": 1998, "close": 2001, "volume": 100},
      symbol: "MGC", name: "Micro Gold futures", observedAt: "2025-12-02T15:01:00Z",
      source: "Futures replay bars",
      measures: [["Close · USD / oz", "$2,001"], ["Volume · contracts", "100"]],
    },
    initial: {
      submittedAt: "2025-12-02T15:05:00Z",
      decision: { outcome: "approved", reason: "The closing price and contract match the dated source bar.", at: "2025-12-02T15:12:00Z" },
    },
  },
];

export const statusLabels: Record<PlanStatus, string> = {
  draft: "Draft", pending: "Awaiting review", approved: "Approved", rejected: "Rejected",
};

export function planStatus(progress: Progress): PlanStatus {
  return progress.decision?.outcome ?? (progress.submittedAt ? "pending" : "draft");
}

export function inQueue(filter: QueueFilter, status: PlanStatus) {
  if (filter === "decided") return status === "approved" || status === "rejected";
  return filter === "all" || status === filter;
}

const utc = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  second: "2-digit", timeZone: "UTC",
});
export function formatDemoTime(iso: string) {
  return utc.format(new Date(iso)) + " UTC";
}
