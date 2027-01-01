"use client";

import {ChevronDown, Download, ReceiptText} from "lucide-react";
import type {Receipt} from "./order-events";
import {money} from "./practice-math";
import s from "./receipt.module.css";

const outcomes = {
  opened: "Position opened", closed: "Position closed", filled: "Filled",
  unfilled: "Unfilled", draft: "Inactive draft", invalid: "Rejected",
  conflict: "Position conflict",
};

export function OrderReceipt({receipt}: {receipt: Receipt}) {
  const {action, outcome, orderId, positionId, symbol, quantity, price, limit} = receipt;
  const filled = outcome === "opened" || outcome === "closed" || outcome === "filled";
  const sale = action === "ask" || action === "close";
  const stamp = new Date(receipt.at).toISOString();
  const shortId = orderId.slice(0,8).toUpperCase();
  const side = action[0].toUpperCase() + action.slice(1);
  const rows: [string,string][] = [
    ["Quantity", quantity + (symbol === "XAUUSD" ? " troy oz" : " " + symbol.slice(0,-3))],
    ["Example price", "$" + price],
  ];
  if (limit !== null) rows.push([action === "bot" ? "Threshold" : "Limit", "$" + limit]);
  if (filled) {
    const gross = BigInt(receipt.gross);
    const fee = BigInt(receipt.fee);
    rows.push(
      ["Gross", money(gross)],
      ["Fee", money(fee)],
      sale ? ["Proceeds", money(gross-fee)] : ["Total cost", money(gross+fee)],
    );
    if (outcome === "closed" && receipt.net !== null) {
      rows.push(["Trade net after both fees", money(BigInt(receipt.net))]);
    }
  } else {
    rows.push(["Execution", "No fill or fee"]);
  }
  rows.push(["Order ID", orderId]);
  if (positionId && positionId !== orderId) rows.push(["Opening order ID", positionId]);
  const text = [
    "Paper trading receipt · Simulation", stamp, symbol + " · " + side, outcomes[outcome],
    ...rows.map(([label,value]) => label + "  " + value),
  ].join("\n");

  return <details className={"trade-scallops " + s.receipt}>
    <summary>
      <span className={s.title}>
        <ReceiptText aria-hidden="true" size={16}/>
        Receipt #{shortId}
        <ChevronDown className={s.arrow} aria-hidden="true" size={16}/>
      </span>
      <span>Simulation · {symbol} · {side}</span>
      <strong>{outcomes[outcome]}</strong>
      <time dateTime={stamp}>{stamp.slice(0,19).replace("T"," ")} UTC</time>
    </summary>
    <dl>
      {rows.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    <a href={"data:text/plain;charset=utf-8,"+encodeURIComponent(text)}
      download={"paper-"+orderId+".txt"} aria-label={"Download receipt #"+shortId}>
      <Download aria-hidden="true" size={15}/> Download receipt
    </a>
  </details>;
}
