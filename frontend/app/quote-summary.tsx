import type { MarketSnapshot } from "@/lib/analysis-market";
import { money } from "@/lib/paper-scenario";
import styles from "./paper-research.module.css";

export function QuoteSummary({ data }: { data: MarketSnapshot }) {
  const range = "range" in data ? data.range : null;
  return <div className={`${styles.preview} trade-scallops`}>
    <div>{data.symbol.slice(0, -3)}/USD · {data.source}
      <strong>{money(data.price)}</strong>
      <small>As of {data.observedAt}</small>
      {range ? <>
        <p>24 closed hours · Low {money(range.low)} · High {money(range.high)}</p>
        <small>Price is {data.price > range.high ? "above" : data.price < range.low ? "below" : "inside"} the previous range. These extremes are potential support and resistance.</small>
      </> : <small>One observation cannot establish support, resistance or trend.</small>}
    </div>
  </div>;
}
