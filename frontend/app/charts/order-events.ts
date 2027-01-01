import {chartPairs} from "../../lib/chart-data";
import {fill, units} from "./practice-math";

export type Action = "open" | "close" | "buy" | "bid" | "ask" | "bot";
export type Intent = {
  orderId: string;
  action: Action;
  symbol: string;
  quantity: string;
  price: string;
  limit: string | null;
  positionId: string | null;
  at: number;
};

// Amounts are integer cents serialized as strings. Only a close realizes P&L.
export type Receipt = Intent & {
  outcome: "opened" | "closed" | "filled" | "unfilled" | "draft" | "invalid" | "conflict";
  gross: string;
  fee: string;
  net: string | null;
};

export function calculate(intent: Intent, open: Receipt | null): Receipt {
  const {action, orderId, positionId, symbol, quantity, price, limit} = intent;
  const noFill = (outcome: "invalid" | "conflict" | "draft" | "unfilled"): Receipt =>
    ({...intent, outcome, gross: "0", fee: "0", net: null});

  if (typeof orderId !== "string" || !orderId || !Number.isSafeInteger(intent.at) ||
      !chartPairs.some(pair => pair.symbol === symbol) ||
      typeof price !== "string" || typeof quantity !== "string") return noFill("invalid");

  const trade = fill(price, quantity);
  if (action === "close" ? !trade.minimum : !trade.valid) return noFill("invalid");
  const amounts = {gross: String(trade.gross), fee: String(trade.fee)};

  if (action === "open") {
    if (positionId !== orderId || limit !== null) return noFill("invalid");
    if (open) return noFill("conflict");
    return {...intent, ...amounts, outcome: "opened", net: null};
  }

  if (action === "close") {
    if (limit !== null || !positionId || positionId === orderId) return noFill("invalid");
    if (!open || open.action !== "open" || open.outcome !== "opened" ||
        open.orderId !== positionId || open.positionId !== positionId ||
        open.symbol !== symbol || units(open.quantity) !== units(quantity)) return noFill("conflict");
    const entry = fill(open.price, open.quantity);
    if (!entry.valid || String(entry.gross) !== open.gross || String(entry.fee) !== open.fee)
      return noFill("conflict");
    return {...intent, ...amounts, outcome: "closed", net: String(trade.proceeds - entry.cost)};
  }

  // Demo tickets are independent examples and never change an open position.
  if (positionId !== null) return noFill("invalid");
  if (action === "buy") {
    if (limit !== null) return noFill("invalid");
  } else {
    if (typeof limit !== "string" || !fill(limit, quantity).valid) return noFill("invalid");
    if (action === "bot") return noFill("draft");
    if (action !== "bid" && action !== "ask") return noFill("invalid");
    if (action === "bid" ? units(price) > units(limit) : units(price) < units(limit))
      return noFill("unfilled");
  }
  return {...intent, ...amounts, outcome: "filled", net: null};
}
