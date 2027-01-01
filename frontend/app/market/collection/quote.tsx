"use client";

import Image from "next/image";
import { useState } from "react";
import type { Series } from "@/lib/collection";
import { minuteChange, MinuteChange } from "../../market-collection";
import styles from "./feed.module.css";
import { QuoteFreshness } from "../../quote-freshness";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 8,
});
const pnlUsd = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 8, signDisplay: "exceptZero",
});
const icons: Record<string, string> = { XAUUSD: "Au", BTCUSD: "₿", ETHUSD: "Ξ", EURUSD: "€" };

export function PairLogo({symbol}: {symbol:Series["symbol"]}) {
  const [failed,setFailed] = useState(false);
  const base = symbol.slice(0,-3);
  if (failed || symbol === "XAUUSD" || symbol === "EURUSD") {
    return <span aria-hidden="true" className={styles.avatar} data-symbol={symbol}>{icons[symbol] ?? base}</span>;
  }
  return <Image src={`/coins/${base.toLowerCase()}.png`} width={46} height={46} alt=""
    className={styles.logo} onError={()=>setFailed(true)}/>;
}

export function movementFor(row: Series) {
  const change = minuteChange(row) ?? 0;
  return change > 0 ? "gain" : change < 0 ? "loss" : undefined;
}

export function Quote({row}: {row:Series}) {
  const { observation, unit } = row;
  const delta = minuteChange(row) === null ? null : Number(observation?.value) - Number(row.minuteBaseline);
  return (
    <div className={styles.quote}>
      <div className="text-sm">{row.lastAttempt?.status === "cached" ? "Last closed minute" : observation ? "Last saved value" : "No saved value"}</div>
      <div className={styles.price}>
        <p>{observation ? usd.format(Number(observation.value)) : "Unavailable"}</p>
        {delta !== null && <div className={styles.pnl}>
          <span><small>1m P&amp;L / unit</small> {pnlUsd.format(delta)}</span>
          <MinuteChange row={row} plain/>
        </div>}
      </div>
      <QuoteFreshness row={row}/>
      <div className="text-sm">{unit}</div>
    </div>
  );
}
