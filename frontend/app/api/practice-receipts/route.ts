import {decimal, matches, mirrorEvent, uuid, validFields, validHeader} from "../practice-mirror";

export const runtime = "nodejs";

const cents = /^(0|[1-9]\d{0,19})$/;
const fields = [
  "journalId", "eventId", "orderId", "stage", "action", "symbol", "quantity",
  "price", "limit", "positionId", "at", "outcome", "gross", "fee", "net",
];

function valid(e:unknown): e is Record<string,unknown> & {journalId:string} {
  return validFields(e,fields) && validHeader(e) && matches(e.eventId,uuid) && matches(e.orderId,uuid) &&
    (e.positionId===null || matches(e.positionId,uuid)) &&
    matches(e.stage,/^(requested|completed|rejected|compensated)$/) &&
    matches(e.action,/^(open|close|buy|bid|ask|bot)$/) &&
    matches(e.quantity,decimal) && matches(e.price,decimal) && (e.limit===null || matches(e.limit,decimal)) &&
    matches(e.outcome,/^(pending|opened|closed|filled|unfilled|draft|invalid|conflict)$/) &&
    matches(e.gross,cents) && matches(e.fee,cents) &&
    (e.net===null || matches(e.net,/^-?(0|[1-9]\d{0,19})$/));
}

export function POST(request:Request) {
  return mirrorEvent(request,"order",fields,valid);
}
