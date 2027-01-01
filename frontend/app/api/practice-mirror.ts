import {directLoopback} from "@/lib/practice-loopback";
import { isAbsolute } from "node:path";
import { chartPairs } from "@/lib/chart-data";

// Local QA telemetry only. Never use these browser-reported amounts for balances.
const reply = (status: number) =>
  new Response(null, {status, headers: {"Cache-Control": "private, no-store"}});

function directRequest(request: Request) {
  const h = request.headers;
  const url = new URL(request.url);
  return directLoopback(h,url) && h.get("origin")===url.protocol+"//"+h.get("host") &&
    (!h.has("sec-fetch-site") || h.get("sec-fetch-site") === "same-origin");
}

export const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
export const decimal = /^(0|[1-9]\d{0,8})(\.\d{1,8})?$/;
export function validFields(value:unknown, fields:string[]): value is Record<string,unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.keys(value).length !== fields.length || !fields.every(key=>Object.hasOwn(value,key))) return false;
  return true;
}

export const matches = (input:unknown, pattern:RegExp) => typeof input==="string" && pattern.test(input);
export function validHeader(e:Record<string,unknown>) {
  return matches(e.journalId,uuid) && chartPairs.some(pair=>pair.symbol===e.symbol) &&
    typeof e.at==="number" && Number.isSafeInteger(e.at) && e.at>0 && e.at<=8640000000000000;
}

// The project pins Node 20 declarations. The optional mirror requires Node 22.13+.
type Mirror = {
  exec(sql:string):void;
  prepare(sql:string): {
    run(...values:string[]): {changes:number};
    get(...values:string[]): {payload:string} | undefined;
  };
  close():void;
};

// Call with the writer lock held. A matching request, draft or rejected order
// cannot establish a position. Multiple openings for one position are ambiguous.
function canAppendPlan(db: Mirror, plan: Record<string,unknown> & {journalId:string}) {
  const {journalId, positionId, symbol, previousId}=plan;
  if (typeof positionId!=="string" || typeof symbol!=="string") return false;
  const opening=db.prepare(`SELECT payload FROM practice_events
    WHERE journal_id=? AND json_extract(payload,'$.positionId')=?
      AND json_extract(payload,'$.stage')='completed'
      AND json_extract(payload,'$.action') IN ('open','close')
    GROUP BY journal_id
    HAVING count(*)=1 AND json_extract(payload,'$.action')='open'
      AND json_extract(payload,'$.outcome')='opened'
      AND json_extract(payload,'$.orderId')=? AND json_extract(payload,'$.symbol')=?`)
    .get(journalId,positionId,positionId,symbol);
  if (!opening) return false;
  // A reserved close blocks edits until that exact close fails or is compensated.
  // Successful closes already invalidate the opening above.
  const closing=db.prepare(`SELECT request.payload FROM practice_events AS request
    WHERE request.journal_id=? AND json_extract(request.payload,'$.positionId')=?
      AND json_extract(request.payload,'$.action')='close'
      AND json_extract(request.payload,'$.stage')='requested'
      AND NOT EXISTS (
        SELECT 1 FROM practice_events AS terminal
        WHERE terminal.journal_id=request.journal_id
          AND json_extract(terminal.payload,'$.positionId')=json_extract(request.payload,'$.positionId')
          AND json_extract(terminal.payload,'$.orderId')=json_extract(request.payload,'$.orderId')
          AND json_extract(terminal.payload,'$.symbol')=json_extract(request.payload,'$.symbol')
          AND json_extract(terminal.payload,'$.action')='close'
          AND json_extract(terminal.payload,'$.stage') IN ('rejected','compensated')
      ) LIMIT 1`).get(journalId,positionId);
  if(closing) return false;
  // Use append order rather than the browser's timestamp, which can move backwards.
  const head=db.prepare(`SELECT payload FROM practice_plan_events
    WHERE journal_id=? AND json_extract(payload,'$.positionId')=?
    ORDER BY rowid DESC LIMIT 1`).get(journalId,positionId);
  if (!head) return previousId===null;
  const prior=JSON.parse(head.payload);
  return prior.id===previousId && prior.symbol===symbol;
}

export async function mirrorEvent(
  request: Request,
  kind:"order"|"plan",
  fields:string[],
  valid:(value:unknown)=>value is Record<string,unknown> & {journalId:string},
) {
  const path = process.env.PRACTICE_RECEIPTS_DB;
  if (!path || !isAbsolute(path) || /^[/\\]{2}/.test(path) ||
      process.env.VERCEL || process.env.NETLIFY || process.env.VERCEL_ENV) return reply(404);
  if (!directRequest(request)) return reply(403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return reply(415);
  const length = Number(request.headers.get("content-length"));
  if (!Number.isSafeInteger(length) || length<=0 || length>2048) return reply(413);
  const event: unknown = await request.json().catch(()=>null);
  if (!valid(event)) return reply(400);
  const id=kind==="plan"?event.id:event.eventId;
  if (typeof id!=="string") return reply(400);
  const payload = JSON.stringify(event,fields);
  // Only these literal table names enter SQL. All caller data is bound.
  const table=kind==="plan"?"practice_plan_events":"practice_events";
  try {
    // @ts-expect-error node:sqlite is newer than the repo's @types/node.
    const {DatabaseSync} = await import("node:sqlite");
    const db:Mirror = new DatabaseSync(path);
    try {
      db.exec("PRAGMA busy_timeout=1000; BEGIN IMMEDIATE");
      for (const name of ["practice_events","practice_plan_events"]) {
        db.exec(`CREATE TABLE IF NOT EXISTS ${name} (
          journal_id TEXT NOT NULL, event_id TEXT NOT NULL, payload TEXT NOT NULL,
          received_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (journal_id,event_id)
        )`);
      }
      // Check identity first. A retry can arrive after a later revision or close.
      const ids = [event.journalId,id];
      const previous = db.prepare(`SELECT payload FROM ${table} WHERE journal_id=? AND event_id=?`).get(...ids);
      if (previous || (kind==="plan" && !canAppendPlan(db,event))) {
        db.exec("ROLLBACK");
        return reply(previous?.payload===payload ? 200 : 409);
      }
      db.prepare(`INSERT INTO ${table}(journal_id,event_id,payload) VALUES(?,?,?)`).run(...ids,payload);
      db.exec("COMMIT");
      return reply(201);
    } finally {
      db.close();
    }
  } catch {
    return reply(503);
  }
}
